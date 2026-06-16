import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

export async function buildRoute(params: any) {
  try {
    const response = await axios.post(`${API_URL}/api/route`, params)
    return response.data
  } catch (error) {
    console.error('Route building error:', error)
    throw error
  }
}

export async function fetchWeather(lat: number, lon: number) {
  try {
    const response = await axios.get(`${API_URL}/api/weather`, {
      params: { lat, lon }
    })
    return response.data
  } catch (error) {
    console.error('Weather fetch error:', error)
    throw error
  }
}

export async function fetchActivities() {
  try {
    const response = await axios.get(`${API_URL}/api/activities`)
    return Array.isArray(response.data) ? response.data : []
  } catch (error) {
    console.error('Activities fetch error:', error)
    return []
  }
}

export async function saveActivity(data: any) {
  try {
    const response = await axios.post(`${API_URL}/api/activities`, data)
    return response.data
  } catch (error) {
    console.error('Save activity error:', error)
    throw error
  }
}

export async function deleteActivity(id: string) {
  try {
    await axios.delete(`${API_URL}/api/activities/${id}`)
  } catch (error) {
    console.error('Delete activity error:', error)
    throw error
  }
}
