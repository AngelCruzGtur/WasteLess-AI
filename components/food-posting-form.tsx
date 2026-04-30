"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import type { Restaurant } from "@/lib/types"
import { UtensilsCrossed, Clock, MapPin, Package } from "lucide-react"

interface FoodPostingFormProps {
  restaurants: Restaurant[]
  onSubmit: (data: {
    restaurant_id: string
    food_type: string
    quantity: number
    pickup_radius_km: number
    expiration_hours: number
  }) => Promise<void>
  isLoading?: boolean
}

const foodTypes = [
  "Prepared Meals",
  "Fresh Produce",
  "Baked Goods",
  "Dairy Products",
  "Canned Foods",
  "Beverages",
  "Mixed Items",
]

export function FoodPostingForm({ restaurants, onSubmit, isLoading }: FoodPostingFormProps) {
  const [restaurantId, setRestaurantId] = useState("")
  const [foodType, setFoodType] = useState("")
  const [quantity, setQuantity] = useState(50)
  const [pickupRadius, setPickupRadius] = useState([10])
  const [expirationHours, setExpirationHours] = useState(4)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!restaurantId || !foodType) return

    await onSubmit({
      restaurant_id: restaurantId,
      food_type: foodType,
      quantity,
      pickup_radius_km: pickupRadius[0],
      expiration_hours: expirationHours,
    })

    // Reset form
    setFoodType("")
    setQuantity(50)
    setPickupRadius([10])
    setExpirationHours(4)
  }

  return (
    <Card className="border-primary/20 bg-card">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10">
            <UtensilsCrossed className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-lg">Post Surplus Food</CardTitle>
            <CardDescription>Share your excess food with shelters in need</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="restaurant" className="text-sm font-medium">
              Restaurant
            </Label>
            <Select value={restaurantId} onValueChange={setRestaurantId}>
              <SelectTrigger id="restaurant" className="bg-background">
                <SelectValue placeholder="Select restaurant" />
              </SelectTrigger>
              <SelectContent>
                {restaurants.map((restaurant) => (
                  <SelectItem key={restaurant.id} value={restaurant.id}>
                    {restaurant.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="food-type" className="text-sm font-medium">
              Food Type
            </Label>
            <Select value={foodType} onValueChange={setFoodType}>
              <SelectTrigger id="food-type" className="bg-background">
                <SelectValue placeholder="Select food type" />
              </SelectTrigger>
              <SelectContent>
                {foodTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantity" className="text-sm font-medium flex items-center gap-2">
              <Package className="h-4 w-4" />
              Quantity (servings)
            </Label>
            <div className="flex items-center gap-3">
              <Input
                id="quantity"
                type="number"
                min={1}
                max={1000}
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                className="bg-background"
              />
              <span className="text-sm text-muted-foreground whitespace-nowrap">servings</span>
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-sm font-medium flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Pickup Radius: {pickupRadius[0]} km
            </Label>
            <Slider
              value={pickupRadius}
              onValueChange={setPickupRadius}
              min={1}
              max={50}
              step={1}
              className="py-2"
            />
            <p className="text-xs text-muted-foreground">
              Shelters within this radius will be considered for distribution
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="expiration" className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Pickup Window
            </Label>
            <Select value={expirationHours.toString()} onValueChange={(v) => setExpirationHours(parseInt(v))}>
              <SelectTrigger id="expiration" className="bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2">2 hours</SelectItem>
                <SelectItem value="4">4 hours</SelectItem>
                <SelectItem value="6">6 hours</SelectItem>
                <SelectItem value="8">8 hours</SelectItem>
                <SelectItem value="12">12 hours</SelectItem>
                <SelectItem value="24">24 hours</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            type="submit"
            className="w-full bg-primary hover:bg-primary/90"
            disabled={!restaurantId || !foodType || isLoading}
          >
            {isLoading ? "Posting..." : "Post Food Donation"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
