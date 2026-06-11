# AeroRoute

A browser-openable prototype for an advanced cycling platform with smart route controls, MapLibre overlays, weather context, and GPX activity importing.

Open `index.html` in a browser to run it. The map uses public CDN assets and Carto basemap tiles, so the map layer needs internet access. The routing, overlays, controls, and GPX parser run locally in the browser with demo data.

Node and npm are not required for this static prototype. For the Next.js version described in the original blueprint, install Node.js LTS with:

```powershell
winget install OpenJS.NodeJS.LTS
```

After installing, restart VS Code or your terminal and confirm with:

```powershell
node --version
npm --version
```

## What is built

- Interactive MapLibre dashboard with route line, infrastructure overlays, slope overlays, wind animation, weather strip, and route metrics.
- Smart routing controls for surface preference, climbing appetite, gravel priority, wind avoidance, bike-lane preference, and scenic detours.
- Activity hub with recent ride cards and canvas route thumbnails.
- GPX/XML drop-zone that parses `<trkpt>` coordinates, elevation gain, distance, and duration directly in the browser.

## Collected project choices

Use this section as the current project brief. Do not paste private API keys into public GitHub repos. Public browser map tokens can be used in frontend code later, but they should still be restricted to allowed domains.

```text
Launch area: York Region and Toronto
Ride types: All types
Important roads/trails/neighborhoods: TBD
Map provider: MapTiler
Map style URL: MapTiler Outdoor v4 in local config.js
Public map token: Created in MapTiler and stored locally in config.js; do not commit
Weather provider: OpenWeatherMap
Weather units: Metric
Weather API key: Stored locally in config.js; do not commit
Weather call budget: 1000 calls/day plan; prototype caches weather for 30 minutes
Routing engine: Valhalla
OSM extract URL: GTA BBBike `.osm.pbf` placed in custom_files; North America file deleted
Elevation provider: OpenTopoData ASTER 30m
Elevation API key: none needed for public API
Elevation coverage checked: yes, York Region and Toronto returned values
Database provider: Local PostgreSQL/PostGIS in Docker
User accounts needed: Later
Sample GPX files ready: yes, stored locally in gpx_samples
Logo/brand ready: yes
Preferred first milestone: Routing MVP with Next.js app, Valhalla backend, real OSM data, and custom route preferences
```

## Step-by-step collection checklist

### Step 1: Pick the launch area

Status: done.

Collected:

```text
Launch area: York Region and Toronto
Ride types: All types
Important roads/trails/neighborhoods: TBD
```

Optional later detail:

- List important cycling corridors, trails, or neighborhoods.
- Examples: Don Valley trails, Waterfront Trail, Finch Hydro Corridor, Richmond Hill, Markham, Vaughan, Scarborough.

### Step 2: Choose a map provider

Status: done for local development. Replace/restrict the key before production.

You created a MapTiler API key. Since the key appeared in a screenshot, do one of these before using it in a public app:

- Preferred: restrict the key to allowed HTTP origins.
- Extra safe: click `REPLACE` in MapTiler and create a fresh key, then restrict the new key.

In MapTiler, collect:

1. Go to `API Keys`.
2. Open or edit the key.
3. MapTiler expects bare domains in `Allowed HTTP Origins`, not full URLs with `http://`, `https://`, or ports.
4. For local testing, leave `Allowed HTTP Origins` empty for now. This lets the key work while the app is opened from `index.html` or a local dev server.
5. When you have a real domain, create or update a production key and add only the domain name, for example:

```text
your-domain.com
*.your-domain.com
```

6. If MapTiler rejects local development because the request has no `Origin` or `Referer`, use this placeholder only for a temporary development key:

```text
?
```

7. Because development keys appeared during setup, replace the local key before production.
8. Go to `Maps`.
9. Pick a style. Recommended for this cycling app:

```text
Outdoor
```

10. Copy the MapLibre/GL style URL. It will look similar to:

