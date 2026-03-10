"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Nav from "@/components/Nav";
import { supabase } from "@/lib/supabaseClient";
import type { Competition } from "@/types/database";

function fmt(t: string) {
  return t.slice(0, 5);
}

function useCountdown(target: Date | null): string {
  const [display, setDisplay] = useState("");

  useEffect(() => {
    if (!target) return;
    const tick = () => {
      const diff = target.getTime() - Date.now();
      if (diff <= 0) {
        setDisplay("Started!");
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setDisplay(
        `${d}d ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  return display;
}

export default function CompetitionsPage() {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [city, setCity] = useState("");
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setRole(localStorage.getItem("role"));
    load();
  }, []);

  async function load() {
    const today = new Date().toISOString().split("T")[0];
    const now = new Date().toTimeString().slice(0, 8);

    const { data } = await supabase
      .from("competitions")
      .select("*")
      .gte("date", today)
      .order("date", { ascending: true });

    const upcoming = ((data ?? []) as Competition[]).filter(
      (c) => c.date > today || (c.date === today && c.start_time > now)
    );
    setCompetitions(upcoming);
    setLoading(false);
  }

  const nearest = competitions[0] ?? null;
  const countdownTarget = nearest
    ? (() => {
        const [year, month, day] = nearest.date.split("-").map(Number);
        const [hour, minute] = nearest.start_time.split(":").map(Number);
        return new Date(year, month - 1, day, hour, minute);
      })()
    : null;
  const countdown = useCountdown(countdownTarget);

  const filtered = city
    ? competitions.filter((c) => c.city.toLowerCase() === city.toLowerCase())
    : competitions;

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="max-w-5xl mx-auto px-4 pt-20 pb-12">

        {/* Countdown banner */}
        {nearest && countdown && (
          <div className="countdown-banner px-6 py-5 mb-8 animate-fade-in">
            <p className="text-xs font-semibold uppercase tracking-widest text-purple-300 mb-1">
              Next competition
            </p>
            <p className="text-lg font-semibold text-white mb-0.5">{nearest.name}</p>
            <p className="text-sm text-gray-400 mb-3">
              {nearest.city} · {nearest.date} · {fmt(nearest.start_time)}
              {nearest.dance_style && ` · ${nearest.dance_style}`}
            </p>
            <p className="text-3xl font-bold neon-text tabular-nums">{countdown}</p>
          </div>
        )}

        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-white">Upcoming Competitions</h1>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Filter by city…"
            className="input-dark w-44"
          />
        </div>

        {loading ? (
          <p className="text-gray-500 text-sm">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="text-gray-500 text-sm">No competitions found.</p>
        ) : (
          <div className="space-y-3">
            {filtered.map((c) => (
              <div
                key={c.id}
                className="glass glass-hover px-6 py-5 flex items-center justify-between animate-fade-in"
              >
                <div>
                  <p className="font-semibold text-white">{c.name}</p>
                  <p className="text-sm text-gray-400 mt-0.5">
                    {c.city} · {c.date} · {fmt(c.start_time)}–{fmt(c.end_time)}
                    {c.dance_style && (
                      <span className="ml-2 text-purple-400">{c.dance_style}</span>
                    )}
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">{c.address}</p>
                </div>
                <Link
                  href={`/competitions/${c.id}`}
                  className="ml-4 shrink-0 neon-btn px-4 py-2 text-sm"
                >
                  {role === "dancer" ? "Register" : "View"}
                </Link>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
