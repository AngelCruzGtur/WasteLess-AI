"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import type { Shelter } from "@/lib/types"
import { Home, Users, Package, AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"

interface ShelterStatusCardProps {
  shelter: Shelter
  isSelected?: boolean
  onClick?: () => void
}

export function ShelterStatusCard({ shelter, isSelected, onClick }: ShelterStatusCardProps) {
  const supplyDays = Number(shelter.food_supply_days)
  const occupancyPercent = (shelter.current_occupancy / shelter.capacity) * 100

  const getUrgencyStatus = () => {
    if (supplyDays < 1) return { label: "Critical", color: "bg-red-500", textColor: "text-red-700", bgColor: "bg-red-50" }
    if (supplyDays < 2) return { label: "Low", color: "bg-amber-500", textColor: "text-amber-700", bgColor: "bg-amber-50" }
    return { label: "Stable", color: "bg-emerald-500", textColor: "text-emerald-700", bgColor: "bg-emerald-50" }
  }

  const status = getUrgencyStatus()

  return (
    <Card
      className={cn(
        "cursor-pointer transition-all hover:shadow-md border-2",
        isSelected ? "border-primary shadow-md" : "border-transparent hover:border-primary/30"
      )}
      onClick={onClick}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className={cn("p-1.5 rounded-lg", status.bgColor)}>
              <Home className={cn("h-4 w-4", status.textColor)} />
            </div>
            <CardTitle className="text-sm font-semibold line-clamp-1">{shelter.name}</CardTitle>
          </div>
          <Badge variant="outline" className={cn("text-xs", status.textColor, status.bgColor, "border-0")}>
            {status.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Food Supply */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground flex items-center gap-1">
              <Package className="h-3 w-3" />
              Food Supply
            </span>
            <span className="font-medium">{supplyDays.toFixed(1)} days</span>
          </div>
          <Progress
            value={Math.min(supplyDays * 20, 100)}
            className={cn(
              "h-1.5",
              supplyDays < 1 ? "[&>div]:bg-red-500" : supplyDays < 2 ? "[&>div]:bg-amber-500" : "[&>div]:bg-emerald-500"
            )}
          />
        </div>

        {/* Occupancy */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground flex items-center gap-1">
              <Users className="h-3 w-3" />
              Occupancy
            </span>
            <span className="font-medium">
              {shelter.current_occupancy}/{shelter.capacity}
            </span>
          </div>
          <Progress value={occupancyPercent} className="h-1.5 [&>div]:bg-primary" />
        </div>

        {/* Daily Meals */}
        <div className="flex items-center justify-between text-xs pt-1 border-t">
          <span className="text-muted-foreground">Daily meals needed</span>
          <span className="font-semibold text-foreground">{shelter.avg_meals_per_day}</span>
        </div>

        {/* Warning for critical */}
        {supplyDays < 1 && (
          <div className="flex items-center gap-1.5 p-2 rounded-md bg-red-50 text-red-700 text-xs">
            <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
            <span>Urgent: Less than 1 day of food supply</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
