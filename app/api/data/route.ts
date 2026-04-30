import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET() {
  const supabase = await createClient()

  const [restaurantsResult, sheltersResult, donationsResult, plansResult] = await Promise.all([
    supabase.from("restaurants").select("*").order("name"),
    supabase.from("shelters").select("*").order("name"),
    supabase.from("donations").select("*").order("created_at", { ascending: false }),
    supabase.from("distribution_plans").select("*").order("created_at", { ascending: false }),
  ])

  if (restaurantsResult.error || sheltersResult.error || donationsResult.error || plansResult.error) {
    return NextResponse.json(
      { error: "Failed to fetch data" },
      { status: 500 }
    )
  }

  return NextResponse.json({
    restaurants: restaurantsResult.data,
    shelters: sheltersResult.data,
    donations: donationsResult.data,
    distributionPlans: plansResult.data,
  })
}
