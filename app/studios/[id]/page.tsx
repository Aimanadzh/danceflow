"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";
import Toast from "@/components/Toast";
import { supabase } from "@/lib/supabaseClient";
import type { StudioRoom, StudioSlot } from "@/types/database";

function fmt(t: string) {
  return t.slice(0, 5);
}

function addHour(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${String((h + 1) % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export default function StudioDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [room, setRoom] = useState<StudioRoom | null>(null);
  const [slots, setSlots] = useState<StudioSlot[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [bookedIds, setBookedIds] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    setRole(localStorage.getItem("role"));
    async function load() {
      const [{ data: roomData }, { data: slotData }] = await Promise.all([
        supabase.from("studio_rooms").select("*").eq("id", id).single(),
        supabase
          .from("studio_slots")
          .select("id, room_id, start_time")
          .eq("room_id", id)
          .order("start_time", { ascending: true }),
      ]);
      setRoom(roomData as StudioRoom);
      setSlots((slotData as StudioSlot[]) ?? []);
      setLoading(false);
    }
    load();
  }, [id]);

  useEffect(() => {
    async function loadBooked() {
      if (slots.length === 0) return;
      const ids = slots.map((s) => s.id);
      const { data } = await supabase
        .from("studio_bookings")
        .select("slot_id")
        .eq("date", date)
        .in("slot_id", ids);
      setBookedIds(new Set(((data ?? []) as { slot_id: string }[]).map((b) => b.slot_id)));
      setSelected([]);
    }
    loadBooked();
  }, [date, slots]);

  function toggle(slotId: string) {
    setSelected((prev) =>
      prev.includes(slotId) ? prev.filter((s) => s !== slotId) : [...prev, slotId]
    );
  }

  async function book() {
    setError("");
    setBooking(true);
    try {
      const raw = localStorage.getItem("session");
      const session = raw ? JSON.parse(raw) : null;
      const res = await fetch("/api/bookings/book", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ slot_ids: selected, date }),
      });
      const data = await res.json();
      if (data.success) {
        const errors: string[] = [];
        for (const r of data.results as { slot_id: string; success: boolean; error?: string }[]) {
          if (!r.success) errors.push(r.error ?? "Failed");
        }
        const succeeded = data.results.filter((r: { success: boolean }) => r.success).length;
        if (succeeded > 0) {
          setToast(`${succeeded} slot${succeeded !== 1 ? "s" : ""} booked!`);
          setTimeout(() => router.push("/dashboard/dancer"), 1500);
        } else {
          setError(errors.join(", "));
        }
      } else {
        setError(data.error ?? "Failed to book.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setBooking(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <Nav />
        <div className="max-w-2xl mx-auto px-4 pt-24 text-sm text-gray-500">Loading…</div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen">
        <Nav />
        <div className="max-w-2xl mx-auto px-4 pt-24 text-sm text-gray-500">Room not found.</div>
      </div>
    );
  }

  const available = slots.filter((s) => !bookedIds.has(s.id));
  const booked = slots.filter((s) => bookedIds.has(s.id));

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="max-w-2xl mx-auto px-4 pt-20 pb-12 space-y-6">
        {room.photo_url && (
          <img
            src={room.photo_url}
            alt={room.name}
            className="w-full h-56 object-cover rounded-2xl"
          />
        )}

        {/* Room info */}
        <div className="glass p-6 animate-fade-up">
          <h1 className="text-2xl font-bold text-white mb-1">{room.name}</h1>
          <p className="text-sm text-gray-400 mb-1">
            {room.city} · {room.address}
          </p>
          <p className="text-purple-400 font-semibold mb-3">{room.price_per_hour} / hr</p>
          <p className="text-sm text-gray-300 leading-relaxed">{room.description}</p>
        </div>

        {/* Booking panel */}
        <div className="glass p-6 animate-fade-up">
          <h2 className="text-lg font-semibold text-white mb-5">Book a slot</h2>

          <div className="mb-5">
            <label className="label-dark">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              className="input-dark w-auto"
            />
          </div>

          {slots.length === 0 ? (
            <p className="text-sm text-gray-500">No slots configured for this room.</p>
          ) : available.length === 0 && booked.length === 0 ? (
            <p className="text-sm text-gray-500">All slots are booked for this date.</p>
          ) : (
            <>
              <p className="text-sm text-gray-400 mb-3">
                {role === "dancer" ? "Select one or more slots:" : "Available slots:"}
              </p>
              <div className="flex flex-wrap gap-2 mb-4">
                {available.map((s) => {
                  const isSelected = selected.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      onClick={() => role === "dancer" && toggle(s.id)}
                      className={`slot-chip ${isSelected ? "selected" : ""} ${role !== "dancer" ? "cursor-default" : ""}`}
                    >
                      {fmt(s.start_time)}–{addHour(fmt(s.start_time))}
                    </button>
                  );
                })}
              </div>

              {role === "dancer" && (
                <>
                  {error && <p className="text-sm text-red-400 mb-3">{error}</p>}
                  <button
                    onClick={book}
                    disabled={selected.length === 0 || booking}
                    className="neon-btn px-5 py-2 text-sm"
                  >
                    {booking
                      ? "Booking…"
                      : `Book ${selected.length} slot${selected.length !== 1 ? "s" : ""}`}
                  </button>
                </>
              )}

              {!role && (
                <p className="text-sm text-gray-500">
                  <Link href="/login" className="text-purple-400 hover:text-purple-300">
                    Log in as a dancer
                  </Link>{" "}
                  to book.
                </p>
              )}
            </>
          )}

          {booked.length > 0 && (
            <div className="mt-5 pt-5 border-t border-white/5">
              <p className="text-xs text-gray-500 mb-2">Already booked on this date:</p>
              <div className="flex flex-wrap gap-2">
                {booked.map((s) => (
                  <span key={s.id} className="slot-chip booked">
                    {fmt(s.start_time)}–{addHour(fmt(s.start_time))}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {toast && <Toast message={toast} onDone={() => setToast("")} />}
    </div>
  );
}