```text
https://api.maptiler.com/maps/outdoor-v4/style.json?key=YOUR_MAPTILER_KEY
```

Collected for local development:

```text
Map provider: MapTiler
Style URL: MapTiler Outdoor v4 in local config.js
Public map token is restricted: no, local development only
```

Before production, replace this key and restrict the new production key to your real domain.

### Step 3: Create a weather API account

Status: done for local development. Use a backend endpoint before production.

Weather powers temperature, precipitation, wind speed, and wind direction.

Recommended easiest option:

- OpenWeatherMap.

Collect:

- Weather provider name.
- API key.
- Units: metric or imperial.

Collected for local development:

```text
Weather provider: OpenWeatherMap
Units: Metric
API key is ready: yes
```

The key is stored in local `config.js`, which is ignored by git. The static prototype calls OpenWeatherMap directly from the browser for development. In production, move this key behind a backend endpoint so the secret is not exposed to users.

The prototype caches successful weather responses in the browser for 30 minutes to avoid unnecessary API calls.

Current key test result:

```text
First key: 401 Unauthorized
Default key: OK
```

If the weather strip still shows demo values, refresh the page. The prototype caches successful weather responses for 30 minutes to protect the daily call budget.

### Step 4: Choose routing data

Status: mostly done for local development.

Routing needs OpenStreetMap data for York Region and Toronto. The recommended routing engine is Valhalla.

Collected:

```text
Routing engine: Valhalla
Docker installed: yes
Docker Desktop daemon running: yes
Valhalla clone: C:\AeroRoute\valhalla
North America PBF: deleted
GTA BBBike PBF: C:\AeroRoute\custom_files\gta.osm.pbf
GTA BBBike GeoPackage: C:\AeroRoute\planet_-80.237,43.342_-78.275,44.368-geopackage
Local compose file: C:\AeroRoute\docker-compose.valhalla.yml
Valhalla local service: running at http://localhost:8002
Test bicycle route: OK, 28.213 km
Website Valhalla integration: wired in app.js with preset route points
Backend route API: C:\AeroRoute\backend\server.js at http://localhost:3001/api/route
Backend activity API: C:\AeroRoute\backend\server.js at http://localhost:3001/api/activities
```

Important: use the GTA BBBike extract for the first local routing test.

Next steps:

1. Start Docker Desktop.
2. Clear old generated Valhalla outputs from `custom_files`, but keep `valhalla.json` if you want to reuse the config.
3. Confirm the GTA `.osm.pbf` file is in `C:\AeroRoute\custom_files\gta.osm.pbf`.
4. From `C:\AeroRoute`, run:

```powershell
docker compose -f docker-compose.valhalla.yml up -d
docker logs -f aeroroute-valhalla
```

5. When the service starts, test it:

```powershell
.\routing\test-valhalla-route.ps1
```

6. Start the local route backend:

```powershell
node .\backend\server.js
```

7. Open the local website:

```text
http://localhost:3001
```

8. Choose preset start/finish points and click `Build Route`.

The website calls the local backend:

```text
http://localhost:3001/api/route
```

The backend calls Valhalla:

```text
http://localhost:8002/route
```

This keeps the browser from talking to Valhalla directly. The backend receives start, finish, and preference values, checks current wind through OpenWeatherMap when `Avoid headwinds` is enabled, converts the request into Valhalla bicycle costing options, decodes the route shape, and returns browser-friendly coordinates.

The activity feed also uses the local backend:

```text
GET http://localhost:3001/api/activities
POST http://localhost:3001/api/activities
DELETE http://localhost:3001/api/activities
```

Imported GPX files are parsed in the browser, then saved into Docker PostgreSQL/PostGIS. Refreshing the page reloads saved rides from the database.

If Valhalla is not running, the website falls back to the demo route.

Current limitations:

