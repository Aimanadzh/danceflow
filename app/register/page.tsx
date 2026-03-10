"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Role } from "@/types/database";

const ROLE_LABELS: Record<Role, string> = {
  dancer: "Dancer",
  organizer: "Competition Organizer",
  studio_owner: "Studio Owner",
};

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "" as Role | "",
    dance_style: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const body: Record<string, string> = {
      name: form.name,
      email: form.email,
      password: form.password,
      role: form.role,
    };
    if (form.role === "dancer" && form.dance_style) {
      body.dance_style = form.dance_style;
    }

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!data.success) {
        setError(data.error ?? "Signup failed.");
        return;
      }

      router.push("/login");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md animate-fade-up">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold neon-text">DanceFlow</h1>
          <p className="mt-2 text-gray-400 text-sm">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="glass p-8 space-y-5">
          <div>
            <label className="label-dark">Full name</label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              placeholder="Jane Smith"
              className="input-dark"
            />
          </div>

          <div>
            <label className="label-dark">Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              placeholder="jane@example.com"
              className="input-dark"
            />
          </div>

          <div>
            <label className="label-dark">Password</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              minLength={6}
              placeholder="At least 6 characters"
              className="input-dark"
            />
          </div>

          <div>
            <label className="label-dark">I am a…</label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              required
              className="input-dark"
            >
              <option value="" disabled>
                Select a role
              </option>
              {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>

          {form.role === "dancer" && (
            <div>
              <label className="label-dark">
                Dance style{" "}
                <span className="text-white/30 font-normal">(optional)</span>
              </label>
              <input
                type="text"
                name="dance_style"
                value={form.dance_style}
                onChange={handleChange}
                placeholder="e.g. Hip-hop, Ballet, Salsa"
                className="input-dark"
              />
            </div>
          )}

          {error && (
            <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="neon-btn w-full py-2.5 text-sm">
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-purple-400 hover:text-purple-300 font-medium">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
