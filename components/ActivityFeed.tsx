'use client'

import { useState, useEffect } from 'react'
import { Activity } from '@/lib/types'
import { fetchActivities, deleteActivity } from '@/lib/api'

interface ActivityFeedProps {
  route?: any
}

export default function ActivityFeed({ route }: ActivityFeedProps) {
  const [activities, setActivities] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadActivities = async () => {
      try {
        const data = await fetchActivities()
        setActivities(data)
      } catch (error) {
        console.error('Failed to load activities:', error)
      } finally {
        setLoading(false)
      }
    }

    loadActivities()
  }, [])

  const handleDelete = async (id: string) => {
    try {
      await deleteActivity(id)
      setActivities(activities.filter((a) => a.id !== id))
    } catch (error) {
      console.error('Failed to delete activity:', error)
    }
  }

  const handleClearImports = async () => {
    if (confirm('Clear all imported activities?')) {
      for (const activity of activities) {
        try {
          await deleteActivity(activity.id)
        } catch (error) {
          console.error('Failed to delete activity:', error)
        }
      }
      setActivities([])
    }
  }

  const handleGPXImport = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const files = e.dataTransfer.files
    // TODO: Implement GPX parsing and upload
  }

  return (
    <div className="bg-slate-800 border-t border-slate-700 p-6 overflow-y-auto max-h-64">
      <div className="mb-4">
        <h2 className="text-lg font-bold mb-4">Activity Dashboard</h2>

        {route && (
          <div className="bg-slate-700 rounded-lg p-4 mb-4">
            <p className="text-sm text-slate-400">Active route</p>
            <h3 className="font-bold">Route calculated</h3>
            <div className="grid grid-cols-4 gap-4 mt-2 text-sm">
              <div>
                <p className="text-slate-400">Distance</p>
                <strong>{(route.distance / 1000).toFixed(1)} km</strong>
              </div>
              <div>
                <p className="text-slate-400">Elevation</p>
                <strong>{Math.round(route.elevation_gain)} m</strong>
              </div>
              <div>
                <p className="text-slate-400">Surface</p>
                <strong>Mixed</strong>
              </div>
              <div>
                <p className="text-slate-400">Wind impact</p>
                <strong>Low</strong>
              </div>
            </div>
          </div>
        )}

        {/* GPX Import Zone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleGPXImport}
          className="border-2 border-dashed border-slate-600 rounded-lg p-4 text-center cursor-pointer hover:border-blue-500 hover:bg-slate-700 transition mb-4"
        >
          <p className="text-sm font-semibold">📁 Import GPX</p>
          <p className="text-xs text-slate-400">Garmin, Wahoo, Apple Watch exports</p>
        </div>

        {/* Recent rides header */}
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold">Recent rides</h3>
          {activities.length > 0 && (
            <button
              onClick={handleClearImports}
              className="text-xs text-red-400 hover:text-red-300"
            >
              ✕ Clear imports
            </button>
          )}
        </div>
      </div>

      {/* Activities list */}
      {loading ? (
        <p className="text-slate-400 text-sm">Loading activities...</p>
      ) : activities.length === 0 ? (
        <p className="text-slate-400 text-sm">No activities yet. Import a GPX file to get started.</p>
      ) : (
        <div className="space-y-2">
          {activities.map((activity) => (
            <div
              key={activity.id}
              className="bg-slate-700 rounded p-3 hover:bg-slate-600 transition"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold text-sm">{activity.name}</p>
                  <p className="text-xs text-slate-400">{activity.date}</p>
                  <div className="flex gap-4 mt-1 text-xs">
                    <span>📏 {activity.distance.toFixed(1)} km</span>
                    <span>⏱️ {Math.round(activity.duration / 60)}m</span>
                    <span>📈 {activity.elevation_gain}m</span>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(activity.id)}
                  className="text-slate-400 hover:text-red-400 text-lg"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
