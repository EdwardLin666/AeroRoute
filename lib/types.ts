export interface Location {
  name: string
  lat: number
  lon: number
}

export interface RoutePreferences {
  surface: 'balanced' | 'pavement' | 'gravel'
  climbingAppetite: number
  gravelPriority: number
  windAvoidance: number
  avoidHeadwinds: boolean
  bikeLanePreference: boolean
  scenicDetours: boolean
}

export interface RouteData {
  coordinates: [number, number][]
  distance: number
  elevation_gain: number
  time: number
  route_score: number
  surface_breakdown: {
    pavement: number
    gravel: number
    bikelane: number
  }
  wind_impact: string
}

export interface WeatherData {
  temp: number
  precipitation: number
  wind: {
    speed: number
    direction: string
  }
  description: string
}

export interface Activity {
  id: string
  name: string
  date: string
  distance: number
  duration: number
  elevation_gain: number
  type: string
  coordinates: [number, number][]
}