- Start/finish are preset places, not address search yet.
- Route preferences are mapped to Valhalla bicycle options in `backend/server.js`; headwind-aware routing uses cached OpenWeatherMap wind data.
- Elevation is not connected to Valhalla yet.
- This is a local development backend, not a production deployment.

Recommended path:

1. Install Docker Desktop.
2. Download an OpenStreetMap extract for Ontario or a custom Toronto/York Region area.
3. Start with one region before expanding.

Useful sources:

- Geofabrik downloads: `https://download.geofabrik.de/`
- BBBike extracts: `https://extract.bbbike.org/`
- Valhalla project: `https://github.com/valhalla/valhalla`

Collect:

```text
Routing engine:
OSM extract URL:
Docker installed:
```

### Step 5: Choose elevation data

Status: selected and coverage checked, not integrated into route metrics yet.

Elevation is needed for climbing, slope coloring, and route gain calculations.

Simplest options:

- OpenTopoData ASTER 30m public API for early development.
- MapTiler terrain/elevation services if available in your plan.
- Local DEM files later for production-quality routing.

Collected:

```text
Elevation provider: OpenTopoData ASTER 30m
API key needed: no
Coverage checked: yes
```

`Coverage checked` means confirming the provider has usable elevation/terrain data for the launch area: York Region and Toronto. OpenTopoData ASTER returned elevations for Toronto City Hall, Richmond Hill, Markham, Vaughan, and Scarborough.

Collect:

```text
Elevation provider:
API key needed:
Coverage checked:
```

### Step 6: Decide where activities will be saved

Status: selected for local development, ready to start.

The prototype parses GPX files in the browser, but a real app needs storage.

Selected option:

- Local PostgreSQL/PostGIS in Docker.

Collected:

```text
Database provider: Local PostgreSQL/PostGIS in Docker
PostGIS supported: yes
User accounts needed: later
Local compose file: C:\AeroRoute\docker-compose.database.yml
Starter schema: C:\AeroRoute\database\init\01_schema.sql
```

This creates a local database named `aeroroute` with:

- `activities`: one row per saved ride or imported GPX file.
- `activity_points`: individual GPS points for each activity.
- PostGIS indexes for route and point geometry.

Start it from `C:\AeroRoute`:

```powershell
docker compose -f docker-compose.database.yml up -d
```

Check that it is running:

```powershell
docker ps
```

Optional database connection details for local tools:

```text
Host: localhost
Port: 5432
Database: aeroroute
User: aeroroute
Password: aeroroute_dev_password
```

Important: this password is only for local development. Use a real secret before deploying anything public.

If you want to stop the database but keep the saved data:

```powershell
docker compose -f docker-compose.database.yml down
```

If you want to delete the local database data and rebuild from the schema:

```powershell
docker compose -f docker-compose.database.yml down -v
docker compose -f docker-compose.database.yml up -d
```

Original collection prompt:

Collect:

```text
Database provider:
PostGIS supported:
User accounts needed:
```

### Step 7: Gather sample activity files

Status: done for local development.

Sample rides help test upload, maps, distance, elevation gain, and stats.

Collected:

```text
Sample GPX files ready: yes
Sample GPX folder: C:\AeroRoute\gpx_samples
GPX file count: 4
Need FIT support: later
Ride examples: mixed local rides plus Tour de Simcoe 2025
```

Privacy note: `gpx_samples/` is ignored by git because GPX files can contain exact location and timestamp history.

Collect:

- 2 or 3 GPX files from Garmin, Wahoo, Strava, Apple Watch, or another tracker.
- Optional FIT files if you want FIT support later.
- A note about which file should represent road, gravel, and climbing.

What to send me:

```text
Sample GPX files ready: yes, 4 files in gpx_samples/
Need FIT support: later
Ride examples: local road rides, one short test ride, one longer Tour de Simcoe 2025 ride
```

### Step 8: Collect brand and content
Status: done for local development.

Collected:

