"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Nav from "@/components/Nav";
import { supabase } from "@/lib/supabaseClient";
import type { StudioRoom } from "@/types/database";

export default function StudiosPage() {
  const [rooms, setRooms] = useState<StudioRoom[]>([]);
  const [popularRoomId, setPopularRoomId] = useState<string | null>(null);
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("studio_rooms")
        .select("*")
        .order("created_at", { ascending: false });

      const allRooms = (data as StudioRoom[]) ?? [];
      setRooms(allRooms);
      setLoading(false);

      if (allRooms.length === 0) return;

      // Fetch popular room via API route (uses supabaseAdmin to bypass RLS)
      const popRes = await fetch("/api/studios/popular");
      const popData = await popRes.json();
      if (popData.success && popData.popular_room_id) {
        setPopularRoomId(popData.popular_room_id);
      }
    }
    load();
  }, []);

  const filtered = city
    ? rooms.filter((r) => r.city.toLowerCase() === city.toLowerCase())
    : rooms;

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="max-w-5xl mx-auto px-4 pt-20 pb-12">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-white">Studios</h1>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Filter by city…"
            className="input-dark w-44"
          />
        </div>

        {loading ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-gray-500">No studios found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((room) => (
              <Link
                key={room.id}
                href={`/studios/${room.id}`}
                className="glass glass-hover overflow-hidden flex flex-col animate-fade-in"
              >
                {room.photo_url && (
                  <img
                    src={room.photo_url}
                    alt={room.name}
                    className="w-full h-40 object-cover"
                  />
                )}
                <div className="p-4 flex-1">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="font-semibold text-white leading-snug">{room.name}</p>
                    {room.id === popularRoomId && (
                      <span className="popular-badge shrink-0">⭐ Popular</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-400">{room.city}</p>
                  <p className="text-sm font-semibold text-purple-400 mt-2">
                    {room.price_per_hour} / hr
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
