'use client'

import { Location, RoutePreferences } from '@/lib/types'

const LOCATIONS = [
  { name: 'Toronto City Hall', lat: 43.6629, lon: -79.3957 },
  { name: 'Waterfront Trail', lat: 43.628, lon: -79.374 },
  { name: 'Scarborough Town Centre', lat: 43.7767, lon: -79.2425 },
  { name: 'Markham Unionville', lat: 43.8509, lon: -79.3593 },
  { name: 'Richmond Hill Centre', lat: 44.008, lon: -79.452 },
  { name: 'Vaughan Metropolitan Centre', lat: 43.8356, lon: -79.7413 },
]

interface RouteControlsProps {
  preferences: RoutePreferences
  setPreferences: (prefs: RoutePreferences) => void
  start: Location
  setStart: (loc: Location) => void
  finish: Location
  setFinish: (loc: Location) => void
  onBuildRoute: () => void
  loading: boolean
}

export default function RouteControls({
  preferences,
  setPreferences,
  start,
  setStart,
  finish,
  setFinish,
  onBuildRoute,
  loading,
}: RouteControlsProps) {
  const handlePreferenceChange = (key: string, value: any) => {
    setPreferences({
      ...preferences,
      [key]: value,
    })
  }

  return (
    <aside className="w-80 bg-slate-800 border-r border-slate-700 overflow-y-auto flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-slate-700">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center font-bold">A</div>
          <div>
            <p className="text-xs text-slate-400">Cycling intelligence</p>
            <h1 className="text-xl font-bold">AeroRoute</h1>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="p-6 space-y-6 flex-1">
        {/* Start/Finish locations */}
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase">Start</label>
            <select
              value={start.name}
              onChange={(e) => {
                const loc = LOCATIONS.find((l) => l.name === e.target.value)
                if (loc) setStart(loc)
              }}
              className="w-full mt-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded text-sm"
            >
              {LOCATIONS.map((loc) => (
                <option key={loc.name} value={loc.name}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase">Finish</label>
            <select
              value={finish.name}
              onChange={(e) => {
                const loc = LOCATIONS.find((l) => l.name === e.target.value)
                if (loc) setFinish(loc)
              }}
              className="w-full mt-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded text-sm"
            >
              {LOCATIONS.map((loc) => (
                <option key={loc.name} value={loc.name}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-slate-400">Local Valhalla routing ready</p>
        </div>

        {/* Surface preference */}
        <div>
          <label className="text-xs font-semibold text-slate-400 uppercase">Surface preference</label>
          <div className="flex gap-2 mt-2">
            {['Balanced', 'Pavement', 'Gravel'].map((type) => (
              <button
                key={type}
                onClick={() =>
                  handlePreferenceChange('surface', type.toLowerCase())
                }
                className={`flex-1 py-2 px-3 rounded text-sm font-medium transition ${
                  preferences.surface === type.toLowerCase()
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Sliders */}
        <div className="space-y-4">
          {[
            { key: 'climbingAppetite', label: 'Climbing appetite' },
            { key: 'gravelPriority', label: 'Gravel priority' },
            { key: 'windAvoidance', label: 'Wind avoidance' },
          ].map(({ key, label }) => (
            <div key={key}>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-slate-400 uppercase">{label}</label>
                <strong className="text-sm">{preferences[key as keyof RoutePreferences]}</strong>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={preferences[key as keyof RoutePreferences]}
                onChange={(e) =>
                  handlePreferenceChange(key, parseInt(e.target.value))
                }
                className="w-full"
              />
            </div>
          ))}
        </div>

        {/* Checkboxes */}
        <div className="space-y-2">
          {[
            { key: 'avoidHeadwinds', label: 'Avoid headwinds' },
            { key: 'bikeLanePreference', label: 'Prefer bike lanes' },
            { key: 'scenicDetours', label: 'Scenic detours' },
          ].map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences[key as keyof RoutePreferences] as boolean}
                onChange={(e) =>
                  handlePreferenceChange(key, e.target.checked)
                }
                className="rounded"
              />
              <span className="text-sm">{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Build Route button */}
      <div className="p-6 border-t border-slate-700">
        <button
          onClick={onBuildRoute}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-bold py-3 px-4 rounded transition flex items-center justify-center gap-2"
        >
          {loading ? '🔄 Building...' : '🛣️ Build Route'}
        </button>
      </div>
    </aside>
  )
}
