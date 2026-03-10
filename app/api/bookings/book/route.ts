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

  let body: { slot_ids?: string[]; date?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const { slot_ids, date } = body;
  if (!slot_ids || !Array.isArray(slot_ids) || slot_ids.length === 0 || !date) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  // Book each slot individually — partial success is allowed (Feature 5)
  const results: { slot_id: string; success: boolean; error?: string }[] = [];

  for (const slot_id of slot_ids) {
    const { error } = await supabaseAdmin
      .from("studio_bookings")
      .insert({ slot_id, dancer_id: profile.id, date });

    if (error) {
      // Postgres unique violation code is 23505
      const message =
        error.code === "23505"
          ? "This slot has already been booked."
          : "Failed to book slot.";
      results.push({ slot_id, success: false, error: message });
    } else {
      results.push({ slot_id, success: true });
    }
  }

  return NextResponse.json({ success: true, results });
}
