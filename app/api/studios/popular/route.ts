import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Returns the room_id with the most bookings across all time.
// Uses supabaseAdmin to bypass RLS — safe because we only expose
// the winning room id, not any personal booking data.
export async function GET() {
  const { data: slots } = await supabaseAdmin
    .from("studio_slots")
    .select("id, room_id");

  if (!slots || slots.length === 0) {
    return NextResponse.json({ success: true, popular_room_id: null });
  }

  const slotIds = (slots as { id: string; room_id: string }[]).map((s) => s.id);
  const slotToRoom = Object.fromEntries(
    (slots as { id: string; room_id: string }[]).map((s) => [s.id, s.room_id])
  );

  const { data: bookings } = await supabaseAdmin
    .from("studio_bookings")
    .select("slot_id")
    .in("slot_id", slotIds);

  if (!bookings || bookings.length === 0) {
    return NextResponse.json({ success: true, popular_room_id: null });
  }

  const counts: Record<string, number> = {};
  for (const b of bookings as { slot_id: string }[]) {
    const roomId = slotToRoom[b.slot_id];
    if (roomId) counts[roomId] = (counts[roomId] ?? 0) + 1;
  }

  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const popularRoomId = top && top[1] > 0 ? top[0] : null;

  return NextResponse.json({ success: true, popular_room_id: popularRoomId });
}
