# AeroRoute - Advanced Cycling Platform

A full-stack Next.js application for finding optimal cycling routes based on real-time weather, terrain, and personal preferences.

## Quick Start

### Prerequisites

- Node.js 18+ LTS
- Docker Desktop
- npm or yarn

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.local .env.local
# Edit .env.local with your API keys

# 3. Start Docker services (Valhalla + PostgreSQL)
docker compose -f docker-compose.valhalla.yml up -d
docker compose -f docker-compose.database.yml up -d

# 4. Start the development server
npm run dev

# 5. Open in browser
# http://localhost:3000
```

## Tech Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- **Maps:** MapLibre GL JS (interactive, real-time routing visualization)
- **Routing:** Valhalla (Docker) with OpenStreetMap data
- **Database:** PostgreSQL + PostGIS (Docker)
- **Weather:** OpenWeatherMap API (wind-aware routing)
- **Elevation:** OpenTopoData API (climbing calculations)
- **APIs:** Node.js backend with Express.js-like routing

## Features

### Interactive Map Dashboard
- Real-time MapLibre map with Outdoor style
- Route visualization with multiple surface types
- Start/finish markers and route metrics
- Weather overlay (temperature, wind, precipitation)
- Layer toggle (infrastructure, elevation, weather)

### Smart Route Controls
- **Surface Preference:** Balanced, Pavement, or Gravel
- **Climbing Appetite:** Slider (0-100)
- **Gravel Priority:** Slider (0-100)
- **Wind Avoidance:** Slider (0-100)
- **Headwind Avoidance:** Checkbox (analyzes wind direction)
- **Bike Lane Preference:** Checkbox
- **Scenic Detours:** Checkbox

### Route Metrics
- Distance (km)
- Elevation gain (m)
- Estimated time
- Route quality score
- Surface breakdown

### Activity Feed
- GPX/FIT import (drag-and-drop)
- Recent rides list
- Activity details (distance, time, elevation)
- Delete individual activities or clear all

## Configuration

### Environment Variables (.env.local)

```env
# MapTiler (get key from https://cloud.maptiler.com/account/keys/)
NEXT_PUBLIC_MAPTILER_KEY=your_maptiler_key

# OpenWeatherMap (get key from https://openweathermap.org/api)
NEXT_PUBLIC_WEATHER_API_KEY=your_openweathermap_key

# Local services
NEXT_PUBLIC_VALHALLA_URL=http://localhost:8002
NEXT_PUBLIC_API_URL=http://localhost:3001

# Database
DATABASE_URL=postgresql://aeroroute:aeroroute_dev_password@localhost:5432/aeroroute
```

### Get API Keys

1. **MapTiler:**
   - Go to https://cloud.maptiler.com/account/keys/
   - Create/copy your API key
   - (Optional) Restrict to your domain before production

2. **OpenWeatherMap:**
   - Go to https://openweathermap.org/api
   - Sign up and get your free API key
   - Keep in `.env.local` (not committed to git)

## Running the App

### Development Mode

```bash
npm run dev
# Runs at http://localhost:3000
# Auto-reloads on file changes
# Has source maps and dev tools
```

### Backend API Server (separate terminal)

```bash
npm run backend
# Runs at http://localhost:3001
# Proxies Valhalla, handles weather, stores activities
```

### Docker Services

```bash
# Start all services
docker compose -f docker-compose.valhalla.yml up -d
docker compose -f docker-compose.database.yml up -d

# Check status
docker ps

# View logs
docker logs -f aeroroute-valhalla
docker logs -f aeroroute-db

# Stop services
docker compose -f docker-compose.valhalla.yml down
docker compose -f docker-compose.database.yml down

# Restart (useful if hung)
docker restart aeroroute-valhalla
docker restart aeroroute-db
```

### Production Build

```bash
npm run build
npm start
# Runs at http://localhost:3000
# Optimized, no source maps
```

## Project Structure

```
C:\AeroRoute\
├── app/
│   ├── api/                  # API routes (future)
│   ├── layout.tsx            # Root layout
│   ├── page.tsx              # Home page
│   └── globals.css           # Global Tailwind styles
├── components/
│   ├── Map.tsx               # MapLibre map component
│   ├── RouteControls.tsx     # Left sidebar controls
│   ├── WeatherStrip.tsx      # Weather display
│   ├── RouteMetrics.tsx      # Route stats
│   └── ActivityFeed.tsx      # GPX import & ride list
├── lib/
│   ├── api.ts                # API call wrappers
│   └── types.ts              # TypeScript interfaces
├── backend/
│   └── server.js             # Node.js backend (routing, activities, weather)
├── database/
│   └── init/
│       └── 01_schema.sql     # PostgreSQL schema
├── routing/
│   └── test-valhalla-route.ps1  # Valhalla routing test
├── gpx_samples/              # Sample GPX files
├── custom_files/             # Valhalla data (OSM, tiles)
├── docker-compose.valhalla.yml
├── docker-compose.database.yml
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.js
├── postcss.config.js
└── .env.local                # Environment variables (not committed)
```

## Local Development Workflow

1. **Verify Docker services are running:**
   ```bash
   docker ps
   ```

2. **Check Valhalla routing:**
   ```bash
   .\routing\test-valhalla-route.ps1
   ```

3. **Start dev server:**
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   - http://localhost:3000 (Next.js app)
   - App calls backend at http://localhost:3001
   - Backend calls Valhalla at http://localhost:8002

5. **Build a route:**
   - Select start/finish locations
   - Adjust preferences
   - Click "Build Route"
   - Real route appears on map

## Troubleshooting

### Valhalla not found

```bash
# Check if container is running
docker ps | findstr valhalla