```text
Logo ready: yes
Brand colors: cold colors; current color direction is good
Tagline: Find the best cycling route based on today's weather and elevation
Style references: current website style is good
Contact email: lhjlhjlhjlhjlhjlhj8@gmail.com
```


Collect:

- Logo file, preferably SVG or PNG.
- Brand colors, or 2 to 4 websites/apps whose style you like.
- Short tagline.
- Any exact wording you want on the site.
- Contact/support email if this will become public.

What to send me:

```text
Logo ready:
Brand colors:
Tagline:
Style references:
Contact email:
```

### Step 9: Decide the first real build target

Status: done.

Recommended milestone:

```text
MVP: Local MVP with MapTiler map, OpenWeatherMap weather, Valhalla routing, Docker PostGIS storage, and GPX import.
```

More advanced milestone:

```text
Routing MVP: Next.js app plus Valhalla backend using real OSM data and custom route preferences.
```

Selected milestone:

```text
Routing MVP: Next.js app plus Valhalla backend using real OSM data and custom route preferences.
```

### Step 10: Send this filled-out summary

When you have the basics, send me this:

```text
Launch area:
Ride types:
Map provider:
Map style URL:
Weather provider:
Routing engine:
OSM extract URL:
Elevation provider:
Database provider:
User accounts needed:
Sample GPX files ready:
Logo/brand ready:
Preferred first milestone:
```

## Original blueprint

Using GitHub Copilot in VS Code is a fantastic way to build this. Copilot excels at generating boilerplate code, setting up API connections, and writing complex routing logic when given clear, structured architectural prompts.

Here is your comprehensive development blueprint. You can copy sections of this document directly into VS Code or a `README.md` file to feed to Copilot as context.

---

# 🚴 Project Blueprint: AeroRoute (Cycling Platform)

## 1. Project Overview & Goals

The goal of this project is to build an advanced, context-aware cycling platform that goes beyond standard navigation. Unlike traditional platforms, this website dynamically calculates the optimal cycling route by combining road infrastructure with real-time environmental factors.

### Core Objectives

* **Dynamic Custom Routing:** Build a multi-criteria routing engine that adjusts paths based on active user preferences (e.g., surface types, minimizing headwinds, avoiding or maximizing climbs).
* **Rich Map Overlays:** Provide a clear, visual map dashboard highlighting cycling infrastructure (bike lanes vs. gravel vs. pavement), topology (slopes), and live weather.
* **Activity Dashboard:** Establish a social and analytical feed (similar to Strava) where users can import, analyze, and save their rides.

---

## 2. Platform Features Description

### A. The Interactive Map & Dashboard

* **Infrastructure Layers:** Visually distinct color-coding for pavement, gravel/dirt roads, and dedicated bike lanes.
* **Elevation Mapping:** Color-coded slope steepness (e.g., green for flat, yellow for moderate, red for gradients greater than 8%).
* **Live Environmental Data:** A persistent overlay showing temperature, precipitation chance, and an animated vector layer indicating wind speed and direction.

### B. Smart Routing Engine (The Core Innovation)

Users interact with a control panel to set sliders or toggles for their ride preferences. The app processes these filters into a customized path:

| User Preference | Technical Real-Time Action |
| --- | --- |
| **Avoid Headwinds** | App cross-references ride direction with weather API wind vectors; penalizes road segments pointing directly into the wind. |
| **Surface Choice** | Drastically alters road "weights" based on OpenStreetMap (OSM) tags (`surface=asphalt` vs `surface=gravel`). |
| **Climbing Toggle** | Switches costing models between flat valley paths or heavy elevation gain using Digital Elevation Models (DEM). |

### C. Activity Hub

* **Feed:** A scrollable list of recent rides showing distance, time, elevation gain, and an interactive thumbnail map.
* **GPX/FIT File Upload:** A drop-zone for files exported from Garmin, Wahoo, or Apple Watches, parsing the spatial coordinates into a relational database.

---

## 3. Technology Stack & Tools

