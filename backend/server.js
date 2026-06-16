const http = require("http");
const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

const PORT = Number(process.env.AEROROUTE_BACKEND_PORT || 3001);
const VALHALLA_URL = process.env.VALHALLA_URL || "http://localhost:8002";
const REQUEST_TIMEOUT_MS = Number(process.env.VALHALLA_TIMEOUT_MS || 15000);
const LOCAL_CONFIG = readLocalConfig();
const OPENWEATHERMAP_API_KEY =
  process.env.OPENWEATHERMAP_API_KEY || LOCAL_CONFIG.openWeatherMapApiKey || "";
const WEATHER_UNITS = process.env.WEATHER_UNITS || LOCAL_CONFIG.weatherUnits || "metric";
const WEATHER_CACHE_MS = Number(process.env.WEATHER_CACHE_MS || 30 * 60 * 1000);
const DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgres://aeroroute:aeroroute_dev_password@localhost:5432/aeroroute";
const PUBLIC_ROOT = path.resolve(__dirname, "..");
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};
const pool = new Pool({ connectionString: DATABASE_URL });
const weatherCache = new Map();

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const server = http.createServer(async (request, response) => {
  if (request.method === "OPTIONS") {
    sendJson(response, 204, null);
    return;
  }

  try {
    const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);

    if (request.method === "GET" && url.pathname === "/health") {
      sendJson(response, 200, {
        ok: true,
        service: "aeroroute-backend",
        valhallaUrl: VALHALLA_URL,
        weatherConfigured: Boolean(OPENWEATHERMAP_API_KEY),
      });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/weather") {
      const lat = parseFloat(url.searchParams.get("lat") || "43.85");
      const lon = parseFloat(url.searchParams.get("lon") || "-79.38");
      const weather = await getWeatherData(lat, lon);
      sendJson(response, 200, weather);
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/route") {
      const body = await readJsonBody(request);
      const route = await buildRoute(body);
      sendJson(response, 200, route);
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/activities") {
      const activities = await listActivities();
      sendJson(response, 200, { activities });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/activities") {
      const body = await readJsonBody(request);
      const activity = await saveActivity(body);
      sendJson(response, 201, { activity });
      return;
    }

    if (request.method === "DELETE" && url.pathname === "/api/activities") {
      await deleteActivities();
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.method === "GET") {
      await serveStatic(request, response);
      return;
    }

    sendJson(response, 404, { error: "Not found" });
  } catch (error) {
    const status = error.statusCode || 500;
    sendJson(response, status, {
      error: error.message || "Route request failed",
    });
  }
});

server.listen(PORT, () => {
  console.log(`AeroRoute backend listening on http://localhost:${PORT}`);
  console.log(`Valhalla target: ${VALHALLA_URL}`);
});