# If not, start it
docker compose -f docker-compose.valhalla.yml up -d

# Check logs
docker logs aeroroute-valhalla
```

### Database connection error

```bash
# Check if PostgreSQL is running
docker ps | findstr postgres

# If not, start it
docker compose -f docker-compose.database.yml up -d

# Reset database (deletes all data)
docker compose -f docker-compose.database.yml down -v
docker compose -f docker-compose.database.yml up -d
```

### Map not loading

- Check `.env.local` has valid `NEXT_PUBLIC_MAPTILER_KEY`
- Verify MapTiler key is not expired
- Check network tab in browser DevTools for 401/403 errors
- On local dev, key doesn't need HTTP origin restriction

### Routes not building

- Verify Valhalla container is running: `docker ps`
- Test routing directly: `.\routing\test-valhalla-route.ps1`
- Check backend is running: `npm run backend`
- Check browser console for errors

### Weather not updating

- Verify `NEXT_PUBLIC_WEATHER_API_KEY` is set in `.env.local`
- Check OpenWeatherMap API quota hasn't been exceeded
- Weather is cached for 30 minutes to save API calls

## Deployment

### Deploy to Vercel (Recommended for Next.js)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard
# NEXT_PUBLIC_MAPTILER_KEY=...
# NEXT_PUBLIC_WEATHER_API_KEY=...
# NEXT_PUBLIC_API_URL=https://your-api-domain.com
```

### Self-Hosted Deployment

1. **Build:**
   ```bash
   npm run build
   ```

2. **Deploy `.next/` folder to your server**

3. **Run backend separately:**
   ```bash
   node backend/server.js
   ```

4. **Keep Docker services running:**
   - Valhalla routing
   - PostgreSQL database

## API Reference

### POST /api/route

Builds a cycling route with preferences.

**Request:**
```json
{
  "startLat": 43.6629,
  "startLon": -79.3957,
  "finishLat": 44.008,
  "finishLon": -79.452,
  "surface": "balanced",
  "climbingAppetite": 50,
  "gravelPriority": 50,
  "windAvoidance": 50,
  "avoidHeadwinds": true,
  "bikeLanePreference": true,
  "currentWind": { "speed": 15, "direction": "NW" }
}
```

**Response:**
```json
{
  "coordinates": [[lng, lat], ...],
  "distance": 24800,
  "elevation_gain": 397,
  "time": 5937,
  "route_score": 91,
  "surface_breakdown": {
    "pavement": 24,
    "gravel": 39,
    "bikelane": 37
  },
  "wind_impact": "Low"
}
```

### GET /api/weather

Fetches weather for coordinates.

**Request:** `?lat=43.6629&lon=-79.3957`

**Response:**
```json
{
  "temp": 21,
  "precipitation": 18,
  "wind": {
    "speed": 24,
    "direction": "WNW"
  },
  "description": "Mostly Cloudy"
}
```

### GET /api/activities

Lists imported activities.

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Morning Tempo",
    "date": "Today",
    "distance": 38400,
    "duration": 6360,
    "elevation_gain": 412,
    "type": "road",
    "coordinates": [[lng, lat], ...]
  }
]
```

## Performance Tips

1. **Map Loading:**
   - MapLibre is lightweight (~150KB gzipped)
   - Tiles load on-demand from MapTiler CDN
   - Use dark theme for faster map rendering

2. **Routing:**
   - Routes are cached in browser for 30 minutes
   - Valhalla pre-computes tiles from OSM data
   - Consider expanding to multi-region extracts later

3. **Weather:**
   - Cached for 30 minutes to save API quota
   - Only fetches when route is built, not on every preference change

## Next Steps

- [ ] Add address search (instead of dropdown)
- [ ] Add route sharing (generate URL with saved preferences)
- [ ] Add user accounts & ride history
- [ ] Add elevation profile visualization
- [ ] Add multi-region support (expand beyond GTA)
- [ ] Add turn-by-turn navigation mode
- [ ] Add social features (friends, leaderboards)
- [ ] Mobile app (React Native)

## License

MIT

## Support

For questions or issues, contact: lhjlhjlhjlhjlhjlhj8@gmail.com
