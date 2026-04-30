import { createClient } from "@/lib/supabase/server"
import { calculateDistance, getRoadDistances, formatDuration } from "@/lib/geo-utils"

export const maxDuration = 60

// Helper to get shelters data
async function getShelters() {
  const supabase = await createClient()
  const { data: shelters, error } = await supabase
    .from("shelters")
    .select("*")
    .order("food_supply_days", { ascending: true })

  if (error) return { error: error.message }

  return {
    shelters: shelters.map((s) => ({
      id: s.id,
      name: s.name,
      address: s.address,
      latitude: s.latitude,
      longitude: s.longitude,
      capacity: s.capacity,
      current_occupancy: s.current_occupancy,
      food_supply_days: Number(s.food_supply_days),
      avg_meals_per_day: s.avg_meals_per_day,
      urgency: Number(s.food_supply_days) < 1 ? "CRITICAL" : Number(s.food_supply_days) < 2 ? "LOW" : "STABLE",
    })),
    summary: {
      total: shelters.length,
      critical: shelters.filter((s) => Number(s.food_supply_days) < 1).length,
      low: shelters.filter((s) => Number(s.food_supply_days) >= 1 && Number(s.food_supply_days) < 2).length,
      stable: shelters.filter((s) => Number(s.food_supply_days) >= 2).length,
    },
  }
}

// Helper to get active donations
async function getActiveDonations() {
  const supabase = await createClient()
  const { data: donations, error } = await supabase
    .from("donations")
    .select(`*, restaurant:restaurants(name, address, latitude, longitude)`)
    .eq("status", "pending")
    .order("expiration_time", { ascending: true })

  if (error) return { error: error.message }

  return {
    donations: donations.map((d) => ({
      id: d.id,
      food_type: d.food_type,
      quantity: d.quantity,
      pickup_radius_km: Number(d.pickup_radius_km),
      expiration_time: d.expiration_time,
      hours_until_expiry: Math.max(0, Math.round((new Date(d.expiration_time).getTime() - Date.now()) / (1000 * 60 * 60))),
      restaurant_name: d.restaurant?.name,
      restaurant_latitude: d.restaurant?.latitude,
      restaurant_longitude: d.restaurant?.longitude,
    })),
    total_pending: donations.length,
    total_servings: donations.reduce((sum, d) => sum + d.quantity, 0),
  }
}

// Helper to calculate distribution
async function calculateDistribution(
  donationId: string,
  donationQuantity: number,
  donationLat: number,
  donationLng: number,
  pickupRadiusKm: number,
  shelters: Array<{
    id: string
    name: string
    latitude: number
    longitude: number
    food_supply_days: number
    avg_meals_per_day: number
    current_occupancy: number
  }>
) {
  const potentialShelters = shelters.filter((shelter) => {
    const dist = calculateDistance(donationLat, donationLng, shelter.latitude, shelter.longitude)
    return dist <= pickupRadiusKm * 1.5
  })

  if (potentialShelters.length === 0) {
    return { error: "No shelters within the pickup radius", allocations: [], donationId }
  }

  const roadDistances = await getRoadDistances(
    donationLat,
    donationLng,
    potentialShelters.map((s) => ({ id: s.id, latitude: s.latitude, longitude: s.longitude }))
  )

  const sheltersInRange = potentialShelters
    .map((shelter) => {
      const roadInfo = roadDistances.get(shelter.id)
      return {
        ...shelter,
        road_distance_km: roadInfo?.distance || 0,
        travel_time_min: roadInfo?.duration || 0,
      }
    })
    .filter((s) => s.road_distance_km <= pickupRadiusKm)
    .sort((a, b) => {
      const urgencyA = 1 / (a.food_supply_days + 0.1)
      const urgencyB = 1 / (b.food_supply_days + 0.1)
      const distA = 1 - a.road_distance_km / pickupRadiusKm
      const distB = 1 - b.road_distance_km / pickupRadiusKm
      return urgencyB + distB * 0.3 - (urgencyA + distA * 0.3)
    })

  if (sheltersInRange.length === 0) {
    return { error: "No shelters reachable by road within radius", allocations: [], donationId }
  }

  let remaining = donationQuantity
  const allocations = []

  for (const shelter of sheltersInRange) {
    if (remaining <= 0) break
    const daysNeeded = Math.max(0, 2 - shelter.food_supply_days)
    const mealsNeeded = Math.ceil(daysNeeded * shelter.avg_meals_per_day)
    const allocation = Math.min(mealsNeeded, remaining, Math.ceil(donationQuantity * 0.5))

    if (allocation > 0) {
      allocations.push({
        shelter_id: shelter.id,
        shelter_name: shelter.name,
        allocated_quantity: allocation,
        road_distance_km: Math.round(shelter.road_distance_km * 10) / 10,
        travel_time: formatDuration(shelter.travel_time_min),
        current_supply_days: shelter.food_supply_days,
        urgency: shelter.food_supply_days < 1 ? "CRITICAL" : shelter.food_supply_days < 2 ? "LOW" : "STABLE",
      })
      remaining -= allocation
    }
  }

  return {
    donationId,
    allocations,
    total_allocated: donationQuantity - remaining,
    remaining,
    shelters_served: allocations.length,
    shelters_in_range: sheltersInRange.length,
  }
}

