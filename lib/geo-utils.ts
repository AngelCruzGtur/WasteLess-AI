// Geographical utility functions for WasteLess AI

/**
 * Calculate distance between two coordinates using Haversine formula
 * @returns distance in kilometers
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371 // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  
  return R * c
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180)
}

/**
 * Check if a point is within a radius of another point
 */
export function isWithinRadius(
  centerLat: number,
  centerLon: number,
  pointLat: number,
  pointLon: number,
  radiusKm: number
): boolean {
  return calculateDistance(centerLat, centerLon, pointLat, pointLon) <= radiusKm
}

/**
 * Filter shelters within a certain radius of a restaurant
 */
export function getSheltersInRadius<T extends { latitude: number; longitude: number }>(
  shelters: T[],
  centerLat: number,
  centerLon: number,
  radiusKm: number
): (T & { distance: number })[] {
  return shelters
    .map(shelter => ({
      ...shelter,
      distance: calculateDistance(centerLat, centerLon, shelter.latitude, shelter.longitude)
    }))
    .filter(shelter => shelter.distance <= radiusKm)
    .sort((a, b) => a.distance - b.distance)
}

/**
 * Format distance for display
 */
export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)}m`
  }
  return `${km.toFixed(1)}km`
}

/**
 * Convert km radius to meters for Leaflet circle
 */
export function kmToMeters(km: number): number {
  return km * 1000
}

// SF Bay Area default center
export const SF_CENTER: [number, number] = [37.7749, -122.4194]
export const DEFAULT_ZOOM = 13

/**
 * Get road distance and duration between two points using OSRM (Open Source Routing Machine)
 * Free and no API key required
 * @returns distance in km and duration in minutes, or null if routing fails
 */
export async function getRoadDistance(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number
): Promise<{ distance: number; duration: number } | null> {
  try {
    const response = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${fromLon},${fromLat};${toLon},${toLat}?overview=false`
    )
    
    if (!response.ok) {
      return null
    }
    
    const data = await response.json()
    
    if (data.code !== "Ok" || !data.routes || data.routes.length === 0) {
      return null
    }
    
    const route = data.routes[0]
    return {
      distance: route.distance / 1000, // Convert meters to km
      duration: route.duration / 60, // Convert seconds to minutes
    }
  } catch {
    return null
  }
}

/**
 * Get road distances from one point to multiple destinations (batched)
 * Uses OSRM table service for efficiency
 */
export async function getRoadDistances(
  fromLat: number,
  fromLon: number,
  destinations: Array<{ id: string; latitude: number; longitude: number }>
): Promise<Map<string, { distance: number; duration: number }>> {
  const results = new Map<string, { distance: number; duration: number }>()
  
  if (destinations.length === 0) {
    return results
  }
  
  try {
    // Build coordinates string: origin first, then all destinations
    const coords = [
      `${fromLon},${fromLat}`,
      ...destinations.map((d) => `${d.longitude},${d.latitude}`),
    ].join(";")
    
    const response = await fetch(
      `https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=distance,duration`
    )
    
    if (!response.ok) {
      // Fallback to straight-line distance
      for (const dest of destinations) {
        const straightLine = calculateDistance(fromLat, fromLon, dest.latitude, dest.longitude)
        results.set(dest.id, {
          distance: straightLine * 1.3, // Approximate road distance multiplier
          duration: (straightLine / 40) * 60, // Assume 40km/h average speed
        })
      }
      return results
    }
    
    const data = await response.json()
    
    if (data.code !== "Ok") {
      // Fallback
      for (const dest of destinations) {
        const straightLine = calculateDistance(fromLat, fromLon, dest.latitude, dest.longitude)
        results.set(dest.id, {
          distance: straightLine * 1.3,
          duration: (straightLine / 40) * 60,
        })
      }
      return results
    }
    
    // Extract distances and durations from the table
    const distances = data.distances[0] // First row is from source to all destinations
    const durations = data.durations[0]
    
    for (let i = 0; i < destinations.length; i++) {
      results.set(destinations[i].id, {
        distance: (distances[i + 1] || 0) / 1000, // Skip first (self), convert to km
        duration: (durations[i + 1] || 0) / 60, // Convert to minutes
      })
    }
    
    return results
  } catch {
    // Fallback to straight-line estimates
    for (const dest of destinations) {
      const straightLine = calculateDistance(fromLat, fromLon, dest.latitude, dest.longitude)
      results.set(dest.id, {
        distance: straightLine * 1.3,
        duration: (straightLine / 40) * 60,
      })
    }
    return results
  }
}

/**
 * Format duration for display
 */
export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${Math.round(minutes)} min`
  }
  const hours = Math.floor(minutes / 60)
  const mins = Math.round(minutes % 60)
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
}