async function buildRoute(body) {
  const start = normalizePoint(body?.start, "start");
  const finish = normalizePoint(body?.finish, "finish");
  const preferences = normalizePreferences(body?.preferences || {});
  const weather = await getRouteWeather(start, finish, preferences);
  const wind = makeWindAdjustment(start, finish, preferences, weather);
  const valhallaRequest = makeValhallaRequest(start, finish, preferences, wind);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${VALHALLA_URL}/route`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(valhallaRequest),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const message = data?.error || data?.message || `Valhalla returned ${response.status}`;
      throw httpError(502, message);
    }

    const leg = data?.trip?.legs?.[0];
    const summary = data?.trip?.summary;
    const coordinates = decodeValhallaShape(leg?.shape || "");

    if (!summary || coordinates.length < 2) {
      throw httpError(502, "Valhalla response did not include a usable route shape");
    }

    return {
      source: "valhalla",
      start,
      finish,
      preferences,
      wind,
      distance: Number(summary.length || 0) * 1000,
      elevation_gain: Number(leg?.summary?.[0]?.elevation || 0),
      time: Number(summary.time || 0),
      route_score: 85,
      summary: {
        length: Number(summary.length || 0),
        time: Number(summary.time || 0),
      },
      coordinates,
    };
  } catch (error) {
    if (error.name === "AbortError") {
      throw httpError(504, "Valhalla request timed out");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function listActivities() {
  const result = await pool.query(`
    SELECT
      id,
      title,
      source_filename,
      distance_meters,
      moving_time_seconds,
      elevation_gain_meters,
      started_at,
      created_at,
      COALESCE(
        (
          SELECT json_agg(json_build_array(ST_X(point), ST_Y(point)) ORDER BY point_index)
          FROM activity_points
          WHERE activity_points.activity_id = activities.id
        ),
        '[]'::json
      ) AS points
    FROM activities
    ORDER BY created_at DESC
    LIMIT 20
  `);

  return result.rows.map(formatActivityRow);
}

async function saveActivity(body) {
  const activity = normalizeActivity(body);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const activityResult = await client.query(
      `
        INSERT INTO activities (
          title,
          source_filename,
          activity_type,
          distance_meters,
          moving_time_seconds,
          elevation_gain_meters,
          started_at,
          route
        )
        VALUES (
          $1,
          $2,
          'ride',
          $3,
          $4,
          $5,
          $6,
          ST_SetSRID(
            ST_MakeLine(
              ARRAY(
                SELECT ST_MakePoint((point->>0)::double precision, (point->>1)::double precision)
                FROM jsonb_array_elements($7::jsonb) WITH ORDINALITY AS points(point, ordinality)
                ORDER BY ordinality
              )
            ),
            4326
          )
        )
        RETURNING id, title, source_filename, distance_meters, moving_time_seconds,
          elevation_gain_meters, started_at, created_at
      `,
      [
        activity.title,
        activity.sourceFilename,
        activity.distanceMeters,
        activity.movingTimeSeconds,
        activity.elevationGainMeters,
        activity.startedAt,
        JSON.stringify(activity.points),
      ],
    );

    const activityId = activityResult.rows[0].id;
    await client.query(
      `
        INSERT INTO activity_points (
          activity_id,
          point_index,
          recorded_at,
          elevation_meters,
          point
        )
        SELECT
          $1,
          (ordinality - 1)::integer,
          NULLIF(point->>3, '')::timestamptz,
          NULLIF(point->>2, '')::double precision,
          ST_SetSRID(
            ST_MakePoint((point->>0)::double precision, (point->>1)::double precision),
            4326
          )
        FROM jsonb_array_elements($2::jsonb) WITH ORDINALITY AS points(point, ordinality)
      `,
      [activityId, JSON.stringify(activity.pointRecords)],
    );

    await client.query("COMMIT");

    return formatActivityRow({
      ...activityResult.rows[0],
      points: activity.points,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function deleteActivities() {
  await pool.query("DELETE FROM activities");
}

function normalizeActivity(body) {
  const title = String(body?.title || "").trim();
  const points = Array.isArray(body?.points) ? body.points.map(normalizeCoordinate) : [];

  if (!title) {
    throw httpError(400, "Activity title is required");
  }

  if (points.length < 2) {
    throw httpError(400, "Activity needs at least two points");
  }

  return {
    title: title.slice(0, 160),
    sourceFilename: String(body?.sourceFilename || "").slice(0, 260) || null,
    distanceMeters: clampNumber(body?.distanceMeters, 0, 1_000_000, 0),
    movingTimeSeconds: Math.round(clampNumber(body?.movingTimeSeconds, 0, 604800, 0)),
    elevationGainMeters: clampNumber(body?.elevationGainMeters, 0, 100000, 0),
    startedAt: normalizeTimestamp(body?.startedAt),
    points,
    pointRecords: Array.isArray(body?.pointRecords)
      ? body.pointRecords.map(normalizePointRecord)
      : points.map(([lng, lat]) => [lng, lat, null, null]),
  };
}

function normalizeCoordinate(point) {
  const lng = Number(point?.[0]);
  const lat = Number(point?.[1]);

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw httpError(400, "Invalid activity latitude");
  }

  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw httpError(400, "Invalid activity longitude");
  }

  return [lng, lat];
}

function normalizePointRecord(point) {
  const [lng, lat] = normalizeCoordinate(point);
  const elevation = Number(point?.[2]);
  const time = normalizeTimestamp(point?.[3]);
  return [lng, lat, Number.isFinite(elevation) ? elevation : null, time];
}

function normalizeTimestamp(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function formatActivityRow(row) {
  const distanceMeters = Number(row.distance_meters || 0);
  const movingTimeSeconds = Number(row.moving_time_seconds || 0);
  const elevationGainMeters = Number(row.elevation_gain_meters || 0);

  return {
    id: row.id,
    title: row.title,
    sourceFilename: row.source_filename,
    date: formatActivityDate(row.started_at || row.created_at),
    distance: `${(distanceMeters / 1000).toFixed(1)} km`,
    time: movingTimeSeconds ? formatDuration(movingTimeSeconds) : "--",
    gain: `${Math.round(elevationGainMeters)} m`,
    points: row.points || [],
  };
}

function formatActivityDate(value) {
  if (!value) return "Saved ride";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Saved ride";
  return date.toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDuration(seconds) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (!hours) return `${remaining}m`;
  return remaining ? `${hours}h ${remaining}m` : `${hours}h`;
}

async function getRouteWeather(start, finish, preferences) {
  if (!preferences.avoidHeadwinds || !OPENWEATHERMAP_API_KEY) {
    return null;
  }

  const midpoint = {
    lat: (start.lat + finish.lat) / 2,
    lon: (start.lon + finish.lon) / 2,
  };
  const cacheKey = `${midpoint.lat.toFixed(2)},${midpoint.lon.toFixed(2)},${WEATHER_UNITS}`;
  const cached = weatherCache.get(cacheKey);

  if (cached && Date.now() - cached.savedAt < WEATHER_CACHE_MS) {
    return cached.weather;
  }

  const query = new URLSearchParams({
    lat: String(midpoint.lat),
    lon: String(midpoint.lon),
    units: WEATHER_UNITS,
    appid: OPENWEATHERMAP_API_KEY,
  });

  try {
    const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?${query}`);
    if (!response.ok) return null;
    const data = await response.json();
    const weather = {
      provider: "OpenWeatherMap",
      location: data.name || "route midpoint",
      temp: Number(data.main?.temp || 20),
      precipitation: Number(data.clouds?.all || 0),
      description: data.weather?.[0]?.main || "Clear",
      windSpeed: Number(data.wind?.speed || 0),
      windDirection: Number(data.wind?.deg || 0),
      units: WEATHER_UNITS,
      fetchedAt: new Date().toISOString(),
    };
    weatherCache.set(cacheKey, { weather, savedAt: Date.now() });
    return weather;
  } catch (error) {
    return null;
  }
}

