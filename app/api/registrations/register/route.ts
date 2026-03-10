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

  if (profile.role !== "dancer") {
    return NextResponse.json(
      { success: false, error: "Forbidden." },
      { status: 403 }
    );
  }

  let body: {
    competition_id?: string;
    full_name?: string;
    dance_style?: string;
    email?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const { competition_id, full_name, dance_style, email } = body;
  if (!competition_id || !full_name || !dance_style || !email) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  // Fetch the target competition
  const { data: target, error: targetError } = await supabaseAdmin
    .from("competitions")
    .select("date, start_time, end_time")
    .eq("id", competition_id)
    .single();

  if (targetError || !target) {
    return NextResponse.json(
      { success: false, error: "Competition not found." },
      { status: 404 }
    );
  }

  // Fetch dancer's existing registrations with competition details for conflict check
  const { data: existing } = await supabaseAdmin
    .from("competition_registrations")
    .select("competitions(date, start_time, end_time)")
    .eq("dancer_id", profile.id);

  // Conflict rule: A.start_time < B.end_time AND A.end_time > B.start_time
  // Touching times (e.g. 10:00–12:00 and 12:00–14:00) are NOT a conflict
  const hasConflict = (existing ?? []).some((reg) => {
    const comp = reg.competitions as unknown as {
      date: string;
      start_time: string;
      end_time: string;
    } | null;
    if (!comp || comp.date !== target.date) return false;
    return target.start_time < comp.end_time && target.end_time > comp.start_time;
  });

  if (hasConflict) {
    return NextResponse.json(
      {
        success: false,
        error: "You are already registered for another competition at this time.",
      },
      { status: 400 }
    );
  }

  const { error: insertError } = await supabaseAdmin
    .from("competition_registrations")
    .insert({
      competition_id,
      dancer_id: profile.id,
      full_name,
      dance_style,
      email,
    });

  if (insertError) {
    return NextResponse.json(
      { success: false, error: "Failed to register for competition." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
