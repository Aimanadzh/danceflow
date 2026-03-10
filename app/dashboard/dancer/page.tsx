"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";
import Toast from "@/components/Toast";

function fmt(t: string) {
  return t.slice(0, 5);
}
function addHour(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${String((h + 1) % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

type Booking = {
  id: string;
  date: string;
  studio_slots: {
    id: string;
    start_time: string;
    studio_rooms: { id: string; name: string };
  };
};

type Registration = {
  id: string;
  competitions: {
    id: string;
    name: string;
    city: string;
    date: string;
    start_time: string;
    end_time: string;
  };
};

type Competition = {
  id: string;
  name: string;
  city: string;
  date: string;
  start_time: string;
  end_time: string;
};

export default function DancerDashboard() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  useEffect(() => {
    async function init() {
      const raw = localStorage.getItem("session");
      const role = localStorage.getItem("role");
      if (!raw || role !== "dancer") {
        router.push("/login");
        return;
      }
      const session = JSON.parse(raw);
      const accessToken = session.access_token;
      setToken(accessToken);

      const res = await fetch("/api/dancer/data", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        router.push("/login");
        return;
      }

      const today = new Date().toISOString().split("T")[0];
      const now = new Date().toTimeString().slice(0, 8);

      const rawRegistrations = (data.registrations ?? []) as Registration[];
      rawRegistrations.sort((a, b) =>
        a.competitions.date.localeCompare(b.competitions.date)
      );

      setBookings(data.bookings ?? []);
      setRegistrations(rawRegistrations);
      setCompetitions(
        ((data.competitions ?? []) as Competition[]).filter(
          (c) => c.date > today || (c.date === today && c.start_time > now)
        )
      );
      setLoading(false);
    }
    init();
  }, []);

  async function cancelBooking(bookingId: string) {
    const res = await fetch("/api/bookings/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ booking_id: bookingId }),
    });
    const data = await res.json();
    if (data.success) {
      setBookings((prev) => prev.filter((b) => b.id !== bookingId));
      setToast("Booking cancelled.");
    }
  }

  async function unregister(regId: string) {
    const res = await fetch("/api/registrations/unregister", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ registration_id: regId }),
    });
    const data = await res.json();
    if (data.success) {
      setRegistrations((prev) => prev.filter((r) => r.id !== regId));
      setToast("Unregistered successfully.");
    }
  }

  const filteredComps = city
    ? competitions.filter((c) => c.city.toLowerCase() === city.toLowerCase())
    : competitions;

  if (loading) {
    return (
      <div className="min-h-screen">
        <Nav />
        <div className="max-w-3xl mx-auto px-4 pt-24 text-sm text-gray-500">Loading…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="max-w-3xl mx-auto px-4 pt-20 pb-12 space-y-10">
        <h1 className="text-2xl font-bold text-white animate-fade-up">My Dashboard</h1>

        {/* Upcoming Studio Bookings */}
        <section className="animate-fade-up">
          <h2 className="text-base font-semibold text-gray-300 mb-3">Upcoming Studio Bookings</h2>
          {bookings.length === 0 ? (
            <p className="text-sm text-gray-500">No upcoming bookings.</p>
          ) : (
            <div className="space-y-2">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="glass px-5 py-4 flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium text-white">{b.studio_slots.studio_rooms.name}</p>
                    <p className="text-sm text-gray-400 mt-0.5">
                      {b.date} · {fmt(b.studio_slots.start_time)}–
                      {addHour(fmt(b.studio_slots.start_time))}
                    </p>
                  </div>
                  <button
                    onClick={() => cancelBooking(b.id)}
                    className="danger-btn px-3 py-1.5 text-sm"
                  >
                    Cancel
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* My Competition Registrations */}
        <section className="animate-fade-up">
          <h2 className="text-base font-semibold text-gray-300 mb-3">
            My Competition Registrations
          </h2>
          {registrations.length === 0 ? (
            <p className="text-sm text-gray-500">No registrations yet.</p>
          ) : (
            <div className="space-y-2">
              {registrations.map((r) => (
                <div
                  key={r.id}
                  className="glass px-5 py-4 flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium text-white">{r.competitions.name}</p>
                    <p className="text-sm text-gray-400 mt-0.5">
                      {r.competitions.date} · {fmt(r.competitions.start_time)}–
                      {fmt(r.competitions.end_time)}
                    </p>
                  </div>
                  <button
                    onClick={() => unregister(r.id)}
                    className="danger-btn px-3 py-1.5 text-sm"
                  >
                    Unregister
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Competitions */}
        <section className="animate-fade-up">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-gray-300">Upcoming Competitions</h2>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Filter by city…"
              className="input-dark w-40"
            />
          </div>
          {filteredComps.length === 0 ? (
            <p className="text-sm text-gray-500">No competitions found.</p>
          ) : (
            <div className="space-y-2">
              {filteredComps.map((c) => (
                <div
                  key={c.id}
                  className="glass px-5 py-4 flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium text-white">{c.name}</p>
                    <p className="text-sm text-gray-400 mt-0.5">
                      {c.date} · {fmt(c.start_time)}–{fmt(c.end_time)}
                    </p>
                  </div>
                  <Link
                    href={`/competitions/${c.id}`}
                    className="neon-btn px-4 py-1.5 text-sm"
                  >
                    Register
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {toast && <Toast message={toast} onDone={() => setToast("")} />}
    </div>
  );
}
