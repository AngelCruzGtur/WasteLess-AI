// WasteLess AI TypeScript Types

export interface Restaurant {
  id: string
  name: string
  address: string
  latitude: number
  longitude: number
  contact_phone: string | null
  created_at: string
}

export interface Shelter {
  id: string
  name: string
  address: string
  latitude: number
  longitude: number
  capacity: number
  current_occupancy: number
  food_supply_days: number
  avg_meals_per_day: number
  contact_phone: string | null
  created_at: string
}

export interface Donation {
  id: string
  restaurant_id: string
  food_type: string
  quantity: number
  pickup_radius_km: number
  expiration_time: string
  status: 'pending' | 'distributed' | 'expired'
  created_at: string
  restaurant?: Restaurant
}

export interface DistributionPlan {
  id: string
  donation_id: string
  shelter_id: string
  allocated_quantity: number
  priority_score: number | null
  reasoning: string | null
  status: 'planned' | 'in_transit' | 'delivered'
  created_at: string
  shelter?: Shelter
}

export interface DonationWithRestaurant extends Donation {
  restaurant: Restaurant
}

export interface DistributionPlanWithDetails extends DistributionPlan {
  shelter: Shelter
  donation: DonationWithRestaurant
}

// Demo scenario types
export interface DemoScenario {
  id: string
  name: string
  description: string
  donation: Omit<Donation, 'id' | 'created_at'>
  expectedOutcome: string
}

// Map types
export interface MapMarker {
  id: string
  type: 'restaurant' | 'shelter'
  position: [number, number]
  name: string
  data: Restaurant | Shelter
}

// AI Distribution types
export interface AllocationResult {
  shelterId: string
  shelterName: string
  quantity: number
  priorityScore: number
  reasoning: string
  distance: number
}

export interface DistributionAnalysis {
  totalServings: number
  allocations: AllocationResult[]
  summary: string
}

// Supply level helpers
export type SupplyLevel = 'critical' | 'low' | 'moderate' | 'good'

export function getSupplyLevel(daysRemaining: number): SupplyLevel {
  if (daysRemaining < 1) return 'critical'
  if (daysRemaining < 2) return 'low'
  if (daysRemaining < 4) return 'moderate'
  return 'good'
}

export function getSupplyLevelColor(level: SupplyLevel): string {
  switch (level) {
    case 'critical': return 'text-red-600'
    case 'low': return 'text-orange-500'
    case 'moderate': return 'text-yellow-600'
    case 'good': return 'text-green-600'
  }
}

export function getSupplyLevelBgColor(level: SupplyLevel): string {
  switch (level) {
    case 'critical': return 'bg-red-100'
    case 'low': return 'bg-orange-100'
    case 'moderate': return 'bg-yellow-100'
    case 'good': return 'bg-green-100'
  }
}
