import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getProfile } from "@/lib/queries";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const BUCKET = "studio-photos";

/** Extracts the storage object path from a Supabase public URL. */
function storagePathFromUrl(url: string): string {
  const marker = `/object/public/${BUCKET}/`;
  const idx = url.indexOf(marker);
  return idx !== -1 ? url.slice(idx + marker.length) : "";
}

export async function POST(req: NextRequest) {
  // Auth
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

  let body: { room_id?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const { room_id } = body;
  if (!room_id) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  // Verify ownership
  const { data: room, error: roomError } = await supabaseAdmin
    .from("studio_rooms")
    .select("owner_id, photo_url")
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

  // Check for existing bookings on any slot in this room (Feature 7)
  const { data: slots } = await supabaseAdmin
    .from("studio_slots")
    .select("id")
    .eq("room_id", room_id);

  const slotIds = (slots ?? []).map((s) => s.id);

  if (slotIds.length > 0) {
    const { count } = await supabaseAdmin
      .from("studio_bookings")
      .select("id", { count: "exact", head: true })
      .in("slot_id", slotIds);

    if ((count ?? 0) > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "This room cannot be deleted because bookings exist.",
        },
        { status: 400 }
      );
    }
  }

  // Delete the photo from storage before removing the room row
  const storagePath = storagePathFromUrl(room.photo_url);
  if (storagePath) {
    await supabaseAdmin.storage.from(BUCKET).remove([storagePath]);
  }

  const { error: deleteError } = await supabaseAdmin
    .from("studio_rooms")
    .delete()
    .eq("id", room_id);

  if (deleteError) {
    return NextResponse.json(
      { success: false, error: "Failed to delete room." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
