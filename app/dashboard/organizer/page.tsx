"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "@/components/Nav";
import type { Competition } from "@/types/database";

function fmt(t: string) {
  return t.slice(0, 5);
}

type Dancer = {
  id: string;
  full_name: string;
  email: string;
  dance_style: string;
  created_at: string;
};

type CompForm = {
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  city: string;
  address: string;
  description: string;
  dance_style: string;
};

const EMPTY_FORM: CompForm = {
  name: "",
  date: "",
  start_time: "",
  end_time: "",
  city: "",
  address: "",
  description: "",
  dance_style: "",
};

// Hoisted to module scope — prevents re-mount on every parent render (fixes typing bug)
function CompFormFields({
  form,
  setForm,
  error,
}: {
  form: CompForm;
  setForm: (f: CompForm) => void;
  error: string;
}) {
  return (
    <div className="space-y-3">
      {(["name", "city", "address"] as const).map((field) => (
        <div key={field}>
          <label className="label-dark capitalize">{field}</label>
          <input
            type="text"
            required
            value={form[field]}
            onChange={(e) => setForm({ ...form, [field]: e.target.value })}
            className="input-dark"
          />
        </div>
      ))}
      <div>
        <label className="label-dark">Date</label>
        <input
          type="date"
          required
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          className="input-dark"
        />
      </div>
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="label-dark">Start time</label>
          <input
            type="time"
            required
            value={form.start_time}
            onChange={(e) => setForm({ ...form, start_time: e.target.value })}
            className="input-dark"
          />
        </div>
        <div className="flex-1">
          <label className="label-dark">End time</label>
          <input
            type="time"
            required
            value={form.end_time}
            onChange={(e) => setForm({ ...form, end_time: e.target.value })}
            className="input-dark"
          />
        </div>
      </div>
      <div>
        <label className="label-dark">
          Dance style <span className="text-white/30 font-normal">(optional)</span>
        </label>
        <input
          type="text"
          value={form.dance_style}
          onChange={(e) => setForm({ ...form, dance_style: e.target.value })}
          placeholder="e.g. Hip-hop, Ballet"
          className="input-dark"
        />
      </div>
      <div>
        <label className="label-dark">Description</label>
        <textarea
          required
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={3}
          className="input-dark"
        />
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}

export default function OrganizerDashboard() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [dancers, setDancers] = useState<Record<string, Dancer[]>>({});
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState<CompForm>(EMPTY_FORM);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  // Edit modal
  const [editing, setEditing] = useState<Competition | null>(null);
  const [editForm, setEditForm] = useState<CompForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");

  useEffect(() => {
    async function init() {
      const raw = localStorage.getItem("session");
      const role = localStorage.getItem("role");
      if (!raw || role !== "organizer") {
        router.push("/login");
        return;
      }
      const session = JSON.parse(raw);
      const accessToken = session.access_token;
      setToken(accessToken);

      const ok = await loadAll(accessToken);
      if (!ok) router.push("/login");
    }
    init();
  }, []);

  async function loadAll(accessToken: string) {
    const res = await fetch("/api/organizer/data", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await res.json();
    if (!res.ok || !data.success) return false;
    setCompetitions(data.competitions ?? []);
    setDancers(data.registrations ?? {});
    setLoading(false);
    return true;
  }

  async function reloadAll() {
    const tok = token || JSON.parse(localStorage.getItem("session") ?? "{}").access_token;
    await loadAll(tok);
  }

  function toggleDancers(compId: string) {
    const next = new Set(expanded);
    if (next.has(compId)) {
      next.delete(compId);
    } else {
      next.add(compId);
    }
    setExpanded(next);
  }

  async function createComp(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError("");
    const res = await fetch("/api/competitions/create", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(createForm),
    });
    const data = await res.json();
    if (data.success) {
      await reloadAll();
      setShowCreate(false);
      setCreateForm(EMPTY_FORM);
    } else {
      setCreateError(data.error ?? "Failed to create competition.");
    }
    setCreating(false);
  }

  async function deleteComp(compId: string) {
    if (!confirm("Delete this competition and all registrations?")) return;
    const res = await fetch("/api/competitions/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ competition_id: compId }),
    });
    const data = await res.json();
    if (data.success) setCompetitions((prev) => prev.filter((c) => c.id !== compId));
  }

  function startEdit(comp: Competition) {
    setEditing(comp);
    setEditError("");
    setEditForm({
      name: comp.name,
      date: comp.date,
      start_time: fmt(comp.start_time),
      end_time: fmt(comp.end_time),
      city: comp.city,
      address: comp.address,
      description: comp.description,
      dance_style: comp.dance_style ?? "",
    });
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setEditError("");
    const res = await fetch("/api/competitions/edit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ competition_id: editing.id, ...editForm }),
    });
    const data = await res.json();
    if (data.success) {
      setCompetitions((prev) =>
        prev.map((c) => (c.id === editing.id ? { ...c, ...editForm } : c))
      );
      setEditing(null);
    } else {
      setEditError(data.error ?? "Failed to save.");
    }
    setSaving(false);
  }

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
      <main className="max-w-3xl mx-auto px-4 pt-20 pb-12">
        <div className="flex items-center justify-between mb-6 animate-fade-up">
          <h1 className="text-2xl font-bold text-white">My Competitions</h1>
          <button
            onClick={() => { setShowCreate(true); setCreateError(""); setCreateForm(EMPTY_FORM); }}
            className="neon-btn px-4 py-2 text-sm"
          >
            + Create
          </button>
        </div>

        {competitions.length === 0 ? (
          <p className="text-sm text-gray-500">You haven&apos;t created any competitions yet.</p>
        ) : (
          <div className="space-y-4">
            {competitions.map((c) => (
              <div key={c.id} className="glass overflow-hidden animate-fade-in">
                <div className="px-5 py-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{c.name}</p>
                    <p className="text-sm text-gray-400 mt-0.5">
                      {c.city} · {c.date} · {fmt(c.start_time)}–{fmt(c.end_time)}
                      {c.dance_style && (
                        <span className="text-purple-400 ml-1">· {c.dance_style}</span>
                      )}
                    </p>
                    <p className="text-sm text-gray-500">{c.address}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => startEdit(c)}
                      className="ghost-btn px-3 py-1.5 text-xs"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteComp(c.id)}
                      className="danger-btn px-3 py-1.5 text-xs"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => toggleDancers(c.id)}
                      className="text-sm text-gray-400 hover:text-white transition-colors"
                    >
                      {expanded.has(c.id) ? "Hide ▲" : "Registrations ▼"}
                    </button>
                  </div>
                </div>

                {expanded.has(c.id) && (
                  <div className="border-t border-white/5 px-5 py-4 bg-white/2">
                    {!dancers[c.id] || dancers[c.id].length === 0 ? (
                      <p className="text-sm text-gray-500">No registrations yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {dancers[c.id].map((d) => (
                          <div key={d.id} className="flex items-center justify-between text-sm">
                            <div>
                              <span className="text-white font-medium">{d.full_name}</span>
                              <span className="text-gray-400 ml-2">({d.email})</span>
                              {d.dance_style && (
                                <span className="text-gray-500 ml-2">· {d.dance_style}</span>
                              )}
                            </div>
                            <span className="text-gray-500 text-xs">
                              {new Date(d.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create Competition Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-white mb-4">Create Competition</h2>
            <form onSubmit={createComp} className="space-y-3">
              <CompFormFields form={createForm} setForm={setCreateForm} error={createError} />
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 neon-btn py-2 text-sm"
                >
                  {creating ? "Creating…" : "Create"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="flex-1 ghost-btn py-2 text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Competition Modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-white mb-4">Edit Competition</h2>
            <form onSubmit={saveEdit} className="space-y-3">
              <CompFormFields form={editForm} setForm={setEditForm} error={editError} />
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 neon-btn py-2 text-sm"
                >
                  {saving ? "Saving…" : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="flex-1 ghost-btn py-2 text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