export async function POST(req: Request) {
  try {
    const { messages } = await req.json()

    // Get the user's latest message
    const userMessages = messages.filter((m: { role: string }) => m.role === "user")
    const lastUserMessage = userMessages[userMessages.length - 1]
    
    let userText = ""
    if (lastUserMessage?.parts) {
      userText = lastUserMessage.parts
        .filter((p: { type: string }) => p.type === "text")
        .map((p: { text: string }) => p.text)
        .join("")
    } else if (lastUserMessage?.content) {
      userText = lastUserMessage.content
    }

    // Gather context data
    const [sheltersData, donationsData] = await Promise.all([
      getShelters(),
      getActiveDonations(),
    ])

    // Build context for AI
    let contextInfo = `
CURRENT SHELTER STATUS:
${JSON.stringify(sheltersData, null, 2)}

ACTIVE DONATIONS:
${JSON.stringify(donationsData, null, 2)}
`

    // If there are donations and the user is asking about distribution, calculate plans
    if (donationsData.donations && donationsData.donations.length > 0 && sheltersData.shelters) {
      const distributionPlans = []
      for (const donation of donationsData.donations.slice(0, 3)) { // Limit to first 3
        if (donation.restaurant_latitude && donation.restaurant_longitude) {
          const plan = await calculateDistribution(
            donation.id,
            donation.quantity,
            donation.restaurant_latitude,
            donation.restaurant_longitude,
            donation.pickup_radius_km,
            sheltersData.shelters
          )
          distributionPlans.push({
            donation: `${donation.food_type} (${donation.quantity} servings)`,
            ...plan,
          })
        }
      }
      contextInfo += `\nDISTRIBUTION RECOMMENDATIONS:\n${JSON.stringify(distributionPlans, null, 2)}`
    }

    const systemPrompt = `You are the AI Distribution Assistant for WasteLess AI, a food redistribution platform.

Your role is to help optimize food distribution from restaurants to shelters in need.

${contextInfo}

RESPONSE FORMAT:
Structure your responses clearly with these sections when relevant:

**Summary**: A brief 1-2 sentence overview

**Urgent Alerts** (if any critical shelters or expiring donations):
- List critical items with their status

**Recommendations**:
For each recommendation, use this format:
- **[Shelter Name]** - [X servings] 
  - Urgency: [CRITICAL/LOW/STABLE]
  - Distance: [X km] ([X min drive])
  - Why: [Brief reasoning based on supply days and need]

**Analysis**:
Explain your reasoning using the actual data - mention specific numbers like food supply days, occupancy rates, and distances.

COMMUNICATION STYLE:
- Be warm and encouraging - this work helps feed people!
- Always explain WHY using specific data points
- Highlight urgent situations (CRITICAL shelters) with clear warnings
- Use numbers and data to support recommendations
- Keep responses organized and scannable

KEY PRIORITIES:
- CRITICAL shelters (<1 day supply) get highest priority
- Consider travel time for delivery efficiency
- Balance distribution across multiple shelters when possible
- Flag expiring donations that need urgent action

Respond helpfully to the user's question using the context data provided.`

    // Call NVIDIA API directly
    const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.NVIDIA_API_KEY}`,
      },
      body: JSON.stringify({
        model: "mistralai/mistral-nemotron",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userText || "Give me an overview of the current shelter network and any active donations." },
        ],
        temperature: 0.6,
        top_p: 0.7,
        max_tokens: 2048,
        stream: true,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error("[v0] NVIDIA API error:", response.status, errorText)
      throw new Error(`NVIDIA API error: ${response.status}`)
    }

    // Stream the response back
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader()
        if (!reader) {
          controller.close()
          return
        }

        const decoder = new TextDecoder()
        let buffer = ""

        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split("\n")
            buffer = lines.pop() || ""

            for (const line of lines) {
              const trimmed = line.trim()
              if (trimmed.startsWith("data:")) {
                const data = trimmed.slice(5).trim()
                if (data === "[DONE]") continue
                
                try {
                  const parsed = JSON.parse(data)
                  const content = parsed.choices?.[0]?.delta?.content
                  if (content) {
                    // Format as UI message stream chunk
                    const chunk = {
                      type: "text-delta",
                      textDelta: content,
                    }
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`))
                  }
                } catch {
                  // Skip invalid JSON
                }
              }
            }
          }

          // Send finish event
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "finish", finishReason: "stop" })}\n\n`))
          controller.enqueue(encoder.encode("data: [DONE]\n\n"))
        } catch (error) {
          console.error("[v0] Stream error:", error)
        } finally {
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    })
  } catch (error) {
    console.error("[v0] API error:", error)
    return new Response(
      JSON.stringify({ error: "Failed to process request" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }
}
