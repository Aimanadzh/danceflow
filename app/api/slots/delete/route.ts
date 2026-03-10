import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getProfile } from "@/lib/queries";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  const profile = await getProfile(user.id);
  if (!profile) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  if (profile.role !== "studio_owner") {
    return NextResponse.json(
      { success: false, error: "Forbidden." },
      { status: 403 }
    );
  }

  let body: { slot_id?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const { slot_id } = body;
  if (!slot_id) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  // Verify ownership via room
  const { data: slot, error: slotError } = await supabaseAdmin
    .from("studio_slots")
    .select("room_id, studio_rooms(owner_id)")
    .eq("id", slot_id)
    .single();

  if (slotError || !slot) {
    return NextResponse.json(
      { success: false, error: "Slot not found." },
      { status: 404 }
    );
  }

  const room = slot.studio_rooms as unknown as { owner_id: string } | null;
  if (!room || room.owner_id !== profile.id) {
    return NextResponse.json(
      { success: false, error: "Forbidden." },
      { status: 403 }
    );
  }

  // Delete the slot — existing bookings are intentionally left in place (Feature 4)
  const { error: deleteError } = await supabaseAdmin
    .from("studio_slots")
    .delete()
    .eq("id", slot_id);

  if (deleteError) {
    return NextResponse.json(
      { success: false, error: "Failed to delete slot." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
