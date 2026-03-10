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

  let body: { room_id?: string; start_time?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const { room_id, start_time } = body;
  if (!room_id || !start_time) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  // Verify ownership
  const { data: room, error: roomError } = await supabaseAdmin
    .from("studio_rooms")
    .select("owner_id")
    .eq("id", room_id)
    .single();

  if (roomError || !room) {
    return NextResponse.json(
      { success: false, error: "Room not found." },
      { status: 404 }
    );
  }

  if (room.owner_id !== profile.id) {
    return NextResponse.json(
      { success: false, error: "Forbidden." },
      { status: 403 }
    );
  }

  const { error: insertError } = await supabaseAdmin
    .from("studio_slots")
    .insert({ room_id, start_time });

  if (insertError) {
    return NextResponse.json(
      { success: false, error: "Failed to create slot." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
