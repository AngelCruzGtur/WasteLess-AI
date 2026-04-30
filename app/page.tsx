"use client"

import { useState, useCallback } from "react"
import dynamic from "next/dynamic"
import useSWR, { mutate } from "swr"
import { FoodPostingForm } from "@/components/food-posting-form"
import { ShelterStatusCard } from "@/components/shelter-status-card"
import { AIDistributionPanel } from "@/components/ai-distribution-panel"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import type { Restaurant, Shelter, Donation, DistributionPlan } from "@/lib/types"
import { Leaf, MapPin, Home, Package, Clock, Utensils, Table2, CheckCircle2, XCircle, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"

const DistributionMap = dynamic(
  () => import("@/components/distribution-map").then((mod) => mod.DistributionMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-muted animate-pulse rounded-lg flex items-center justify-center">
        <MapPin className="h-8 w-8 text-muted-foreground/50" />
      </div>
    ),
  }
)

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface DataResponse {
  restaurants: Restaurant[]
  shelters: Shelter[]
  donations: Donation[]
  distributionPlans: DistributionPlan[]
}

export default function DashboardPage() {
  const [selectedDonation, setSelectedDonation] = useState<Donation | null>(null)
  const [selectedShelter, setSelectedShelter] = useState<Shelter | null>(null)
  const [localPlans, setLocalPlans] = useState<DistributionPlan[]>([])
  const [newDonationTrigger, setNewDonationTrigger] = useState<Donation | null>(null)

  const { data, error, isLoading } = useSWR<DataResponse>("/api/data", fetcher, {
    refreshInterval: 30000,
  })

  const handlePostFood = async (formData: {
    restaurant_id: string
    food_type: string
    quantity: number
    pickup_radius_km: number
    expiration_hours: number
  }) => {
    try {
      const response = await fetch("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (!response.ok) throw new Error("Failed to create donation")

      const newDonation = await response.json()
      setSelectedDonation(newDonation)
      setNewDonationTrigger(newDonation)
      mutate("/api/data")
    } catch (error) {
      console.error("Error posting food:", error)
    }
  }

  const handleDistributionPlanGenerated = useCallback((plans: DistributionPlan[]) => {
    setLocalPlans(plans)
  }, [])

  const handleClearAllDonations = async () => {
    if (!confirm("Clear all active donations? This is for development only.")) return
    
    try {
      const pendingIds = donations.filter((d) => d.status === "pending").map((d) => d.id)
      await Promise.all(
        pendingIds.map((id) =>
          fetch(`/api/donations?id=${id}`, { method: "DELETE" })
        )
      )
      setSelectedDonation(null)
      mutate("/api/data")
    } catch (error) {
      console.error("Error clearing donations:", error)
    }
  }

  const restaurants = data?.restaurants || []
  const shelters = data?.shelters || []
  const donations = data?.donations || []
  const distributionPlans = [...(data?.distributionPlans || []), ...localPlans]

  const criticalCount = shelters.filter((s) => Number(s.food_supply_days) < 1).length
  const lowCount = shelters.filter((s) => Number(s.food_supply_days) >= 1 && Number(s.food_supply_days) < 2).length
  const pendingDonations = donations.filter((d) => d.status === "pending")

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-destructive">Error loading data</h2>
          <p className="text-muted-foreground mt-2">Please try refreshing the page</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      <header className="flex-shrink-0 border-b bg-card px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary/10">
              <Leaf className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">WasteLess AI</h1>
              <p className="text-sm text-muted-foreground">Food Redistribution Platform</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {criticalCount > 0 && (
              <Badge variant="destructive" className="gap-1">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                </span>
                {criticalCount} Critical
              </Badge>
            )}
            {lowCount > 0 && (
              <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50">
                {lowCount} Low Supply
              </Badge>
            )}
            <Badge variant="secondary">{pendingDonations.length} Active Donations</Badge>
            {pendingDonations.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearAllDonations}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Clear All
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-[380px] flex-shrink-0 border-r bg-card flex flex-col">
          <Tabs defaultValue="post" className="flex-1 flex flex-col">
            <TabsList className="m-4 mb-0 grid grid-cols-4">
              <TabsTrigger value="post" className="gap-1 text-[11px] px-1">
                <MapPin className="h-3 w-3" />
                Post
              </TabsTrigger>
              <TabsTrigger value="donations" className="gap-1 text-[11px] px-1">
                <Package className="h-3 w-3" />
                Active
                {pendingDonations.length > 0 && (
                  <span className="ml-0.5 min-w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center px-1">
                    {pendingDonations.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-1 text-[11px] px-1">
                <Table2 className="h-3 w-3" />
                History
              </TabsTrigger>
              <TabsTrigger value="shelters" className="gap-1 text-[11px] px-1">
                <Home className="h-3 w-3" />
                Shelters
                {criticalCount > 0 && (
                  <span className="ml-0.5 min-w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center px-1">
                    {criticalCount}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="post" className="flex-1 p-4 pt-4 overflow-hidden">
              {isLoading ? (
                <Skeleton className="h-[400px] w-full" />
              ) : (
                <FoodPostingForm restaurants={restaurants} onSubmit={handlePostFood} />
              )}
            </TabsContent>

            <TabsContent value="donations" className="flex-1 overflow-hidden m-0 p-0 data-[state=active]:flex data-[state=active]:flex-col">
              <ScrollArea className="flex-1 h-0 min-h-0">
                <div className="p-4 space-y-3">
                  {isLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-[120px] w-full" />
                    ))
                  ) : pendingDonations.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p className="font-medium">No active donations</p>
                      <p className="text-sm mt-1">Post surplus food to get started</p>
                    </div>
                  ) : (
                    pendingDonations.map((donation) => {
                      const restaurant = restaurants.find((r) => r.id === donation.restaurant_id)
                      const expiresAt = new Date(donation.expiration_time)
                      const hoursLeft = Math.max(0, Math.round((expiresAt.getTime() - Date.now()) / (1000 * 60 * 60)))
                      
                      return (
                        <div
                          key={donation.id}
                          onClick={() => setSelectedDonation(donation)}
                          className={`p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                            selectedDonation?.id === donation.id
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "border-border bg-card hover:border-primary/50"
                          }`}
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <div className="p-1.5 rounded-lg bg-amber-100">
                                <Utensils className="h-4 w-4 text-amber-600" />
                              </div>
                              <div>
                                <h4 className="font-semibold text-sm">{donation.food_type}</h4>
                                <p className="text-xs text-muted-foreground">{restaurant?.name || "Unknown"}</p>
                              </div>
                            </div>
                            <Badge variant={hoursLeft <= 2 ? "destructive" : hoursLeft <= 6 ? "outline" : "secondary"} className="text-xs">
                              <Clock className="h-3 w-3 mr-1" />
                              {hoursLeft}h left
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="bg-muted/50 rounded px-2 py-1.5">
                              <span className="text-muted-foreground">Quantity:</span>
                              <span className="font-medium ml-1">{donation.quantity} servings</span>
                            </div>
                            <div className="bg-muted/50 rounded px-2 py-1.5">
                              <span className="text-muted-foreground">Radius:</span>
                              <span className="font-medium ml-1">{donation.pickup_radius_km}km</span>
                            </div>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="history" className="flex-1 overflow-hidden m-0 p-0 data-[state=active]:flex data-[state=active]:flex-col">
              <ScrollArea className="flex-1 h-0 min-h-0">
                <div className="p-4">
                  <div className="text-xs text-muted-foreground mb-3 flex items-center justify-between">
                    <span>All Donations</span>
                    <span>{donations.length} total</span>
                  </div>
                  
                  {isLoading ? (
                    <div className="space-y-2">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Skeleton key={i} className="h-16 w-full" />
                      ))}
                    </div>
                  ) : donations.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Table2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p className="font-medium">No donation history</p>
                      <p className="text-sm mt-1">Donations will appear here</p>
                    </div>
                  ) : (
                    <div className="border rounded-lg overflow-hidden">
                      <table className="w-full text-xs">
                        <thead className="bg-muted/50">
                          <tr>
                            <th className="text-left p-2 font-medium">Food</th>
                            <th className="text-left p-2 font-medium">Qty</th>
                            <th className="text-left p-2 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {donations.map((donation) => {
                            const restaurant = restaurants.find((r) => r.id === donation.restaurant_id)
                            const isPending = donation.status === "pending"
                            const isExpired = new Date(donation.expiration_time) < new Date()
                            
                            return (
                              <tr 
                                key={donation.id} 
                                onClick={() => setSelectedDonation(donation)}
                                className={`hover:bg-muted/30 cursor-pointer transition-colors ${
                                  selectedDonation?.id === donation.id ? "bg-primary/5" : ""
                                }`}
                              >
                                <td className="p-2">
                                  <div className="font-medium">{donation.food_type}</div>
                                  <div className="text-muted-foreground text-[10px]">{restaurant?.name}</div>
                                </td>
                                <td className="p-2 text-muted-foreground">
                                  {donation.quantity}
                                </td>
                                <td className="p-2">
                                  {isPending ? (
                                    isExpired ? (
                                      <div className="flex items-center gap-1 text-destructive">
                                        <XCircle className="h-3 w-3" />
                                        <span>Expired</span>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-1 text-amber-600">
                                        <Clock className="h-3 w-3" />
                                        <span>Pending</span>
                                      </div>
                                    )
                                  ) : (
                                    <div className="flex items-center gap-1 text-primary">
                                      <CheckCircle2 className="h-3 w-3" />
                                      <span>Completed</span>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="shelters" className="flex-1 overflow-hidden m-0 p-0 data-[state=active]:flex data-[state=active]:flex-col">
              <ScrollArea className="flex-1 h-0 min-h-0">
                <div className="p-4 space-y-3">
                  {isLoading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-[160px] w-full" />
                    ))
                  ) : (
                    shelters
                      .sort((a, b) => Number(a.food_supply_days) - Number(b.food_supply_days))
                      .map((shelter) => (
                        <ShelterStatusCard
                          key={shelter.id}
                          shelter={shelter}
                          isSelected={selectedShelter?.id === shelter.id}
                          onClick={() => setSelectedShelter(shelter)}
                        />
                      ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </aside>

        <main className="flex-1 p-4 overflow-hidden">
          {isLoading ? (
            <Skeleton className="h-full w-full rounded-lg" />
          ) : (
            <DistributionMap
              restaurants={restaurants}
              shelters={shelters}
              donations={donations}
              distributionPlans={distributionPlans}
              selectedDonation={selectedDonation}
              onSelectDonation={setSelectedDonation}
              onSelectShelter={setSelectedShelter}
            />
          )}
        </main>

        <aside className="w-[400px] flex-shrink-0 border-l bg-card p-4">
          <div className="h-full">
            <AIDistributionPanel
              selectedDonation={selectedDonation}
              shelters={shelters}
              onDistributionPlanGenerated={handleDistributionPlanGenerated}
              newDonationTrigger={newDonationTrigger}
            />
          </div>
        </aside>
      </div>
    </div>
  )
}
