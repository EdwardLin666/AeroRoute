'use client'

import { useState, useEffect, useRef } from 'react'
import Map from '@/components/Map'
import RouteControls from '@/components/RouteControls'
import ActivityFeed from '@/components/ActivityFeed'
import WeatherStrip from '@/components/WeatherStrip'
import RouteMetrics from '@/components/RouteMetrics'
import { buildRoute, fetchWeather } from '@/lib/api'

export default function Home() {
  const [route, setRoute] = useState<any>(null)
  const [weather, setWeather] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [preferences, setPreferences] = useState({
    surface: 'balanced',
    climbingAppetite: 50,
    gravelPriority: 50,
    windAvoidance: 50,
    avoidHeadwinds: true,
    bikeLanePreference: true,
    scenicDetours: false,
  })
  const [start, setStart] = useState({ name: 'Toronto City Hall', lat: 43.6629, lon: -79.3957 })
  const [finish, setFinish] = useState({ name: 'Richmond Hill Centre', lat: 44.008, lon: -79.452 })

  // Fetch weather on mount
  useEffect(() => {
    const fetchWeatherData = async () => {
      try {
        const data = await fetchWeather(start.lat, start.lon)
        setWeather(data)
      } catch (error) {
        console.error('Failed to fetch weather:', error)
      }
    }
    
    fetchWeatherData()
    const interval = setInterval(fetchWeatherData, 30 * 60 * 1000) // Refresh every 30 min
    return () => clearInterval(interval)
  }, [start])

  const handleBuildRoute = async () => {
    setLoading(true)
    try {
      const routeData = await buildRoute({
        start: { lat: start.lat, lon: start.lon },
        finish: { lat: finish.lat, lon: finish.lon },
        preferences
      })
      setRoute(routeData)
    } catch (error) {
      console.error('Failed to build route:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-screen bg-slate-900 text-slate-50">
      {/* Left sidebar - Controls */}
      <RouteControls
        preferences={preferences}
        setPreferences={setPreferences}
        start={start}
        setStart={setStart}
        finish={finish}
        setFinish={setFinish}
        onBuildRoute={handleBuildRoute}
        loading={loading}
      />

      {/* Right section - Map & Activity */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top - Map */}
        <div className="flex-1 relative">
          <Map route={route} start={start} finish={finish} />
          
          {/* Weather strip overlay */}
          <div className="absolute top-4 right-4 z-10">
            <WeatherStrip weather={weather} />
          </div>

          {/* Route metrics overlay */}
          {route && (
            <div className="absolute bottom-4 right-4 z-10">
              <RouteMetrics route={route} preferences={preferences} />
            </div>
          )}
        </div>

        {/* Bottom - Activity feed */}
        <ActivityFeed route={route} />
      </div>
    </div>
  )
}