To ensure Copilot gives you the cleanest code, you'll want to use modern, well-documented frameworks.

### Frontend (The UI & Visuals)

* **Framework:** **React** with **Next.js** (App Router, TypeScript). Next.js provides excellent server-side rendering for faster initial map load speeds.
* **Styling:** **Tailwind CSS** (Copilot handles Tailwind classes perfectly).
* **Map Rendering:** **Maplibre GL JS** or **Mapbox GL JS**. Maplibre is a highly performant, open-source fork of Mapbox that handles custom vector tiles seamlessly.

### Backend & Data Processing

* **API Layer:** **Python (FastAPI)** or **Node.js (TypeScript)**.
> *Tip:* If you plan to do heavy mathematical operations matching wind directions to route segments, Python with `geopandas` and `shapely` is highly efficient.


* **Database:** **PostgreSQL** with the **PostGIS** extension (vital for geographic queries, bounding boxes, and route coordinate lines).

### Mapping & Environmental Engines

* **Routing Core:** **Valhalla** or **BRouter** (deployed via Docker). These allow you to send custom JSON configurations to adjust surface and hill penalties per request.
* **Map Data:** **OpenStreetMap (OSM)** extracted via Overpass API or Geofabrik.
* **Weather Data:** **Tomorrow.io API** or **OpenWeatherMap API** (both offer comprehensive wind vectors and localized weather).

---

## 4. Phase-by-Phase Execution Plan

Use this timeline to tackle the project in bite-sized pieces. You can prompt Copilot by telling it: *"We are currently in Phase 1, Step 2. Help me build..."*

```
[Phase 1: Foundations] ──> [Phase 2: Live Overlays] ──> [Phase 3: The Router] ──> [Phase 4: Activities]
  - DB & Basic Layout         - Weather & Surface         - Valhalla Integration   - GPX Processing
  - Base Map Setup            - Wind Vectors Layer        - Custom Preference API  - Social Feed UI

```

### Phase 1: Foundation & Base Mapping

* **Step 1:** Initialize the Next.js app, configure Tailwind, and set up your PostgreSQL/PostGIS database instance (use Docker for ease).
* **Step 2:** Integrate Maplibre/Mapbox GL into the main dashboard page. Load a beautiful base map style (like a dark mode map, which makes colored paths pop).

### Phase 2: Live Weather & Surface Overlays

* **Step 1:** Write the backend service to fetch local weather data and expose it via your own API endpoint.
* **Step 2:** Configure the map layers to filter OpenStreetMap features so that `cycleway` tags display as bright neon lines and `gravel` displays as a distinct pattern.

### Phase 3: The Custom Routing Engine (The MVP Milestone)

* **Step 1:** Set up your routing engine container (Valhalla).
* **Step 2:** Build the frontend sidebar panel containing route preference sliders (Climbing, Gravel, Wind).
* **Step 3:** Write the backend algorithm that takes those slider percentages, queries the weather API for current wind headings, generates a custom costing model profile, and sends it to your router.

### Phase 4: Activity Feed & GPX Processing

* **Step 1:** Build the GPX file uploader on the frontend.
* **Step 2:** Write the backend parsing function to turn XML data (`<trkpt lat="..." lon="...">`) into PostGIS geometries.
* **Step 3:** Design the feed UI to display past activities with calculated stats (total distance, average speed).

---

## 💡 Pro-Tips for Using Copilot on This Project

1. **Context is King:** Keep your database schema file (`schema.sql` or Prisma file) and your TypeScript type definitions open in your VS Code tabs. Copilot reads open tabs to ensure the API endpoints it generates perfectly match your data models.
2. **Prompt for Valhalla Costing:** When you get to the routing logic, give Copilot explicit parameters. For example:
> *"Write a Python FastAPI endpoint that takes a user's route request, calculates the bearing between coordinates, compares it against an active wind vector, and formats a Valhalla `costing_options` JSON object with penalized weights."*
