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

  // Parse: multipart if a new photo is included, JSON otherwise
  let room_id: string | null = null;
  const updates: Record<string, unknown> = {};
  let newPhoto: File | null = null;

  const contentType = req.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid form data." },
        { status: 400 }
      );
    }

    room_id = formData.get("room_id") as string | null;
    const name = formData.get("name") as string | null;
    const description = formData.get("description") as string | null;
    const price = formData.get("price_per_hour") as string | null;
    const city = formData.get("city") as string | null;
    const address = formData.get("address") as string | null;
    newPhoto = formData.get("photo") as File | null;

    if (name) updates.name = name;
    if (description) updates.description = description;
    if (price) updates.price_per_hour = parseFloat(price);
    if (city) updates.city = city;
    if (address) updates.address = address;
  } else {
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid request body." },
        { status: 400 }
      );
    }

    room_id = (body.room_id as string) ?? null;
    if (body.name) updates.name = body.name;
    if (body.description) updates.description = body.description;
    if (body.price_per_hour)
      updates.price_per_hour = parseFloat(body.price_per_hour as string);
    if (body.city) updates.city = body.city;
    if (body.address) updates.address = body.address;
  }

  if (!room_id) {
    return NextResponse.json(
      { success: false, error: "Missing required fields." },
      { status: 400 }
    );
  }

  if (Object.keys(updates).length === 0 && !newPhoto) {
    return NextResponse.json(
      { success: false, error: "No fields to update." },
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

  // Handle photo replacement
  if (newPhoto) {
    const ext = newPhoto.name.split(".").pop() ?? "jpg";
    const storagePath = `rooms/${crypto.randomUUID()}.${ext}`;
    const bytes = await newPhoto.arrayBuffer();

    const { error: uploadError } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(storagePath, bytes, { contentType: newPhoto.type, upsert: false });

    if (uploadError) {
      return NextResponse.json(
        { success: false, error: "Photo upload failed." },
        { status: 500 }
      );
    }

    // Delete the old photo after the new one is safely uploaded
    const oldPath = storagePathFromUrl(room.photo_url);
    if (oldPath) {
      await supabaseAdmin.storage.from(BUCKET).remove([oldPath]);
    }

    const { data: urlData } = supabaseAdmin.storage
      .from(BUCKET)
      .getPublicUrl(storagePath);

    updates.photo_url = urlData.publicUrl;
  }

  const { error: updateError } = await supabaseAdmin
    .from("studio_rooms")
    .update(updates)
    .eq("id", room_id);

  if (updateError) {
    return NextResponse.json(
      { success: false, error: "Failed to update room." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
