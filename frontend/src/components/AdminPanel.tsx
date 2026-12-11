import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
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
import { useDebounce } from '../hooks/useDebounce';
import type { EventItem, EventPayload } from '../types';
import { formatCurrency, formatDateTime, isPastDate, toLocalDateTimeInputValue } from '../utils/format';
import { Pagination } from './Pagination';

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
  const [sortKey, setSortKey] = useState<'date' | 'price' | 'seats'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(4);
  const tableTopRef = useRef<HTMLDivElement | null>(null);
  const debouncedSearch = useDebounce(searchTerm, 250);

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

  const filteredEvents = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const list = events.filter((item) => {
      if (soldOutOnly && item.seats_available > 0) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.event_code.toLowerCase().includes(q) ||
        item.venue.toLowerCase().includes(q)
      );
    });
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === 'price') return (a.ticket_price - b.ticket_price) * dir;
      if (sortKey === 'seats') return (a.seats_available - b.seats_available) * dir;
      return (new Date(a.date_time).getTime() - new Date(b.date_time).getTime()) * dir;
    });
  }, [events, soldOutOnly, debouncedSearch, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedEvents = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredEvents.slice(start, start + pageSize);
  }, [filteredEvents, safePage, pageSize]);

  function toggleSort(nextKey: 'date' | 'price' | 'seats') {
    if (sortKey === nextKey) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(nextKey);
      setSortDir('asc');
    }
    setPage(1);
  }

  return (
    <section className="space-y-6 text-[#131316]">
      {/* District White Gradient Box-Office Studio Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-[#ECECF2] bg-gradient-to-r from-[#F4F1FF] via-white to-[#FAFAFC] px-6 py-7 sm:px-8">
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#6445F5]">
              Organizer Command
            </span>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#131316] sm:text-3xl">
              Admin Studio
            </h1>
            <p className="mt-1.5 text-sm text-[#545459]">
              Create, update, and manage upcoming event schedules and live seat capacity.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="turie-btn-primary inline-flex cursor-pointer items-center gap-2 self-start rounded-2xl bg-[#131316] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6445F5] sm:self-auto"
          >
            <PlusCircle className="h-4 w-4" />
            New Event
          </button>
        </div>
      </div>

      {/* Admin KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-2xl border border-[#ECECF2] bg-white p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6E6E77]">Upcoming Events</p>
            <p className="mt-1.5 text-3xl font-extrabold text-[#131316]">{events.length}</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3F0FF] text-[#6445F5]">
            <Calendar className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#ECECF2] bg-white p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6E6E77]">Available Seats</p>
            <p className="mt-1.5 text-3xl font-extrabold text-emerald-700">{totalSeats}</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Users className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#ECECF2] bg-white p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6E6E77]">Sold-Out Events</p>
            <p className="mt-1.5 text-3xl font-extrabold text-rose-600">{soldOutCount}</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertTriangle className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#ECECF2] bg-white p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6E6E77]">Avg Ticket Price</p>
            <p className="mt-1.5 text-3xl font-extrabold text-[#131316]">
              {formatCurrency(avgPrice)}
            </p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#131316] text-sm font-extrabold text-white">
            ₹
          </span>
        </div>
      </div>

      {error && !showFormModal && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Inventory Table */}
      <div ref={tableTopRef} className="overflow-hidden rounded-3xl border border-[#ECECF2] bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-[#ECECF2] p-5 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-extrabold text-[#131316]">Event Inventory</h2>
            <button
              type="button"
              onClick={() => {
                setSoldOutOnly((prev) => !prev);
                setPage(1);
              }}
              className={`cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
                soldOutOnly
                  ? 'border-[#131316] bg-[#131316] text-white'
                  : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              Sold Out Only ({soldOutCount})
            </button>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#6E6E77]" />
            <input
              type="text"
              aria-label="Filter inventory events"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by code, name, venue..."
              className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] py-2 pl-10 pr-8 text-sm text-[#131316] focus:border-[#6445F5] focus:bg-white focus:outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                aria-label="Clear inventory filter"
                onClick={() => {
                  setSearchTerm('');
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#6E6E77] hover:text-[#131316]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#ECECF2] text-left text-sm">
            <thead className="bg-[#FAFAFC] text-xs font-bold uppercase tracking-wider text-[#6E6E77]">
              <tr>
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleSort('date')}
                    className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-[#131316]"
                  >
                    Date
                    <ArrowUpDown className={`h-3 w-3 ${sortKey === 'date' ? 'text-[#6445F5]' : ''}`} />
                  </button>
                </th>
                <th className="px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleSort('price')}
                    className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-[#131316]"
                  >
                    Price
                    <ArrowUpDown className={`h-3 w-3 ${sortKey === 'price' ? 'text-[#6445F5]' : ''}`} />
                  </button>
                </th>
                <th className="px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleSort('seats')}
                    className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-[#131316]"
                  >
                    Seat Capacity
                    <ArrowUpDown className={`h-3 w-3 ${sortKey === 'seats' ? 'text-[#6445F5]' : ''}`} />
                  </button>
                </th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECF2]">
              {paginatedEvents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#6E6E77]">
                    No inventory events match your current filters.
                  </td>
                </tr>
              ) : (
                paginatedEvents.map((item) => {
                const seatRatio =
                  item.seats_available <= 0
                    ? 0
                    : Math.min(100, Math.max(8, Math.round((item.seats_available / 150) * 100)));
                return (
                  <tr key={item.id} className="transition hover:bg-[#FAFAFC]">
                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-[#F4F4F8] px-2.5 py-1 font-mono text-xs font-bold text-[#131316]">
                        {item.event_code}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-[#131316]">{item.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6E6E77]">
                        <span>{item.venue}</span>
                        <span className="rounded-md bg-[#F3F0FF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#6445F5]">
                          {item.category}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs font-medium text-[#545459]">
                      {formatDateTime(item.date_time)}
                    </td>
                    <td className="px-5 py-4 font-extrabold text-[#131316]">
                      {formatCurrency(item.ticket_price)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="w-32 space-y-1.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            item.seats_available === 0
                              ? 'bg-rose-50 text-rose-700'
                              : item.seats_available <= 20
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {item.seats_available} left
                        </span>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFEFF4]">
                          <div
                            className={`h-full rounded-full ${
                              item.seats_available === 0
                                ? 'bg-rose-400'
                                : item.seats_available <= 20
                                  ? 'bg-amber-400'
                                  : 'bg-[#6445F5]'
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
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#DDD6FE] bg-[#F3F0FF] px-3 py-1.5 text-xs font-bold text-[#6445F5] transition hover:bg-[#6445F5] hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#E2E2EA] bg-white px-3 py-1.5 text-xs font-bold text-[#131316] transition hover:border-[#131316]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 pb-5">
          <Pagination
            currentPage={safePage}
            totalItems={filteredEvents.length}
            pageSize={pageSize}
            pageSizeOptions={[4, 8, 12]}
            itemLabel="events"
            onPageChange={(nextPage) => {
              setPage(nextPage);
              tableTopRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
            }}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            }}
          />
        </div>
      </div>

      {/* Create / Edit Event Modal */}
      {showFormModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#131316]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-event-modal-title"
        >
          <form
            onSubmit={handleSubmit}
            className="turie-modal-pop max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[28px] border border-[#E6E6EB] bg-white text-[#131316] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#ECECF2] bg-[#FAFAFC] px-6 py-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#6445F5]">
                  Box-Office Catalog
                </p>
                <h2 id="admin-event-modal-title" className="mt-0.5 text-xl font-extrabold text-[#131316]">
                  {editingId !== null ? 'Edit Event' : 'Create New Event'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                aria-label="Close event form"
                className="cursor-pointer rounded-full border border-[#E2E2EA] bg-white p-2 text-[#6E6E77] hover:border-[#131316] hover:text-[#131316]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6">
              {error && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
                >
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#131316]">
                    Event Code <span className="text-[#6445F5]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="CONF-2026-01"
                    value={form.event_code}
                    onChange={(e) => setForm({ ...form, event_code: e.target.value })}
                    className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#6445F5] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#131316]">
                    Event Type <span className="text-[#6445F5]">*</span>
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#6445F5] focus:bg-white focus:outline-none"
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-[#131316]">
                    Event Name <span className="text-[#6445F5]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Type your event name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#6445F5] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-[#131316]">
                    Venue <span className="text-[#6445F5]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Bengaluru Convention Centre"
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#6445F5] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#131316]">
                    Date &amp; Time <span className="text-[#6445F5]">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.date_time}
                    onChange={(e) => setForm({ ...form, date_time: e.target.value })}
                    className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#6445F5] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#131316]">
                      Price (₹) <span className="text-[#6445F5]">*</span>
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
                      className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#6445F5] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#131316]">
                      Seats <span className="text-[#6445F5]">*</span>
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
                      className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#6445F5] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="cursor-pointer rounded-2xl border border-[#E2E2EA] px-5 py-2.5 text-xs font-bold text-[#131316] hover:border-[#131316]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="turie-btn-primary cursor-pointer rounded-2xl bg-[#131316] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6445F5] disabled:opacity-60"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#131316]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAddSeats}
            className="turie-modal-pop w-full max-w-sm rounded-[28px] border border-[#E6E6EB] bg-white p-6 text-[#131316] shadow-2xl"
          >
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3F0FF] text-[#6445F5]">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-extrabold text-[#131316]">
              Add Seats — {seatTarget.name}
            </h3>
            <p className="mt-1 text-sm text-[#545459]">
              Current available seats: <strong className="text-[#131316]">{seatTarget.seats_available}</strong>
            </p>
            <input
              type="number"
              min={1}
              step={1}
              required
              value={seatsToAdd}
              onChange={(e) => setSeatsToAdd(Number(e.target.value))}
              className="mt-4 w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-4 py-2.5 text-sm font-bold focus:border-[#6445F5] focus:bg-white focus:outline-none"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSeatTarget(null)}
                className="cursor-pointer rounded-2xl border border-[#E2E2EA] px-4 py-2 text-xs font-bold text-[#131316]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="turie-btn-primary cursor-pointer rounded-2xl bg-[#131316] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6445F5]"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#131316]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="turie-modal-pop w-full max-w-sm rounded-[28px] border border-[#E6E6EB] bg-white p-6 text-[#131316] shadow-2xl">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Trash2 className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-extrabold text-[#131316]">Delete Event?</h3>
            <p className="mt-2 text-sm text-[#545459]">
              Permanently remove <span className="font-bold text-[#131316]">{deleteTarget.name}</span>?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="cursor-pointer rounded-2xl border border-[#E2E2EA] px-4 py-2 text-xs font-bold text-[#131316]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="cursor-pointer rounded-2xl bg-rose-600 px-5 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-rose-700"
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
