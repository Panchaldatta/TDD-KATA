import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Compass,
  Flame,
  Music,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Theater,
  Trophy,
  X,
} from 'lucide-react';
import { bookingsApi, eventsApi } from '../api/client';
import type { BookingItem, EventItem, EventSearchFilters } from '../types';
import { formatCurrency, formatDateTime, getEventCoverImage, isPastDate } from '../utils/format';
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
  { value: '', label: 'All Events', Icon: Compass },
  { value: 'concert', label: 'Concerts', Icon: Music },
  { value: 'conference', label: 'Conferences', Icon: Sparkles },
  { value: 'sports', label: 'Sports', Icon: Trophy },
  { value: 'theatre', label: 'Theatre', Icon: Theater },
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

  const popularEvents = sortedEvents.slice(0, 3);
  const moreEvents = sortedEvents.slice(3);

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
    <section className="space-y-7">
      {/* Evenro 12_Home Dark Header + Search + Popular Overlap */}
      <div>
        <div className="relative -mx-4 -mt-8 rounded-b-[32px] bg-gradient-to-b from-[#222531] via-[#272B3A] to-[#2E3346] px-4 pb-32 pt-6 text-white sm:-mx-6 sm:px-6">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  aria-label="Search by event name"
                  placeholder="Find amazing events"
                  value={filters.name ?? ''}
                  onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                  className="w-full rounded-2xl bg-white/10 py-3 pl-11 pr-4 text-sm text-white placeholder-slate-300 backdrop-blur-sm transition focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
              </div>
              <div className="sm:w-56">
                <input
                  type="text"
                  aria-label="Filter by venue"
                  placeholder="Location or venue..."
                  value={filters.venue ?? ''}
                  onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                  className="w-full rounded-2xl bg-white/10 px-4 py-3 text-sm text-white placeholder-slate-300 backdrop-blur-sm transition focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="cursor-pointer rounded-2xl bg-[#FF6B00] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#E55F00]"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  aria-label="Toggle date and price filters"
                  className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl transition ${
                    showAdvanced
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
              </div>
            </div>
          </form>

          <div className="mt-6 flex items-center justify-between">
            <h1 className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
              Popular Events
              <Flame className="h-4 w-4 text-[#FF6B00]" />
            </h1>
            <button
              type="button"
              onClick={handleReset}
              className="cursor-pointer text-xs font-extrabold uppercase tracking-wider text-[#FF6B00] hover:underline"
            >
              View All ({events.length})
            </button>
          </div>
        </div>

        {/* Overlapping Popular Events Row (Exact 12_Home Visual Split) */}
        <div className="relative z-10 -mt-24">
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-72 animate-pulse rounded-[24px] bg-white shadow-md"
                />
              ))}
            </div>
          ) : popularEvents.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
              <p className="text-base font-bold text-[#1E202A]">
                No upcoming events match your search.
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing your filters or picking another category.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-4 cursor-pointer rounded-xl bg-[#FFF1E6] px-5 py-2 text-sm font-bold text-[#FF6B00] hover:bg-orange-100"
              >
                Show All Upcoming Events
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {popularEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onDetailsClick={(item) => setDetailEvent(item)}
                  onBookClick={(item) => setSelectedEvent(item)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Evenro 25_Filter Collapsible Panel */}
      {showAdvanced && (
        <form
          onSubmit={handleSearch}
          className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1E202A]">Filter</h2>
            <button
              type="button"
              onClick={() => setShowAdvanced(false)}
              className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Min Price (₹)</label>
              <input
                type="number"
                min={0}
                aria-label="Minimum price"
                placeholder="0"
                value={filters.min_price ?? ''}
                onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-[#F8F9FB] px-3 py-2 text-sm focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Max Price (₹)</label>
              <input
                type="number"
                min={0}
                aria-label="Maximum price"
                placeholder="5000"
                value={filters.max_price ?? ''}
                onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-[#F8F9FB] px-3 py-2 text-sm focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">From Date</label>
              <input
                type="datetime-local"
                aria-label="Start date"
                value={filters.start_date ?? ''}
                onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-[#F8F9FB] px-3 py-2 text-sm focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">To Date</label>
              <input
                type="datetime-local"
                aria-label="End date"
                value={filters.end_date ?? ''}
                onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-[#F8F9FB] px-3 py-2 text-sm focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FFF1E6] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#FF6B00] transition hover:bg-orange-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-[#222531] px-6 py-2.5 text-xs font-extrabold uppercase tracking-wide text-white transition hover:bg-[#14161E]"
            >
              Apply
            </button>
          </div>
        </form>
      )}

      {/* Choose By Category Section (Evenro 12_Home) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-[#1E202A]">Choose By Category</h2>
          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#FF6B00]" />
            <select
              aria-label="Sort events"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs font-bold text-[#1E202A] focus:border-[#FF6B00] focus:outline-none"
            >
              <option value="date_asc">Soonest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="seats_desc">Most Seats Available</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5" role="group" aria-label="Category filters">
          {CATEGORIES.map(({ value, label, Icon }) => {
            const active = (filters.category ?? '') === value;
            return (
              <button
                key={label}
                type="button"
                onClick={() => handleCategoryPick(value)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-xs font-bold shadow-sm transition ${
                  active
                    ? 'bg-[#FF6B00] text-white'
                    : 'bg-white text-[#1E202A] hover:bg-orange-50'
                }`}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full ${
                    active ? 'bg-white text-[#FF6B00]' : 'bg-[#FFF1E6] text-[#FF6B00]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {activeFilterChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Active filters:</span>
          {activeFilterChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => clearSingleFilter(chip.key)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FFF1E6] px-3 py-1 text-xs font-bold text-[#FF6B00] hover:bg-orange-100"
            >
              {chip.label}
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Compact Horizontal Event List (Evenro 12_Home Bottom Section) */}
      {moreEvents.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base font-extrabold text-[#1E202A]">More Upcoming Events</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {moreEvents.map((event) => {
              const soldOut = event.seats_available <= 0;
              const started = isPastDate(event.date_time);
              const disabled = soldOut || started;

              return (
                <article
                  key={event.id}
                  className="flex items-center justify-between gap-4 rounded-2xl bg-white p-3.5 shadow-[0_6px_20px_rgba(17,24,39,0.05)] transition hover:shadow-md"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <img
                      src={getEventCoverImage(event.category)}
                      alt={event.name}
                      className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-extrabold text-[#1E202A]">
                        {event.name}
                      </h3>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {formatDateTime(event.date_time)}{' '}
                        <span className="mx-1 text-[#FF6B00]">•</span> {event.venue}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-slate-400">
                        {soldOut ? 'Sold Out' : `${event.seats_available} seats available`}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-xs font-extrabold text-[#FF6B00]">
                      {formatCurrency(event.ticket_price)}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDetailEvent(event)}
                        className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => setSelectedEvent(event)}
                        className="cursor-pointer rounded-lg bg-[#222531] px-3 py-1 text-[11px] font-extrabold uppercase text-white hover:bg-[#14161E] disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        {started ? 'Started' : soldOut ? 'Sold Out' : 'Book'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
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
