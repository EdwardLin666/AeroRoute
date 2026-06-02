CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS activities (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  source_filename TEXT,
  activity_type TEXT NOT NULL DEFAULT 'ride',
  distance_meters DOUBLE PRECISION,
  moving_time_seconds INTEGER,
  elevation_gain_meters DOUBLE PRECISION,
  started_at TIMESTAMPTZ,
  route GEOMETRY(LineString, 4326),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS activities_route_gix
  ON activities
  USING GIST (route);

CREATE TABLE IF NOT EXISTS activity_points (
  id BIGSERIAL PRIMARY KEY,
  activity_id BIGINT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  point_index INTEGER NOT NULL,
  recorded_at TIMESTAMPTZ,
  elevation_meters DOUBLE PRECISION,
  point GEOMETRY(Point, 4326) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (activity_id, point_index)
);

CREATE INDEX IF NOT EXISTS activity_points_point_gix
  ON activity_points
  USING GIST (point);