function makeWindAdjustment(start, finish, preferences, weather) {
  const routeBearing = calculateBearing(start, finish);
  const windDirection = Number(weather?.windDirection);
  const windSpeed = Number(weather?.windSpeed || 0);
  const directionDifference = Number.isFinite(windDirection)
    ? angleDifference(routeBearing, windDirection)
    : null;
  const headwindFactor =
    directionDifference === null
      ? 0
      : Math.max(0, Math.cos(toRadians(directionDifference)));
  const windStrength = clamp(windSpeed / (WEATHER_UNITS === "imperial" ? 18 : 8), 0, 1);
  const preferenceStrength = preferences.avoidHeadwinds ? preferences.wind / 100 : 0;
  const penalty = clamp(headwindFactor * windStrength * preferenceStrength, 0, 1);

  return {
    enabled: Boolean(preferences.avoidHeadwinds),
    weatherAvailable: Boolean(weather),
    provider: weather?.provider || null,
    location: weather?.location || null,
    routeBearing: Math.round(routeBearing),
    windDirection: Number.isFinite(windDirection) ? Math.round(windDirection) : null,
    windSpeed,
    units: weather?.units || WEATHER_UNITS,
    directionDifference:
      directionDifference === null ? null : Math.round(directionDifference),
    headwindFactor: Number(headwindFactor.toFixed(3)),
    penalty: Number(penalty.toFixed(3)),
  };
}

async function getWeatherData(lat, lon) {
  const weather = await getRouteWeather({ lat, lon }, { lat, lon }, {});
  
  if (!weather) {
    return {
      temp: 20,
      precipitation: 0,
      wind: {
        speed: 0,
        direction: "N"
      },
      description: "Unknown"
    };
  }

  const windDir = getWindDirectionName(weather.windDirection || 0);
  
  return {
    temp: Math.round(weather.temp || 20),
    precipitation: weather.precipitation || 0,
    wind: {
      speed: Math.round(weather.windSpeed || 0),
      direction: windDir
    },
    description: weather.description || "No data"
  };
}

function getWindDirectionName(degrees) {
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const index = Math.round(((degrees % 360) / 22.5)) % 16;
  return dirs[index] || "N";
}

function makeValhallaRequest(start, finish, preferences, wind) {
  const wantsGravel = preferences.surface === "gravel" || preferences.gravel >= 65;
  const wantsPavement = preferences.surface === "pavement";
  const baseRoadUse = preferences.preferBikeLanes
    ? 0.28
    : wantsPavement
      ? 0.62
      : 0.48;
  const windPenalty = wind?.enabled ? wind.penalty || 0 : 0;
  const roadUse = baseRoadUse - windPenalty * 0.18;
  const hillUse = preferences.climb / 100 - windPenalty * 0.12;
  const livingStreetsUse = (preferences.scenic ? 0.72 : 0.55) + windPenalty * 0.18;

  return {
    locations: [
      {
        lat: start.lat,
        lon: start.lon,
      },
      {
        lat: finish.lat,
        lon: finish.lon,
      },
    ],
    costing: "bicycle",
    costing_options: {
      bicycle: {
        bicycle_type: wantsGravel ? "Hybrid" : "Road",
        use_roads: clamp(roadUse, 0, 1),
        use_hills: clamp(hillUse, 0, 1),
        use_living_streets: clamp(livingStreetsUse, 0, 1),
      },
    },
    directions_options: {
      units: "kilometers",
    },
  };
}

