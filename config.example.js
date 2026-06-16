window.AEROROUTE_CONFIG = {
  mapStyleUrl: "https://api.maptiler.com/maps/outdoor-v4/style.json?key=YOUR_MAPTILER_KEY",
  openWeatherMapApiKey: "YOUR_OPENWEATHERMAP_KEY",
  weatherUnits: "metric",
  weatherLocation: {
    lat: 43.85,
    lon: -79.38,
    label: "York Region and Toronto",
  },
  routeApiUrl: "http://localhost:3001/api/route",
  activitiesApiUrl: "http://localhost:3001/api/activities",
  valhallaUrl: "http://localhost:8002",
  useValhalla: true,
  elevationProvider: "opentopodata",
  elevationUrl: "https://api.opentopodata.org/v1/aster30m",
};
