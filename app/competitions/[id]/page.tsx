"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";
import Toast from "@/components/Toast";
import { supabase } from "@/lib/supabaseClient";
import type { Competition } from "@/types/database";

function fmt(t: string) {
  return t.slice(0, 5);
}

export default function CompetitionDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [competition, setCompetition] = useState<Competition | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const [form, setForm] = useState({ full_name: "", dance_style: "", email: "" });
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const roleStored = localStorage.getItem("role");
    setRole(roleStored);

    async function load() {
      const { data: comp } = await supabase
        .from("competitions")
        .select("*")
        .eq("id", id)
        .single();

      if (!comp) {
        setLoading(false);
        return;
      }
      setCompetition(comp as Competition);

      if (roleStored === "dancer") {
        const raw = localStorage.getItem("session");
        const profileId = localStorage.getItem("profile_id");
        if (raw && profileId) {
          const session = JSON.parse(raw);
          const danceStyle = localStorage.getItem("dance_style") ?? "";
          const email = session.user.email ?? "";
          setForm({ full_name: "", dance_style: danceStyle, email });

          await supabase.auth.setSession({
            access_token: session.access_token,
            refresh_token: session.refresh_token,
          });
          const { data: existing } = await supabase
            .from("competition_registrations")
            .select("id")
            .eq("competition_id", id)
            .eq("dancer_id", profileId)
            .maybeSingle();
          setAlreadyRegistered(!!existing);
        }
      }
      setLoading(false);
    }
    load();
  }, [id]);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const raw = localStorage.getItem("session");
      const session = raw ? JSON.parse(raw) : null;
      const res = await fetch("/api/registrations/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ competition_id: id, ...form }),
      });
      const data = await res.json();
      if (data.success) {
        setAlreadyRegistered(true);
        setToast("Registered successfully!");
      } else {
        setError(data.error ?? "Registration failed.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <Nav />
        <div className="max-w-2xl mx-auto px-4 pt-24 text-gray-500 text-sm">Loading…</div>
      </div>
    );
  }

  if (!competition) {
    return (
      <div className="min-h-screen">
        <Nav />
        <div className="max-w-2xl mx-auto px-4 pt-24 text-gray-500 text-sm">
          Competition not found.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="max-w-2xl mx-auto px-4 pt-20 pb-12 space-y-6">
        {/* Details */}
        <div className="glass p-8 animate-fade-up">
          <h1 className="text-2xl font-bold text-white mb-1">{competition.name}</h1>
          <p className="text-gray-400 text-sm mb-1">
            {competition.city} · {competition.date} · {fmt(competition.start_time)}–
            {fmt(competition.end_time)}
          </p>
          {competition.dance_style && (
            <p className="text-sm font-medium text-purple-400 mb-1">{competition.dance_style}</p>
          )}
          <p className="text-sm text-gray-500 mb-4">{competition.address}</p>
          <p className="text-sm text-gray-300 leading-relaxed">{competition.description}</p>
        </div>

        {/* Registration form — dancer only */}
        {role === "dancer" && (
          <div className="glass p-8 animate-fade-up">
            <h2 className="text-lg font-semibold text-white mb-5">Register</h2>
            {alreadyRegistered ? (
              <p className="text-sm text-green-400 font-medium">
                You are already registered for this competition.
              </p>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="label-dark">Full name</label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                    className="input-dark"
                  />
                </div>
                <div>
                  <label className="label-dark">Dance style</label>
                  <input
                    type="text"
                    required
                    value={form.dance_style}
                    onChange={(e) => setForm((p) => ({ ...p, dance_style: e.target.value }))}
                    className="input-dark"
                  />
                </div>
                <div>
                  <label className="label-dark">Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className="input-dark"
                  />
                </div>
                {error && <p className="text-sm text-red-400">{error}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="neon-btn w-full py-2.5 text-sm"
                >
                  {submitting ? "Registering…" : "Register"}
                </button>
              </form>
            )}
          </div>
        )}

        {!role && (
          <p className="text-sm text-center text-gray-500">
            <Link href="/login" className="text-purple-400 hover:text-purple-300">
              Log in as a dancer
            </Link>{" "}
            to register for this competition.
          </p>
        )}
      </main>

      {toast && <Toast message={toast} onDone={() => setToast("")} />}
    </div>
  );
}