function calculateBearing(start, finish) {
  const lat1 = toRadians(start.lat);
  const lat2 = toRadians(finish.lat);
  const deltaLon = toRadians(finish.lon - start.lon);
  const y = Math.sin(deltaLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);
  return normalizeDegrees(toDegrees(Math.atan2(y, x)));
}

function angleDifference(a, b) {
  const difference = Math.abs(normalizeDegrees(a) - normalizeDegrees(b));
  return Math.min(difference, 360 - difference);
}

function normalizeDegrees(degrees) {
  return ((degrees % 360) + 360) % 360;
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

function toDegrees(radians) {
  return (radians * 180) / Math.PI;
}

function readLocalConfig() {
  const configPath = path.resolve(__dirname, "..", "config.js");

  try {
    const source = fs.readFileSync(configPath, "utf8");
    return {
      openWeatherMapApiKey: readConfigString(source, "openWeatherMapApiKey"),
      weatherUnits: readConfigString(source, "weatherUnits"),
    };
  } catch (error) {
    return {};
  }
}

function readConfigString(source, key) {
  const match = source.match(new RegExp(`${key}:\\s*["']([^"']+)["']`));
  return match ? match[1] : "";
}

function normalizePoint(point, fieldName) {
  const lat = Number(point?.lat);
  const lon = Number(point?.lon);

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw httpError(400, `Invalid ${fieldName}.lat`);
  }

  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    throw httpError(400, `Invalid ${fieldName}.lon`);
  }

  return {
    label: String(point?.label || fieldName),
    lat,
    lon,
  };
}

function normalizePreferences(preferences) {
  return {
    climb: clampNumber(preferences.climb, 0, 100, 42),
    gravel: clampNumber(preferences.gravel, 0, 100, 36),
    wind: clampNumber(preferences.wind, 0, 100, 68),
    avoidHeadwinds: Boolean(preferences.avoidHeadwinds),
    preferBikeLanes: preferences.preferBikeLanes !== false,
    scenic: Boolean(preferences.scenic),
    surface: ["balanced", "pavement", "gravel"].includes(preferences.surface)
      ? preferences.surface
      : "balanced",
  };
}

function decodeValhallaShape(shape) {
  let index = 0;
  let lat = 0;
  let lon = 0;
  const coordinates = [];

  while (index < shape.length) {
    const latitudeResult = decodePolylineChunk(shape, index);
    index = latitudeResult.index;
    lat += latitudeResult.value;

    const longitudeResult = decodePolylineChunk(shape, index);
    index = longitudeResult.index;
    lon += longitudeResult.value;

    coordinates.push([lon * 1e-6, lat * 1e-6]);
  }

  return coordinates;
}

function decodePolylineChunk(shape, startIndex) {
  let result = 1;
  let shift = 0;
  let index = startIndex;
  let byte = null;

  do {
    byte = shape.charCodeAt(index++) - 63 - 1;
    result += byte << shift;
    shift += 5;
  } while (byte >= 0x1f);

  return {
    index,
    value: result & 1 ? ~(result >> 1) : result >> 1,
  };
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";

    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 25_000_000) {
        reject(httpError(413, "Request body is too large"));
        request.destroy();
      }
    });

    request.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(httpError(400, "Request body must be valid JSON"));
      }
    });

    request.on("error", reject);
  });
}

function serveStatic(request, response) {
  return new Promise((resolve) => {
    const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
    const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
    const filePath = path.resolve(PUBLIC_ROOT, `.${decodeURIComponent(pathname)}`);

    if (!filePath.startsWith(PUBLIC_ROOT) || filePath.includes(`${path.sep}.git${path.sep}`)) {
      sendJson(response, 403, { error: "Forbidden" });
      resolve();
      return;
    }

    fs.readFile(filePath, (error, data) => {
      if (error) {
        sendJson(response, 404, { error: "Not found" });
        resolve();
        return;
      }

      response.writeHead(200, {
        "Content-Type": CONTENT_TYPES[path.extname(filePath)] || "application/octet-stream",
      });
      response.end(data);
      resolve();
    });
  });
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    ...corsHeaders,
    "Content-Type": "application/json",
  });

  if (payload === null) {
    response.end();
    return;
  }

  response.end(JSON.stringify(payload));
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return clamp(number, min, max);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}
