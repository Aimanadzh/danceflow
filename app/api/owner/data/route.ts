import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getProfile } from "@/lib/queries";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

type SlotBooking = { slot_id: string; date: string; dancer_name: string };

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const profile = await getProfile(user.id);
  if (!profile || profile.role !== "studio_owner") {
    return NextResponse.json({ success: false, error: "Forbidden." }, { status: 403 });
  }

  const { data: rooms } = await supabaseAdmin
    .from("studio_rooms")
    .select("*")
    .eq("owner_id", profile.id)
    .order("created_at", { ascending: false });

  const roomIds = (rooms ?? []).map((r) => r.id);

  const slots: Record<string, { id: string; room_id: string; start_time: string }[]> = {};
  const bookings: Record<string, SlotBooking[]> = {};

  if (roomIds.length > 0) {
    const { data: slotData } = await supabaseAdmin
      .from("studio_slots")
      .select("id, room_id, start_time")
      .in("room_id", roomIds)
      .order("start_time", { ascending: true });

    for (const slot of slotData ?? []) {
      if (!slots[slot.room_id]) slots[slot.room_id] = [];
      slots[slot.room_id].push({ id: slot.id, room_id: slot.room_id, start_time: slot.start_time });
    }

    const slotIds = (slotData ?? []).map((s) => s.id);

    if (slotIds.length > 0) {
      const { data: bookingData } = await supabaseAdmin
        .from("studio_bookings")
        .select("slot_id, date, dancer_id")
        .in("slot_id", slotIds)
        .order("date", { ascending: true });

      if (bookingData && bookingData.length > 0) {
        const dancerIds = Array.from(new Set(bookingData.map((b) => b.dancer_id)));
        const { data: profileData } = await supabaseAdmin
          .from("profiles")
          .select("id, name")
          .in("id", dancerIds);

        const nameMap = Object.fromEntries(
          ((profileData ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name])
        );

        const slotToRoom = Object.fromEntries(
          (slotData ?? []).map((s) => [s.id, s.room_id])
        );

        for (const b of bookingData) {
          const roomId = slotToRoom[b.slot_id];
          if (!bookings[roomId]) bookings[roomId] = [];
          bookings[roomId].push({
            slot_id: b.slot_id,
            date: b.date,
            dancer_name: nameMap[b.dancer_id] ?? "Unknown",
          });
        }
      }
    }
  }

  return NextResponse.json({
    success: true,
    rooms: rooms ?? [],
    slots,
    bookings,
  });
}
