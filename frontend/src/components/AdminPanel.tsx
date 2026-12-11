import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Pencil,
  Plus,
  PlusCircle,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { eventsApi } from '../api/client';
import type { EventItem, EventPayload } from '../types';
import { formatCurrency, formatDateTime, isPastDate, toLocalDateTimeInputValue } from '../utils/format';

interface AdminPanelProps {
  onEventsChanged: () => void;
  onNotify?: (type: 'success' | 'error' | 'info', text: string) => void;
}

const EMPTY_FORM: EventPayload = {
  event_code: '',
  name: '',
  venue: '',
  category: 'conference',
  date_time: '',
  ticket_price: 500,
  seats_available: 50,
};

export function AdminPanel({ onEventsChanged, onNotify }: AdminPanelProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [soldOutOnly, setSoldOutOnly] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [form, setForm] = useState<EventPayload>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState(25);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadEvents = useCallback(async () => {
    try {
      const data = await eventsApi.listUpcoming();
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events.');
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  function openCreateModal() {
    setError(null);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowFormModal(true);
  }

  function startEdit(item: EventItem) {
    setError(null);
    setEditingId(item.id);
    setForm({
      event_code: item.event_code,
      name: item.name,
      venue: item.venue,
      category: item.category,
      date_time: toLocalDateTimeInputValue(item.date_time),
      ticket_price: item.ticket_price,
      seats_available: item.seats_available,
    });
    setShowFormModal(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (form.date_time && isPastDate(new Date(form.date_time).toISOString())) {
      setError('Event date and time must be in the future.');
      return;
    }

    setSubmitting(true);

    try {
      const payload: EventPayload = {
        ...form,
        date_time: new Date(form.date_time).toISOString(),
        ticket_price: Number(form.ticket_price),
        seats_available: Number(form.seats_available),
      };

      if (editingId !== null) {
        await eventsApi.update(editingId, payload);
        onNotify?.('success', `Updated event "${payload.name}".`);
      } else {
        await eventsApi.create(payload);
        onNotify?.('success', `Created event "${payload.name}".`);
      }

      setShowFormModal(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadEvents();
      onEventsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddSeats(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!seatTarget) return;
    setError(null);
    try {
      await eventsApi.addSeats(seatTarget.id, seatsToAdd);
      onNotify?.('success', `Added ${seatsToAdd} seats to "${seatTarget.name}".`);
      setSeatTarget(null);
      await loadEvents();
      onEventsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add seats.');
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setError(null);
    try {
      await eventsApi.remove(deleteTarget.id);
      onNotify?.('info', `Deleted event "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await loadEvents();
      onEventsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete event.');
      setDeleteTarget(null);
    }
  }

  const totalSeats = events.reduce((sum, e) => sum + e.seats_available, 0);
  const soldOutCount = events.filter((e) => e.seats_available === 0).length;
  const avgPrice =
    events.length > 0
      ? events.reduce((sum, e) => sum + e.ticket_price, 0) / events.length
      : 0;

  const filteredEvents = events.filter((item) => {
    if (soldOutOnly && item.seats_available > 0) return false;
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.event_code.toLowerCase().includes(q) ||
      item.venue.toLowerCase().includes(q)
    );
  });

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1E202A]">
            Admin Studio
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, edit, delete upcoming events and allocate seat capacity.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#222531] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#14161E]"
        >
          <PlusCircle className="h-4 w-4 text-[#FF6B00]" />
          New Event
        </button>
      </div>

      {/* Admin KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Upcoming Events</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-[#1E202A]">
            <Calendar className="h-5 w-5 text-[#FF6B00]" />
            {events.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Available Seats</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-emerald-600">
            <Users className="h-5 w-5" />
            {totalSeats}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Sold-Out Events</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-[#FF6B00]">
            <AlertTriangle className="h-5 w-5" />
            {soldOutCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Avg Ticket Price</p>
          <p className="mt-1 text-2xl font-extrabold text-[#1E202A]">
            {formatCurrency(avgPrice)}
          </p>
        </div>
      </div>

      {error && !showFormModal && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Inventory Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-extrabold text-[#1E202A]">Event Inventory</h2>
            <button
              type="button"
              onClick={() => setSoldOutOnly((prev) => !prev)}
              className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-bold transition ${
                soldOutOnly
                  ? 'bg-[#FF6B00] text-white shadow-sm'
                  : 'bg-[#FFF1E6] text-[#FF6B00] hover:bg-orange-100'
              }`}
            >
              Sold Out Only ({soldOutCount})
            </button>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by code, name, venue..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8F9FB] py-2 pl-9 pr-3 text-sm focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-[#F8F9FB] text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEvents.map((item) => (
                <tr key={item.id} className="transition hover:bg-slate-50/70">
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                    {item.event_code}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-[#1E202A]">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {item.venue} · <span className="capitalize">{item.category}</span>
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {formatDateTime(item.date_time)}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-[#FF6B00]">
                    {formatCurrency(item.ticket_price)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        item.seats_available === 0
                          ? 'bg-rose-50 text-rose-700'
                          : item.seats_available <= 20
                            ? 'bg-[#FFF1E6] text-[#FF6B00]'
                            : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {item.seats_available} left
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSeatTarget(item);
                          setSeatsToAdd(25);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#FFF1E6] px-2.5 py-1.5 text-xs font-bold text-[#FF6B00] transition hover:bg-orange-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-[#222531] transition hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Event Modal (Evenro 29_Add Event Style) */}
      {showFormModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-event-modal-title"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 id="admin-event-modal-title" className="text-lg font-extrabold text-[#1E202A]">
                {editingId !== null ? 'Edit Event' : 'Create New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                aria-label="Close event form"
                className="cursor-pointer rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1E202A]">
                  Event Code <span className="text-[#FF6B00]">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="CONF-2026-01"
                  value={form.event_code}
                  onChange={(e) => setForm({ ...form, event_code: e.target.value })}
                  className="w-full rounded-2xl border border-slate-200 bg-[#F8F9FB] px-3.5 py-2.5 text-sm focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#1E202A]">
                  Event Type <span className="text-[#FF6B00]">*</span>
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-2xl border border-slate-200 bg-[#F8F9FB] px-3.5 py-2.5 text-sm focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                >
                  <option value="concert">Concert</option>
                  <option value="conference">Conference</option>
                  <option value="sports">Sports</option>
                  <option value="theatre">Theatre</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#1E202A]">
                  Event Name <span className="text-[#FF6B00]">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Type your event name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-2xl border border-slate-200 bg-[#F8F9FB] px-3.5 py-2.5 text-sm focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#1E202A]">
                  Venue <span className="text-[#FF6B00]">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Bengaluru Convention Centre"
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  className="w-full rounded-2xl border border-slate-200 bg-[#F8F9FB] px-3.5 py-2.5 text-sm focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#1E202A]">
                  Date & Time <span className="text-[#FF6B00]">*</span>
                </label>
                <input
                  type="datetime-local"
                  required
                  value={form.date_time}
                  onChange={(e) => setForm({ ...form, date_time: e.target.value })}
                  className="w-full rounded-2xl border border-slate-200 bg-[#F8F9FB] px-3.5 py-2.5 text-sm focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1E202A]">
                    Price (₹) <span className="text-[#FF6B00]">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={form.ticket_price}
                    onChange={(e) =>
                      setForm({ ...form, ticket_price: Number(e.target.value) })
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-[#F8F9FB] px-3.5 py-2.5 text-sm focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1E202A]">
                    Seats <span className="text-[#FF6B00]">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1}
                    value={form.seats_available}
                    onChange={(e) =>
                      setForm({ ...form, seats_available: Number(e.target.value) })
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-[#F8F9FB] px-3.5 py-2.5 text-sm focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="cursor-pointer rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="cursor-pointer rounded-2xl bg-[#222531] px-6 py-2.5 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition hover:bg-[#14161E] disabled:opacity-60"
              >
                {submitting
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Update Event'
                    : 'Publish Now'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAddSeats}
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-lg font-extrabold text-[#1E202A]">
              Add Seats — {seatTarget.name}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Current available seats: {seatTarget.seats_available}
            </p>
            <input
              type="number"
              min={1}
              step={1}
              required
              value={seatsToAdd}
              onChange={(e) => setSeatsToAdd(Number(e.target.value))}
              className="mt-4 w-full rounded-2xl border border-slate-200 bg-[#F8F9FB] px-3.5 py-2.5 text-sm font-bold focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSeatTarget(null)}
                className="cursor-pointer rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-2xl bg-[#FF6B00] px-5 py-2 text-sm font-bold text-white hover:bg-[#E55F00]"
              >
                Add Seats
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-[#1E202A]">Delete Event?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Permanently remove <span className="font-bold">{deleteTarget.name}</span>?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="cursor-pointer rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="cursor-pointer rounded-2xl bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Delete Event
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
