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
    <section className="space-y-6 text-white">
      {/* Dark District Box-Office Studio Banner */}
      <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#14131D] px-6 py-7 shadow-2xl sm:px-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#7C3AED]/25 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#A78BFA]">
              Organizer Command
            </span>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Admin Studio
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Create, update, and manage upcoming event schedules and live seat capacity.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="turie-btn-primary inline-flex cursor-pointer items-center gap-2 self-start rounded-full bg-[#7C3AED] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-[#7C3AED]/30 hover:bg-[#6D28D9] sm:self-auto"
          >
            <PlusCircle className="h-4 w-4" />
            New Event
          </button>
        </div>
      </div>

      {/* Admin KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#14131D] p-5 shadow-lg">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Upcoming Events</p>
            <p className="mt-1.5 text-3xl font-extrabold text-white">{events.length}</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#8B5CF6]/25 bg-[#7C3AED]/15 text-[#A78BFA]">
            <Calendar className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#14131D] p-5 shadow-lg">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Available Seats</p>
            <p className="mt-1.5 text-3xl font-extrabold text-emerald-400">{totalSeats}</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
            <Users className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#14131D] p-5 shadow-lg">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Sold-Out Events</p>
            <p className="mt-1.5 text-3xl font-extrabold text-rose-400">{soldOutCount}</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-500/25 bg-rose-500/10 text-rose-400">
            <AlertTriangle className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#14131D] p-5 shadow-lg">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Avg Ticket Price</p>
            <p className="mt-1.5 text-3xl font-extrabold text-[#C4B5FD]">
              {formatCurrency(avgPrice)}
            </p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-[#0B0A12] text-sm font-extrabold text-[#C4B5FD]">
            ₹
          </span>
        </div>
      </div>

      {error && !showFormModal && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300"
        >
          {error}
        </div>
      )}

      {/* Inventory Table */}
      <div className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#14131D] shadow-2xl">
        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] p-5 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-extrabold text-white">Event Inventory</h2>
            <button
              type="button"
              onClick={() => setSoldOutOnly((prev) => !prev)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                soldOutOnly
                  ? 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/30'
                  : 'border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
              }`}
            >
              Sold Out Only ({soldOutCount})
            </button>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by code, name, venue..."
              className="w-full rounded-full border border-white/10 bg-[#0B0A12] py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/[0.07] text-left text-sm">
            <thead className="bg-[#0B0A12] text-xs font-bold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seat Capacity</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {filteredEvents.map((item) => {
                const seatRatio =
                  item.seats_available <= 0
                    ? 0
                    : Math.min(100, Math.max(8, Math.round((item.seats_available / 150) * 100)));
                return (
                  <tr key={item.id} className="transition hover:bg-white/[0.03]">
                    <td className="px-5 py-4">
                      <span className="rounded-lg border border-white/10 bg-[#0B0A12] px-2.5 py-1 font-mono text-xs font-bold text-slate-200">
                        {item.event_code}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-white">{item.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span>{item.venue}</span>
                        <span className="rounded-full border border-[#8B5CF6]/30 bg-[#7C3AED]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                          {item.category}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs font-medium text-slate-400">
                      {formatDateTime(item.date_time)}
                    </td>
                    <td className="px-5 py-4 font-extrabold text-[#C4B5FD]">
                      {formatCurrency(item.ticket_price)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="w-32 space-y-1.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            item.seats_available === 0
                              ? 'bg-rose-500/15 text-rose-300'
                              : item.seats_available <= 20
                                ? 'bg-amber-500/15 text-amber-300'
                                : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {item.seats_available} left
                        </span>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                          <div
                            className={`h-full rounded-full ${
                              item.seats_available === 0
                                ? 'bg-rose-500'
                                : item.seats_available <= 20
                                  ? 'bg-amber-400'
                                  : 'bg-[#8B5CF6]'
                            }`}
                            style={{ width: `${seatRatio}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSeatTarget(item);
                            setSeatsToAdd(25);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#8B5CF6]/35 bg-[#7C3AED]/15 px-3 py-1.5 text-xs font-bold text-[#C4B5FD] transition hover:bg-[#7C3AED] hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-white/15 hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 transition hover:bg-rose-600 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Event Modal */}
      {showFormModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-event-modal-title"
        >
          <form
            onSubmit={handleSubmit}
            className="turie-modal-pop max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[28px] border border-white/15 bg-[#14131D] text-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0B0A12] px-6 py-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#A78BFA]">
                  Box-Office Catalog
                </p>
                <h2 id="admin-event-modal-title" className="mt-0.5 text-xl font-extrabold text-white">
                  {editingId !== null ? 'Edit Event' : 'Create New Event'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                aria-label="Close event form"
                className="cursor-pointer rounded-full border border-white/10 bg-white/[0.05] p-2 text-slate-300 transition hover:border-[#8B5CF6] hover:bg-[#7C3AED] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6">
              {error && (
                <div
                  role="alert"
                  className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300"
                >
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Event Code <span className="text-[#A78BFA]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="CONF-2026-01"
                    value={form.event_code}
                    onChange={(e) => setForm({ ...form, event_code: e.target.value })}
                    className="w-full rounded-2xl border border-white/10 bg-[#0B0A12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Event Type <span className="text-[#A78BFA]">*</span>
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-2xl border border-white/10 bg-[#0B0A12] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Event Name <span className="text-[#A78BFA]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Type your event name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-2xl border border-white/10 bg-[#0B0A12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Venue <span className="text-[#A78BFA]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Bengaluru Convention Centre"
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    className="w-full rounded-2xl border border-white/10 bg-[#0B0A12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Date &amp; Time <span className="text-[#A78BFA]">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.date_time}
                    onChange={(e) => setForm({ ...form, date_time: e.target.value })}
                    className="w-full rounded-2xl border border-white/10 bg-[#0B0A12] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-300">
                      Price (₹) <span className="text-[#A78BFA]">*</span>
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
                      className="w-full rounded-2xl border border-white/10 bg-[#0B0A12] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-300">
                      Seats <span className="text-[#A78BFA]">*</span>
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
                      className="w-full rounded-2xl border border-white/10 bg-[#0B0A12] px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="cursor-pointer rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/10 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="turie-btn-primary cursor-pointer rounded-full bg-[#7C3AED] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-[#7C3AED]/30 hover:bg-[#6D28D9] disabled:opacity-60"
                >
                  {submitting
                    ? 'Saving...'
                    : editingId !== null
                      ? 'Update Event'
                      : 'Publish Now'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAddSeats}
            className="turie-modal-pop w-full max-w-sm rounded-[28px] border border-white/15 bg-[#14131D] p-6 text-white shadow-2xl"
          >
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#8B5CF6]/30 bg-[#7C3AED]/15 text-[#A78BFA]">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-extrabold text-white">
              Add Seats — {seatTarget.name}
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Current available seats: <strong className="text-white">{seatTarget.seats_available}</strong>
            </p>
            <input
              type="number"
              min={1}
              step={1}
              required
              value={seatsToAdd}
              onChange={(e) => setSeatsToAdd(Number(e.target.value))}
              className="mt-4 w-full rounded-full border border-white/15 bg-[#0B0A12] px-4 py-2.5 text-sm font-bold text-white focus:border-[#8B5CF6] focus:outline-none"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSeatTarget(null)}
                className="cursor-pointer rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="turie-btn-primary cursor-pointer rounded-full bg-[#7C3AED] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6D28D9]"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="turie-modal-pop w-full max-w-sm rounded-[28px] border border-white/15 bg-[#14131D] p-6 text-white shadow-2xl">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
              <Trash2 className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-extrabold text-white">Delete Event?</h3>
            <p className="mt-2 text-sm text-slate-400">
              Permanently remove <span className="font-bold text-white">{deleteTarget.name}</span>?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="cursor-pointer rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="cursor-pointer rounded-full bg-rose-600 px-5 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-rose-700"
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
