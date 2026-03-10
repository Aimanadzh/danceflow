"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "@/components/Nav";
import type { StudioRoom, StudioSlot } from "@/types/database";

function fmt(t: string) {
  return t.slice(0, 5);
}
function addHour(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${String((h + 1) % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

type AddForm = {
  name: string;
  description: string;
  price_per_hour: string;
  city: string;
  address: string;
};

type SlotBooking = {
  slot_id: string;
  date: string;
  dancer_name: string;
};

export default function OwnerDashboard() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [rooms, setRooms] = useState<StudioRoom[]>([]);
  const [slots, setSlots] = useState<Record<string, StudioSlot[]>>({});
  const [slotBookings, setSlotBookings] = useState<Record<string, SlotBooking[]>>({});
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [deleteErrors, setDeleteErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  // Add room modal
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState<AddForm>({
    name: "",
    description: "",
    price_per_hour: "",
    city: "",
    address: "",
  });
  const [addPhoto, setAddPhoto] = useState<File | null>(null);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");

  // Edit room modal
  const [editing, setEditing] = useState<StudioRoom | null>(null);
  const [editForm, setEditForm] = useState<AddForm>({
    name: "",
    description: "",
    price_per_hour: "",
    city: "",
    address: "",
  });
  const [editPhoto, setEditPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  // New slot time per room
  const [newSlotTime, setNewSlotTime] = useState<Record<string, string>>({});

  useEffect(() => {
    async function init() {
      const raw = localStorage.getItem("session");
      const role = localStorage.getItem("role");
      if (!raw || role !== "studio_owner") {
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
    const res = await fetch("/api/owner/data", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await res.json();
    if (!res.ok || !data.success) return false;
    setRooms(data.rooms ?? []);
    setSlots(data.slots ?? {});
    setSlotBookings(data.bookings ?? {});
    setLoading(false);
    return true;
  }

  async function reloadAll() {
    const tok = token || JSON.parse(localStorage.getItem("session") ?? "{}").access_token;
    await loadAll(tok);
  }

  function toggleSlots(roomId: string) {
    const next = new Set(expanded);
    if (next.has(roomId)) {
      next.delete(roomId);
    } else {
      next.add(roomId);
    }
    setExpanded(next);
  }

  async function deleteRoom(roomId: string) {
    if (!confirm("Delete this room?")) return;
    setDeleteErrors((prev) => ({ ...prev, [roomId]: "" }));
    const res = await fetch("/api/studios/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ room_id: roomId }),
    });
    const data = await res.json();
    if (data.success) {
      setRooms((prev) => prev.filter((r) => r.id !== roomId));
    } else {
      setDeleteErrors((prev) => ({ ...prev, [roomId]: data.error }));
    }
  }

  async function createRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!addPhoto) {
      setAddError("A photo is required.");
      return;
    }
    setAdding(true);
    setAddError("");
    const fd = new FormData();
    fd.append("name", addForm.name);
    fd.append("description", addForm.description);
    fd.append("price_per_hour", addForm.price_per_hour);
    fd.append("city", addForm.city);
    fd.append("address", addForm.address);
    fd.append("photo", addPhoto);

    const res = await fetch("/api/studios/create", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    const data = await res.json();
    if (data.success) {
      setShowAdd(false);
      setAddForm({ name: "", description: "", price_per_hour: "", city: "", address: "" });
      setAddPhoto(null);
      await reloadAll();
    } else {
      setAddError(data.error ?? "Failed to create room.");
    }
    setAdding(false);
  }

  function startEdit(room: StudioRoom) {
    setEditing(room);
    setEditPhoto(null);
    setEditForm({
      name: room.name,
      description: room.description,
      price_per_hour: String(room.price_per_hour),
      city: room.city,
      address: room.address,
    });
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);

    let res: Response;
    if (editPhoto) {
      const fd = new FormData();
      fd.append("room_id", editing.id);
      fd.append("name", editForm.name);
      fd.append("description", editForm.description);
      fd.append("price_per_hour", editForm.price_per_hour);
      fd.append("city", editForm.city);
      fd.append("address", editForm.address);
      fd.append("photo", editPhoto);
      res = await fetch("/api/studios/edit", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
    } else {
      res = await fetch("/api/studios/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          room_id: editing.id,
          name: editForm.name,
          description: editForm.description,
          price_per_hour: editForm.price_per_hour,
          city: editForm.city,
          address: editForm.address,
        }),
      });
    }

    const data = await res.json();
    if (data.success) {
      await reloadAll();
      setEditing(null);
      setEditPhoto(null);
    }
    setSaving(false);
  }

  async function addSlot(roomId: string) {
    const time = newSlotTime[roomId];
    if (!time) return;
    const res = await fetch("/api/slots/create", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ room_id: roomId, start_time: time }),
    });
    const data = await res.json();
    if (data.success) {
      await reloadAll();
      setNewSlotTime((prev) => ({ ...prev, [roomId]: "" }));
    }
  }

  async function deleteSlot(roomId: string, slotId: string) {
    const res = await fetch("/api/slots/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ slot_id: slotId }),
    });
    const data = await res.json();
    if (data.success) {
      setSlots((prev) => ({ ...prev, [roomId]: prev[roomId].filter((s) => s.id !== slotId) }));
      setSlotBookings((prev) => ({
        ...prev,
        [roomId]: (prev[roomId] ?? []).filter((b) => b.slot_id !== slotId),
      }));
    }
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
          <h1 className="text-2xl font-bold text-white">My Rooms</h1>
          <button onClick={() => setShowAdd(true)} className="neon-btn px-4 py-2 text-sm">
            + Add Room
          </button>
        </div>

        {rooms.length === 0 ? (
          <p className="text-sm text-gray-500">No rooms yet. Add your first room above.</p>
        ) : (
          <div className="space-y-4">
            {rooms.map((room) => (
              <div key={room.id} className="glass overflow-hidden animate-fade-in">
                <div className="flex">
                  {room.photo_url && (
                    <img
                      src={room.photo_url}
                      alt={room.name}
                      className="w-28 h-28 object-cover shrink-0"
                    />
                  )}
                  <div className="flex-1 px-5 py-4 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">{room.name}</p>
                        <p className="text-sm text-gray-400">
                          {room.city} · {room.price_per_hour} / hr
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => startEdit(room)}
                          className="ghost-btn px-3 py-1.5 text-xs"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteRoom(room.id)}
                          className="danger-btn px-3 py-1.5 text-xs"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => toggleSlots(room.id)}
                          className="text-sm text-gray-400 hover:text-white transition-colors"
                        >
                          {expanded.has(room.id) ? "Slots ▲" : "Slots ▼"}
                        </button>
                      </div>
                    </div>
                    {deleteErrors[room.id] && (
                      <p className="text-sm text-red-400 mt-2">{deleteErrors[room.id]}</p>
                    )}
                  </div>
                </div>

                {expanded.has(room.id) && (
                  <div className="border-t border-white/5 px-5 py-4">
                    <p className="text-sm font-medium text-gray-300 mb-3">Slots</p>
                    {!slots[room.id] || slots[room.id].length === 0 ? (
                      <p className="text-sm text-gray-500 mb-3">No slots yet.</p>
                    ) : (
                      <div className="space-y-2 mb-3">
                        {slots[room.id].map((s) => {
                          const bookingsForSlot = (slotBookings[room.id] ?? []).filter(
                            (b) => b.slot_id === s.id
                          );
                          return (
                            <div
                              key={s.id}
                              className="bg-white/3 border border-white/6 rounded-lg px-3 py-2"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-200">
                                  {fmt(s.start_time)}–{addHour(fmt(s.start_time))}
                                </span>
                                <button
                                  onClick={() => deleteSlot(room.id, s.id)}
                                  className="text-gray-500 hover:text-red-400 text-xs ml-2 transition-colors"
                                  title="Delete slot"
                                >
                                  ✕
                                </button>
                              </div>
                              {bookingsForSlot.length > 0 && (
                                <div className="mt-1.5 space-y-0.5">
                                  {bookingsForSlot.map((b, i) => (
                                    <p key={i} className="text-xs text-gray-500">
                                      Booked by{" "}
                                      <span className="text-gray-300">{b.dancer_name}</span> on{" "}
                                      {b.date}
                                    </p>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="time"
                        value={newSlotTime[room.id] ?? ""}
                        onChange={(e) =>
                          setNewSlotTime((prev) => ({ ...prev, [room.id]: e.target.value }))
                        }
                        className="input-dark w-auto"
                      />
                      <button
                        onClick={() => addSlot(room.id)}
                        className="neon-btn px-3 py-2 text-sm"
                      >
                        Add Slot
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Add Room Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-white mb-4">Add Room</h2>
            <form onSubmit={createRoom} className="space-y-3">
              {(["name", "city", "address"] as const).map((field) => (
                <div key={field}>
                  <label className="label-dark capitalize">{field}</label>
                  <input
                    type="text"
                    required
                    value={addForm[field]}
                    onChange={(e) => setAddForm((p) => ({ ...p, [field]: e.target.value }))}
                    className="input-dark"
                  />
                </div>
              ))}
              <div>
                <label className="label-dark">Description</label>
                <textarea
                  required
                  value={addForm.description}
                  onChange={(e) => setAddForm((p) => ({ ...p, description: e.target.value }))}
                  rows={2}
                  className="input-dark"
                />
              </div>
              <div>
                <label className="label-dark">Price per hour</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={addForm.price_per_hour}
                  onChange={(e) => setAddForm((p) => ({ ...p, price_per_hour: e.target.value }))}
                  className="input-dark"
                />
              </div>
              <div>
                <label className="label-dark">Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={(e) => setAddPhoto(e.target.files?.[0] ?? null)}
                  className="file-input"
                />
              </div>
              {addError && <p className="text-sm text-red-400">{addError}</p>}
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={adding}
                  className="flex-1 neon-btn py-2 text-sm"
                >
                  {adding ? "Creating…" : "Create Room"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="flex-1 ghost-btn py-2 text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Room Modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-white mb-4">Edit Room</h2>
            <form onSubmit={saveEdit} className="space-y-3">
              {(["name", "city", "address"] as const).map((field) => (
                <div key={field}>
                  <label className="label-dark capitalize">{field}</label>
                  <input
                    type="text"
                    value={editForm[field]}
                    onChange={(e) => setEditForm((p) => ({ ...p, [field]: e.target.value }))}
                    className="input-dark"
                  />
                </div>
              ))}
              <div>
                <label className="label-dark">Description</label>
                <textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  rows={2}
                  className="input-dark"
                />
              </div>
              <div>
                <label className="label-dark">Price per hour</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.price_per_hour}
                  onChange={(e) => setEditForm((p) => ({ ...p, price_per_hour: e.target.value }))}
                  className="input-dark"
                />
              </div>
              <div>
                <label className="label-dark">
                  New photo{" "}
                  <span className="text-white/30 font-normal">(optional — replaces current)</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setEditPhoto(e.target.files?.[0] ?? null)}
                  className="file-input"
                />
              </div>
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
