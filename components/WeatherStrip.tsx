'use client'

import { WeatherData } from '@/lib/types'

interface WeatherStripProps {
  weather?: WeatherData
}

export default function WeatherStrip({ weather }: WeatherStripProps) {
  if (!weather) return null

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-4 backdrop-blur-sm bg-opacity-90">
      <div className="flex gap-6">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🌡️</span>
          <strong>{Math.round(weather.temp)}°C</strong>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-2xl">💧</span>
          <strong>{weather.precipitation}%</strong>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-2xl">💨</span>
          <strong>{weather.wind.direction} {Math.round(weather.wind.speed)} km/h</strong>
        </div>
      </div>
    </div>
  )
}
