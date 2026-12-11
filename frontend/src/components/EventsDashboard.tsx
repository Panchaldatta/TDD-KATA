import { FormEvent, useCallback, useEffect, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { bookingsApi, eventsApi } from '../api/client';
import type { EventItem, EventSearchFilters } from '../types';
import { BookModal } from './BookModal';
import { EventCard } from './EventCard';

interface EventsDashboardProps {
  onBooked: () => void;
}

const INITIAL_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  start_date: '',
  end_date: '',
  min_price: '',
  max_price: '',
};

export function EventsDashboard({ onBooked }: EventsDashboardProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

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

  function handleReset() {
    setFilters(INITIAL_FILTERS);
    void loadEvents(INITIAL_FILTERS);
  }

  async function handleConfirmBooking(eventId: number, tickets: number) {
    await bookingsApi.book(eventId, tickets);
    setBanner(`Successfully booked ${tickets} ticket(s)!`);
    await loadEvents(filters);
    onBooked();
  }

  return (
    <section className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">Upcoming Events</h1>
        <p className="mt-1 text-sm text-indigo-100">
          Browse live concerts, tech conferences, sports, and theatre shows near you.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            aria-label="Search by event name"
            placeholder="Search event name..."
            value={filters.name ?? ''}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <input
            type="text"
            aria-label="Filter by venue"
            placeholder="Filter by venue..."
            value={filters.venue ?? ''}
            onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <select
            aria-label="Filter by category"
            value={filters.category ?? ''}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="">All Categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              aria-label="Minimum price"
              placeholder="Min ₹"
              value={filters.min_price ?? ''}
              onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <input
              type="number"
              min={0}
              aria-label="Maximum price"
              placeholder="Max ₹"
              value={filters.max_price ?? ''}
              onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">From date</label>
            <input
              type="datetime-local"
              aria-label="Start date"
              value={filters.start_date ?? ''}
              onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">To date</label>
            <input
              type="datetime-local"
              aria-label="End date"
              value={filters.end_date ?? ''}
              onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <div className="flex items-end gap-2 lg:col-span-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              <Search className="h-4 w-4" />
              Search & Filter
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </form>

      {banner && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {banner}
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

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-medium text-slate-700">No upcoming events match your search.</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your filters or check back soon.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBookClick={(item) => {
                setBanner(null);
                setSelectedEvent(item);
              }}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </section>
  );
}
