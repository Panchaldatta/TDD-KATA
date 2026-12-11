import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { eventsApi } from '../api/client';
import type { EventItem, EventPayload } from '../types';
import { formatCurrency, formatDateTime, toLocalDateTimeInputValue } from '../utils/format';

interface AdminPanelProps {
  onEventsChanged: () => void;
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

export function AdminPanel({ onEventsChanged }: AdminPanelProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<EventPayload>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState(25);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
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

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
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
        setStatusMsg('Event updated successfully.');
        setEditingId(null);
      } else {
        await eventsApi.create(payload);
        setStatusMsg('Event created successfully.');
      }

      setForm(EMPTY_FORM);
      await loadEvents();
      onEventsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event.');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(item: EventItem) {
    setError(null);
    setStatusMsg(null);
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
  }

  async function handleAddSeats(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!seatTarget) return;
    setError(null);
    setStatusMsg(null);
    try {
      await eventsApi.addSeats(seatTarget.id, seatsToAdd);
      setStatusMsg(`Added ${seatsToAdd} seats to ${seatTarget.name}.`);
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
    setStatusMsg(null);
    try {
      await eventsApi.remove(deleteTarget.id);
      setStatusMsg(`Deleted ${deleteTarget.name}.`);
      setDeleteTarget(null);
      await loadEvents();
      onEventsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete event.');
      setDeleteTarget(null);
    }
  }

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Admin Studio</h1>
        <p className="mt-1 text-sm text-slate-500">
          Create, update, delete events, and allocate additional seat inventory.
        </p>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {statusMsg}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {editingId !== null ? 'Edit Event' : 'Create New Event'}
          </h2>
          {editingId !== null && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
              className="text-sm font-medium text-slate-500 hover:text-slate-800"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Event Code
            </label>
            <input
              type="text"
              required
              placeholder="CONF-2026-01"
              value={form.event_code}
              onChange={(e) => setForm({ ...form, event_code: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Event Name
            </label>
            <input
              type="text"
              required
              placeholder="Global AI Expo"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Venue
            </label>
            <input
              type="text"
              required
              placeholder="Bengaluru Convention Centre"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Category
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={form.date_time}
              onChange={(e) => setForm({ ...form, date_time: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Price (₹)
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
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Seats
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
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>
        </div>

        <div className="mt-5">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            <PlusCircle className="h-4 w-4" />
            {submitting
              ? 'Saving...'
              : editingId !== null
                ? 'Update Event'
                : 'Create Event'}
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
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
            {events.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {item.event_code}
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    {item.venue} · {item.category}
                  </p>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {formatDateTime(item.date_time)}
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {formatCurrency(item.ticket_price)}
                </td>
                <td className="px-4 py-3 font-semibold text-slate-800">
                  {item.seats_available}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSeatTarget(item);
                        setSeatsToAdd(25);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Seats
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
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

      {seatTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAddSeats}
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-slate-900">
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
              className="mt-4 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSeatTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Add Seats
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">Delete Event?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Permanently remove <span className="font-semibold">{deleteTarget.name}</span>?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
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
