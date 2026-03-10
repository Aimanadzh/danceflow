import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getProfile } from "@/lib/queries";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const profile = await getProfile(user.id);
  if (!profile || profile.role !== "dancer") {
    return NextResponse.json({ success: false, error: "Forbidden." }, { status: 403 });
  }

  const today = new Date().toISOString().split("T")[0];

  const [bookingsRes, registrationsRes, competitionsRes] = await Promise.all([
    supabaseAdmin
      .from("studio_bookings")
      .select("id, date, studio_slots(id, start_time, studio_rooms(id, name))")
      .eq("dancer_id", profile.id)
      .gte("date", today)
      .order("date", { ascending: true }),
    supabaseAdmin
      .from("competition_registrations")
      .select("id, competitions(id, name, city, date, start_time, end_time)")
      .eq("dancer_id", profile.id),
    supabaseAdmin
      .from("competitions")
      .select("id, name, city, date, start_time, end_time")
      .gte("date", today)
      .order("date", { ascending: true }),
  ]);

  return NextResponse.json({
    success: true,
    bookings: bookingsRes.data ?? [],
    registrations: registrationsRes.data ?? [],
    competitions: competitionsRes.data ?? [],
  });
}
