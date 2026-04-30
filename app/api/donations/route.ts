import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function POST(request: Request) {
  const supabase = await createClient()

  try {
    const body = await request.json()
    const { restaurant_id, food_type, quantity, pickup_radius_km, expiration_hours } = body

    // Calculate expiration time
    const expiration_time = new Date()
    expiration_time.setHours(expiration_time.getHours() + expiration_hours)

    const { data, error } = await supabase
      .from("donations")
      .insert({
        restaurant_id,
        food_type,
        quantity,
        pickup_radius_km,
        expiration_time: expiration_time.toISOString(),
        status: "pending",
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating donation:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error processing donation:", error)
    return NextResponse.json({ error: "Failed to create donation" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const supabase = await createClient()
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")

  if (!id) {
    return NextResponse.json({ error: "Missing donation ID" }, { status: 400 })
  }

  try {
    const { error } = await supabase
      .from("donations")
      .delete()
      .eq("id", id)

    if (error) {
      console.error("Error deleting donation:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting donation:", error)
    return NextResponse.json({ error: "Failed to delete donation" }, { status: 500 })
  }
}
