"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import type { Restaurant, Shelter, Donation, DistributionPlan } from "@/lib/types"

interface DistributionMapProps {
  restaurants: Restaurant[]
  shelters: Shelter[]
  donations: Donation[]
  distributionPlans: DistributionPlan[]
  selectedDonation: Donation | null
  onSelectDonation: (donation: Donation | null) => void
  onSelectShelter: (shelter: Shelter) => void
}

const getShelterUrgency = (shelter: Shelter): "critical" | "low" | "stable" => {
  const supplyDays = Number(shelter.food_supply_days)
  if (supplyDays < 1) return "critical"
  if (supplyDays < 2) return "low"
  return "stable"
}

export function DistributionMap({
  restaurants,
  shelters,
  donations,
  distributionPlans,
  selectedDonation,
  onSelectDonation,
  onSelectShelter,
}: DistributionMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const markersRef = useRef<L.LayerGroup | null>(null)
  const circlesRef = useRef<L.LayerGroup | null>(null)
  const linesRef = useRef<L.LayerGroup | null>(null)
  const [isMapReady, setIsMapReady] = useState(false)
  const [L, setL] = useState<typeof import("leaflet") | null>(null)

  // Load Leaflet dynamically on client
  useEffect(() => {
    let mounted = true
    
    const loadLeaflet = async () => {
      const leaflet = await import("leaflet")
      await import("leaflet/dist/leaflet.css")
      if (mounted) {
        setL(leaflet.default)
      }
    }
    
    loadLeaflet()
    
    return () => {
      mounted = false
    }
  }, [])

  // Initialize map after Leaflet loads
  useEffect(() => {
    if (!L || !mapContainerRef.current || mapInstanceRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: [37.7749, -122.4194], // SF center
      zoom: 10,
      zoomControl: true,
    })

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map)

    mapInstanceRef.current = map
    markersRef.current = L.layerGroup().addTo(map)
    circlesRef.current = L.layerGroup().addTo(map)
    linesRef.current = L.layerGroup().addTo(map)
    setIsMapReady(true)

    return () => {
      map.remove()
      mapInstanceRef.current = null
      markersRef.current = null
      circlesRef.current = null
      linesRef.current = null
      setIsMapReady(false)
    }
  }, [L])

  // Create icon factory functions
  const createRestaurantIcon = useCallback(() => {
    if (!L) return null
    return L.divIcon({
      className: "custom-marker",
      html: `<div class="w-8 h-8 rounded-full bg-amber-500 border-2 border-white shadow-lg flex items-center justify-center">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>
      </div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    })
  }, [L])

  const createShelterIcon = useCallback((urgency: "critical" | "low" | "stable") => {
    if (!L) return null
    const colors = {
      critical: "bg-red-500",
      low: "bg-amber-500",
      stable: "bg-emerald-500",
    }
    return L.divIcon({
      className: "custom-marker",
      html: `<div class="w-8 h-8 rounded-full ${colors[urgency]} border-2 border-white shadow-lg flex items-center justify-center">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
      </div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    })
  }, [L])

  // Update markers when data changes
  useEffect(() => {
    if (!isMapReady || !L || !markersRef.current || !circlesRef.current || !linesRef.current) return

    const restaurantIcon = createRestaurantIcon()
    if (!restaurantIcon) return

    // Clear existing layers
    markersRef.current.clearLayers()
    circlesRef.current.clearLayers()
    linesRef.current.clearLayers()

    // Add restaurant markers with donations
    restaurants.forEach((restaurant) => {
      const restaurantDonations = donations.filter(
        (d) => d.restaurant_id === restaurant.id && d.status === "pending"
      )

      const marker = L.marker([restaurant.latitude, restaurant.longitude], {
        icon: restaurantIcon,
      })

      const popupContent = `
        <div class="p-2 min-w-[200px]">
          <h3 class="font-semibold text-emerald-700">${restaurant.name}</h3>
          <p class="text-sm text-gray-600">${restaurant.address}</p>
          ${
            restaurantDonations.length > 0
              ? `<div class="mt-2 pt-2 border-t">
                  <p class="text-sm font-medium">Active Donations:</p>
                  ${restaurantDonations
                    .map(
                      (d) => `
                    <div class="mt-1 p-1 bg-emerald-50 rounded text-xs">
                      ${d.food_type} - ${d.quantity} servings
                    </div>
                  `
                    )
                    .join("")}
                </div>`
              : '<p class="text-sm text-gray-400 mt-2">No active donations</p>'
          }
        </div>
      `

      marker.bindPopup(popupContent)
      marker.on("click", () => {
        if (restaurantDonations.length > 0) {
          onSelectDonation(restaurantDonations[0])
        }
      })

      markersRef.current!.addLayer(marker)

      // Add radius circles for donations
      restaurantDonations.forEach((donation) => {
        const isSelected = selectedDonation?.id === donation.id
        const circle = L.circle([restaurant.latitude, restaurant.longitude], {
          radius: Number(donation.pickup_radius_km) * 1000,
          color: isSelected ? "#10b981" : "#f59e0b",
          fillColor: isSelected ? "#10b981" : "#f59e0b",
          fillOpacity: isSelected ? 0.2 : 0.1,
          weight: isSelected ? 3 : 2,
          dashArray: isSelected ? undefined : "5, 5",
        })

        circle.on("click", () => onSelectDonation(donation))
        circlesRef.current!.addLayer(circle)
      })
    })

    // Add shelter markers
    shelters.forEach((shelter) => {
      const urgency = getShelterUrgency(shelter)
      const shelterIcon = createShelterIcon(urgency)
      if (!shelterIcon) return
      
      const marker = L.marker([shelter.latitude, shelter.longitude], {
        icon: shelterIcon,
      })

      const statusColors = {
        critical: "text-red-600 bg-red-50",
        low: "text-amber-600 bg-amber-50",
        stable: "text-emerald-600 bg-emerald-50",
      }

      const statusText = {
        critical: "Critical - < 1 day supply",
        low: "Low - < 2 days supply",
        stable: "Stable",
      }

      const popupContent = `
        <div class="p-2 min-w-[220px]">
          <h3 class="font-semibold text-emerald-700">${shelter.name}</h3>
          <p class="text-sm text-gray-600">${shelter.address}</p>
          <div class="mt-2 space-y-1">
            <div class="flex justify-between text-sm">
              <span class="text-gray-500">Occupancy:</span>
              <span class="font-medium">${shelter.current_occupancy}/${shelter.capacity}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-gray-500">Food Supply:</span>
              <span class="font-medium">${shelter.food_supply_days} days</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-gray-500">Daily Meals:</span>
              <span class="font-medium">${shelter.avg_meals_per_day}</span>
            </div>
          </div>
          <div class="mt-2 p-1 rounded text-center text-xs font-medium ${statusColors[urgency]}">
            ${statusText[urgency]}
          </div>
        </div>
      `

      marker.bindPopup(popupContent)
      marker.on("click", () => onSelectShelter(shelter))
      markersRef.current!.addLayer(marker)
    })

    // Draw distribution lines for selected donation
    if (selectedDonation) {
      const restaurant = restaurants.find((r) => r.id === selectedDonation.restaurant_id)
      if (restaurant) {
        const plans = distributionPlans.filter((p) => p.donation_id === selectedDonation.id)
        plans.forEach((plan) => {
          const shelter = shelters.find((s) => s.id === plan.shelter_id)
          if (shelter) {
            const line = L.polyline(
              [
                [restaurant.latitude, restaurant.longitude],
                [shelter.latitude, shelter.longitude],
              ],
              {
                color: "#10b981",
                weight: 3,
                opacity: 0.8,
                dashArray: "10, 5",
              }
            )

            // Add arrow decoration
            const midPoint = L.latLng(
              (restaurant.latitude + shelter.latitude) / 2,
              (restaurant.longitude + shelter.longitude) / 2
            )

            const label = L.divIcon({
              className: "distribution-label",
              html: `<div class="bg-emerald-500 text-white text-xs px-2 py-1 rounded-full shadow-lg font-medium">
                ${plan.allocated_quantity} servings
              </div>`,
              iconSize: [80, 24],
              iconAnchor: [40, 12],
            })

            const labelMarker = L.marker(midPoint, { icon: label })

            linesRef.current!.addLayer(line)
            linesRef.current!.addLayer(labelMarker)
          }
        })
      }
    }
  }, [isMapReady, L, createRestaurantIcon, createShelterIcon, restaurants, shelters, donations, distributionPlans, selectedDonation, onSelectDonation, onSelectShelter])

  if (!L) {
    return (
      <div className="relative h-full w-full rounded-lg overflow-hidden border border-border bg-muted flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Loading map...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative h-full w-full rounded-lg overflow-hidden border border-border">
      <div ref={mapContainerRef} className="h-full w-full" />
      
      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-card/95 backdrop-blur-sm rounded-lg p-3 shadow-lg border border-border z-[1000]">
        <h4 className="text-xs font-semibold text-foreground mb-2">Map Legend</h4>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-amber-500 border border-white shadow-sm" />
            <span className="text-xs text-muted-foreground">Restaurant</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-red-500 border border-white shadow-sm" />
            <span className="text-xs text-muted-foreground">Shelter (Critical)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-amber-500 border border-white shadow-sm" />
            <span className="text-xs text-muted-foreground">Shelter (Low)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-emerald-500 border border-white shadow-sm" />
            <span className="text-xs text-muted-foreground">Shelter (Stable)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full border-2 border-dashed border-amber-500 bg-amber-500/10" />
            <span className="text-xs text-muted-foreground">Pickup Radius</span>
          </div>
        </div>
      </div>
    </div>
  )
}
