"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const DASHBOARD_PATHS: Record<string, string> = {
  dancer: "/dashboard/dancer",
  organizer: "/dashboard/organizer",
  studio_owner: "/dashboard/owner",
};

export default function Nav() {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setRole(localStorage.getItem("role"));
    setMounted(true);
  }, []);

  async function logout() {
    const raw = localStorage.getItem("session");
    if (raw) {
      try {
        const { access_token } = JSON.parse(raw);
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${access_token}` },
        });
      } catch {}
    }
    localStorage.removeItem("session");
    localStorage.removeItem("role");
    localStorage.removeItem("profile_id");
    localStorage.removeItem("dance_style");
    router.push("/login");
  }

  const dashboardPath = role ? DASHBOARD_PATHS[role] : null;

  return (
    <nav className="nav-bar">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="neon-text font-bold text-lg">
            DanceFlow
          </Link>
          <Link href="/competitions" className="text-sm text-gray-400 hover:text-white transition-colors">
            Competitions
          </Link>
          <Link href="/studios" className="text-sm text-gray-400 hover:text-white transition-colors">
            Studios
          </Link>
        </div>
        {mounted && (
          <div className="flex items-center gap-4">
            {dashboardPath ? (
              <>
                <Link href={dashboardPath} className="text-sm text-gray-400 hover:text-white transition-colors">
                  Dashboard
                </Link>
                <button
                  onClick={logout}
                  className="text-sm text-gray-400 hover:text-red-400 transition-colors"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm text-gray-400 hover:text-white transition-colors">
                  Login
                </Link>
                <Link href="/register" className="neon-btn text-sm px-4 py-1.5">
                  Register
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
