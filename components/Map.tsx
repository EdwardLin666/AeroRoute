'use client'

import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Location } from '@/lib/types'

const MAPTILER_KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY || 'your_key_here'
const MAPTILER_STYLE = `https://api.maptiler.com/maps/outdoor-v4/style.json?key=${MAPTILER_KEY}`

interface MapProps {
  route?: any
  start: Location
  finish: Location
}

export default function Map({ route, start, finish }: MapProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)

  useEffect(() => {
    if (!mapContainer.current) return

    // Initialize map
    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: MAPTILER_STYLE,
      center: [
        (start.lon + finish.lon) / 2,
        (start.lat + finish.lat) / 2,
      ],
      zoom: 10,
    })

    // Add start/finish markers
    if (map.current && start) {
      new maplibregl.Marker({ color: '#22c55e' })
        .setLngLat([start.lon, start.lat])
        .addTo(map.current)
    }

    if (map.current && finish) {
      new maplibregl.Marker({ color: '#ef4444' })
        .setLngLat([finish.lon, finish.lat])
        .addTo(map.current)
    }

    return () => {
      map.current?.remove()
    }
  }, [start, finish])

  // Update route visualization
  useEffect(() => {
    if (!map.current || !route || !route.coordinates) return

    // Remove existing route layer if present
    if (map.current.getLayer('route-layer')) {
      map.current.removeLayer('route-layer')
    }
    if (map.current.getSource('route-source')) {
      map.current.removeSource('route-source')
    }

    // Add route source
    map.current.addSource('route-source', {
      type: 'geojson',
      data: {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: route.coordinates,
        },
        properties: {},
      },
    })

    // Add route layer
    map.current.addLayer({
      id: 'route-layer',
      type: 'line',
      source: 'route-source',
      paint: {
        'line-color': '#0066cc',
        'line-width': 4,
        'line-opacity': 0.8,
      },
    })

    // Fit bounds to route
    const bounds = route.coordinates.reduce(
      (bounds: any, coord: [number, number]) => bounds.extend(coord),
      new maplibregl.LngLatBounds(route.coordinates[0], route.coordinates[0])
    )
    map.current.fitBounds(bounds, { padding: 50 })
  }, [route])

  return (
    <div
      ref={mapContainer}
      className="w-full h-full"
      style={{ minHeight: '400px' }}
    />
  )
}
