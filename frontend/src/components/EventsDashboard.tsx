import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import { bookingsApi, eventsApi } from '../api/client';
import type { BookingItem, EventItem, EventSearchFilters } from '../types';
import { formatCurrency, isPastDate } from '../utils/format';
import { BookModal } from './BookModal';
import { EventCard } from './EventCard';
import { EventDetailModal } from './EventDetailModal';
import { TicketPassModal } from './TicketPassModal';

interface EventsDashboardProps {
  onBooked: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

type SortOption = 'date_asc' | 'price_asc' | 'price_desc' | 'seats_desc';

const INITIAL_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  start_date: '',
  end_date: '',
  min_price: '',
  max_price: '',
};

const CATEGORIES = [
  { value: '', label: 'All Events' },
  { value: 'concert', label: 'Concerts' },
  { value: 'conference', label: 'Conferences' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
];

export function EventsDashboard({ onBooked, onNotify }: EventsDashboardProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL_FILTERS);
  const [sortBy, setSortBy] = useState<SortOption>('date_asc');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailEvent, setDetailEvent] = useState<EventItem | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [issuedPass, setIssuedPass] = useState<BookingItem | null>(null);

  const loadEvents = useCallback(async (activeFilters: EventSearchFilters) => {
    setLoading(true);
    setError(null);
    try {
      const hasFilters = Object.values(activeFilters).some((v) => Boolean(v?.trim()));
      const data = hasFilters
        ? await eventsApi.search(activeFilters)
        : await eventsApi.listUpcoming();
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents(INITIAL_FILTERS);
  }, [loadEvents]);

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void loadEvents(filters);
  }

  function handleCategoryPick(category: string) {
    const next = { ...filters, category };
    setFilters(next);
    void loadEvents(next);
  }

  function clearSingleFilter(key: keyof EventSearchFilters) {
    const next = { ...filters, [key]: '' };
    setFilters(next);
    void loadEvents(next);
  }

  function handleReset() {
    setFilters(INITIAL_FILTERS);
    setSortBy('date_asc');
    void loadEvents(INITIAL_FILTERS);
  }

  async function handleConfirmBooking(eventId: number, tickets: number) {
    const booking = await bookingsApi.book(eventId, tickets);
    onNotify('success', `Confirmed ${tickets} ticket(s)! Digital pass issued.`);
    setIssuedPass(booking);
    await loadEvents(filters);
    onBooked();
  }

  const sortedEvents = useMemo(() => {
    const copy = [...events];
    if (sortBy === 'price_asc') return copy.sort((a, b) => a.ticket_price - b.ticket_price);
    if (sortBy === 'price_desc') return copy.sort((a, b) => b.ticket_price - a.ticket_price);
    if (sortBy === 'seats_desc') return copy.sort((a, b) => b.seats_available - a.seats_available);
    return copy.sort(
      (a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime()
    );
  }, [events, sortBy]);

  const spotlightEvent = useMemo(
    () =>
      sortedEvents.find(
        (item) => item.seats_available > 0 && !isPastDate(item.date_time)
      ) ?? null,
    [sortedEvents]
  );

  const totalSeatsAvailable = events.reduce((acc, item) => acc + item.seats_available, 0);

  const activeFilterChips: Array<{ key: keyof EventSearchFilters; label: string }> = [
    ...(filters.name?.trim() ? [{ key: 'name' as const, label: `Name: ${filters.name}` }] : []),
    ...(filters.venue?.trim() ? [{ key: 'venue' as const, label: `Venue: ${filters.venue}` }] : []),
    ...(filters.category?.trim()
      ? [{ key: 'category' as const, label: `Category: ${filters.category}` }]
      : []),
    ...(filters.min_price?.trim()
      ? [{ key: 'min_price' as const, label: `Min ₹${filters.min_price}` }]
      : []),
    ...(filters.max_price?.trim()
      ? [{ key: 'max_price' as const, label: `Max ₹${filters.max_price}` }]
      : []),
  ];

  return (
    <section className="space-y-6">
      {/* Hero Banner with Spotlight */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-900 to-blue-800 p-7 text-white shadow-lg">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-amber-400/20 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Live Event Discovery
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Discover Upcoming Experiences
            </h1>
            <p className="mt-1 max-w-xl text-sm text-indigo-100/90">
              Filter by category, venue, date range, or budget and lock your seats atomically.
            </p>

            {spotlightEvent && (
              <div className="mt-4 inline-flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-sm">
                <span className="text-xs font-medium text-indigo-100">
                  Next up: <strong className="text-white">{spotlightEvent.name}</strong> ·{' '}
                  {formatCurrency(spotlightEvent.ticket_price)}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedEvent(spotlightEvent)}
                  className="cursor-pointer rounded-lg bg-amber-400 px-3 py-1 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                >
                  Quick Book
                </button>
              </div>
            )}
          </div>

          <div className="flex shrink-0 gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <p className="text-[11px] font-medium uppercase text-indigo-200">Events</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xl font-extrabold">
                <Calendar className="h-4 w-4 text-amber-300" />
                {events.length}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <p className="text-[11px] font-medium uppercase text-indigo-200">Open Seats</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xl font-extrabold">
                <Ticket className="h-4 w-4 text-emerald-300" />
                {totalSeatsAvailable}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Category Pills + Sort & Advanced Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Category filters">
          {CATEGORIES.map((cat) => {
            const active = (filters.category ?? '') === cat.value;
            return (
              <button
                key={cat.label}
                type="button"
                onClick={() => handleCategoryPick(cat.value)}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="Sort events"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="date_asc">Soonest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="seats_desc">Most Seats Available</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
            {showAdvanced ? 'Hide Filters' : 'Date & Price'}
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <input
              type="text"
              aria-label="Search by event name"
              placeholder="Search event name (e.g. Summit, Symphony)..."
              value={filters.name ?? ''}
              onChange={(e) => setFilters({ ...filters, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <div className="sm:col-span-4">
            <input
              type="text"
              aria-label="Filter by venue"
              placeholder="Filter by city or venue..."
              value={filters.venue ?? ''}
              onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <div className="flex gap-2 sm:col-span-3">
            <button
              type="submit"
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <Search className="h-4 w-4" />
              Search
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset filters"
              className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {showAdvanced && (
          <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Min Price (₹)</label>
              <input
                type="number"
                min={0}
                aria-label="Minimum price"
                placeholder="0"
                value={filters.min_price ?? ''}
                onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Max Price (₹)</label>
              <input
                type="number"
                min={0}
                aria-label="Maximum price"
                placeholder="5000"
                value={filters.max_price ?? ''}
                onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">From Date</label>
              <input
                type="datetime-local"
                aria-label="Start date"
                value={filters.start_date ?? ''}
                onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">To Date</label>
              <input
                type="datetime-local"
                aria-label="End date"
                value={filters.end_date ?? ''}
                onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>
        )}

        {activeFilterChips.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="text-xs font-medium text-slate-500">Active filters:</span>
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => clearSingleFilter(chip.key)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                {chip.label}
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        )}
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : sortedEvents.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">
            No upcoming events match your search.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your filters or picking another category.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-4 cursor-pointer rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            Show All Upcoming Events
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sortedEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onDetailsClick={(item) => setDetailEvent(item)}
              onBookClick={(item) => setSelectedEvent(item)}
            />
          ))}
        </div>
      )}

      {detailEvent && (
        <EventDetailModal
          event={detailEvent}
          onClose={() => setDetailEvent(null)}
          onBook={(item) => setSelectedEvent(item)}
        />
      )}

      {selectedEvent && (
        <BookModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      )}

      {issuedPass && (
        <TicketPassModal
          booking={issuedPass}
          onClose={() => setIssuedPass(null)}
        />
      )}
    </section>
  );
}
