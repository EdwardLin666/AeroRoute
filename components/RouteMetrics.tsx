'use client'

import { RouteData, RoutePreferences } from '@/lib/types'

interface RouteMetricsProps {
  route: RouteData
  preferences: RoutePreferences
}

export default function RouteMetrics({ route, preferences }: RouteMetricsProps) {
  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
  }

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-4 backdrop-blur-sm bg-opacity-90 max-w-xs">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-slate-400">Distance</p>
          <strong className="text-lg">{(route.distance / 1000).toFixed(1)} km</strong>
        </div>
        <div>
          <p className="text-xs text-slate-400">Gain</p>
          <strong className="text-lg">{Math.round(route.elevation_gain)} m</strong>
        </div>
        <div>
          <p className="text-xs text-slate-400">Time</p>
          <strong className="text-lg">{formatTime(route.time)}</strong>
        </div>
        <div>
          <p className="text-xs text-slate-400">Route score</p>
          <strong className="text-lg text-green-400">{route.route_score}</strong>
        </div>
      </div>
    </div>
  )
}
