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

  if (profile.role !== "organizer") {
    return NextResponse.json(
      { success: false, error: "Forbidden." },
      { status: 403 }
    );
  }

  let body: {
    name?: string;
    date?: string;
    start_time?: string;
    end_time?: string;
    city?: string;
    address?: string;
    description?: string;
    dance_style?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const { name, date, start_time, end_time, city, address, description, dance_style } = body;
  if (!name || !date || !start_time || !end_time || !city || !address || !description) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  const { error } = await supabaseAdmin.from("competitions").insert({
    organizer_id: profile.id,
    name,
    date,
    start_time,
    end_time,
    city,
    address,
    description,
    dance_style: dance_style ?? null,
  });

  if (error) {
    return NextResponse.json(
      { success: false, error: "Failed to create competition." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
