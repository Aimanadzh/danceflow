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
  if (!profile || profile.role !== "organizer") {
    return NextResponse.json({ success: false, error: "Forbidden." }, { status: 403 });
  }

  const { data: competitions } = await supabaseAdmin
    .from("competitions")
    .select("*")
    .eq("organizer_id", profile.id)
    .order("date", { ascending: true });

  const compIds = (competitions ?? []).map((c) => c.id);

  const registrations: Record<string, { id: string; full_name: string; email: string; dance_style: string; created_at: string }[]> = {};

  if (compIds.length > 0) {
    const { data: regData } = await supabaseAdmin
      .from("competition_registrations")
      .select("id, competition_id, full_name, email, dance_style, created_at")
      .in("competition_id", compIds)
      .order("created_at", { ascending: true });

    for (const reg of regData ?? []) {
      if (!registrations[reg.competition_id]) registrations[reg.competition_id] = [];
      registrations[reg.competition_id].push({
        id: reg.id,
        full_name: reg.full_name,
        email: reg.email,
        dance_style: reg.dance_style,
        created_at: reg.created_at,
      });
    }
  }

  return NextResponse.json({
    success: true,
    competitions: competitions ?? [],
    registrations,
  });
}
