"use client"

import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Clock, MapPin, Utensils, Users, Trash2 } from "lucide-react"
import type { Donation, Restaurant } from "@/lib/types"
import { cn } from "@/lib/utils"

interface DonationStatusCardProps {
  donation: Donation
  restaurant?: Restaurant
  isSelected?: boolean
  onClick?: () => void
  onDelete?: () => void
}

function getTimeRemaining(expirationTime: string): { text: string; urgency: "critical" | "warning" | "ok" } {
  const now = new Date()
  const expiration = new Date(expirationTime)
  const diffMs = expiration.getTime() - now.getTime()
  const diffHours = diffMs / (1000 * 60 * 60)

  if (diffHours <= 0) {
    return { text: "Expired", urgency: "critical" }
  } else if (diffHours < 2) {
    return { text: `${Math.round(diffHours * 60)} min left`, urgency: "critical" }
  } else if (diffHours < 6) {
    return { text: `${Math.round(diffHours)} hours left`, urgency: "warning" }
  } else {
    return { text: `${Math.round(diffHours)} hours left`, urgency: "ok" }
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case "pending":
      return "bg-amber-100 text-amber-700 border-amber-200"
    case "assigned":
      return "bg-blue-100 text-blue-700 border-blue-200"
    case "completed":
      return "bg-emerald-100 text-emerald-700 border-emerald-200"
    case "expired":
      return "bg-red-100 text-red-700 border-red-200"
    default:
      return "bg-muted text-muted-foreground"
  }
}

export function DonationStatusCard({
  donation,
  restaurant,
  isSelected,
  onClick,
  onDelete,
}: DonationStatusCardProps) {
  const timeRemaining = getTimeRemaining(donation.expiration_time)

  return (
    <Card
      className={cn(
        "cursor-pointer transition-all hover:shadow-md",
        isSelected && "ring-2 ring-primary shadow-md"
      )}
      onClick={onClick}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-100">
              <Utensils className="h-4 w-4 text-amber-600" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">{donation.food_type}</h3>
              {restaurant && (
                <p className="text-xs text-muted-foreground">{restaurant.name}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={cn("text-xs", getStatusColor(donation.status))}>
              {donation.status}
            </Badge>
            {onDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-muted-foreground hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete()
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{donation.quantity}</span>
            <span className="text-muted-foreground">servings</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{donation.pickup_radius_km}</span>
            <span className="text-muted-foreground">km radius</span>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className={cn(
                "h-4 w-4",
                timeRemaining.urgency === "critical" && "text-red-500",
                timeRemaining.urgency === "warning" && "text-amber-500",
                timeRemaining.urgency === "ok" && "text-muted-foreground"
              )} />
              <span className={cn(
                "text-sm font-medium",
                timeRemaining.urgency === "critical" && "text-red-600",
                timeRemaining.urgency === "warning" && "text-amber-600"
              )}>
                {timeRemaining.text}
              </span>
            </div>
            <span className="text-xs text-muted-foreground">
              Posted {new Date(donation.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
