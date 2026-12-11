import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  CalendarCheck,
  Compass,
  Music,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Theater,
  Trophy,
  X,
} from 'lucide-react';
import { bookingsApi, eventsApi } from '../api/client';
import type { BookingItem, EventItem, EventSearchFilters } from '../types';
import { formatCurrency, getEventCoverImage, isPastDate } from '../utils/format';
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

const CATEGORY_CARDS = [
  {
    value: 'concert',
    label: 'Concerts',
    subtitle: 'Live Music & Festivals',
    image: '/images/concert.jpg',
    Icon: Music,
  },
  {
    value: 'conference',
    label: 'Conferences',
    subtitle: 'Tech & Design Summits',
    image: '/images/conference.jpg',
    Icon: Sparkles,
  },
  {
    value: 'sports',
    label: 'Sports',
    subtitle: 'Stadium Matches',
    image: '/images/sports.jpg',
    Icon: Trophy,
  },
  {
    value: 'theatre',
    label: 'Theatre',
    subtitle: 'Plays & Stage Arts',
    image: '/images/theatre.jpg',
    Icon: Theater,
  },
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
    <div className="space-y-14">
      {/* 1. Turie index-4 Coral Hero (#FD4621) + Curved Wave + Floating Collage */}
      <section className="relative -mx-4 -mt-8 overflow-hidden bg-[#FD4621] px-4 pb-20 pt-10 text-white sm:-mx-6 sm:px-6 lg:pt-14">
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-0 h-80 w-80 rounded-full bg-[#071516]/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-12">
          {/* Left Hero Column */}
          <div className="space-y-5 lg:col-span-6">
            <span className="turie-script inline-block text-2xl text-white/95 sm:text-3xl">
              Welcome to EventPulse
            </span>
            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[56px]">
              The live event destinations
            </h1>
            <p className="max-w-lg text-base text-white/90 sm:text-lg">
              Unforgettable Live Experiences Crafted by Top Organisers.
            </p>

            {/* Turie Pill Search Form */}
            <form onSubmit={handleSearch} className="max-w-xl space-y-3 pt-1">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:rounded-full sm:border sm:border-white/25 sm:bg-white/10 sm:p-1.5 sm:backdrop-blur-md">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-white/80" />
                  <input
                    type="text"
                    aria-label="Search by event name"
                    placeholder="Search events or activities..."
                    value={filters.name ?? ''}
                    onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                    className="w-full rounded-full border border-white/25 bg-white/10 py-3 pl-11 pr-4 text-sm text-white placeholder-white/80 focus:outline-none sm:border-0 sm:bg-transparent"
                  />
                </div>
                <div className="sm:w-40 sm:border-l sm:border-white/20 sm:pl-2">
                  <input
                    type="text"
                    aria-label="Filter by venue"
                    placeholder="City / venue"
                    value={filters.venue ?? ''}
                    onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                    className="w-full rounded-full border border-white/25 bg-white/10 px-4 py-3 text-sm text-white placeholder-white/80 focus:outline-none sm:border-0 sm:bg-transparent sm:px-2"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((v) => !v)}
                    aria-label="Toggle date and price filters"
                    className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition ${
                      showAdvanced
                        ? 'bg-[#071516] text-white'
                        : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                  </button>
                  <button
                    type="submit"
                    className="h-11 flex-1 cursor-pointer rounded-full bg-white px-6 text-sm font-bold text-[#071516] shadow-sm transition hover:bg-[#071516] hover:text-white sm:flex-none"
                  >
                    Search
                  </button>
                </div>
              </div>

              {spotlightEvent && (
                <div className="inline-flex flex-wrap items-center gap-3 rounded-full bg-black/15 px-4 py-2 text-xs backdrop-blur-sm">
                  <span className="text-white/90">
                    Next up: <strong className="text-white">{spotlightEvent.name}</strong> ·{' '}
                    {formatCurrency(spotlightEvent.ticket_price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(spotlightEvent)}
                    className="cursor-pointer rounded-full bg-white px-3 py-0.5 text-[11px] font-bold text-[#FD4621] transition hover:bg-[#071516] hover:text-white"
                  >
                    Quick Book
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Right Column: Turie Layered Photo Collage */}
          <div className="relative hidden items-center justify-center lg:col-span-6 lg:flex">
            <div className="relative flex items-center gap-5">
              <div className="w-64 -rotate-3 overflow-hidden rounded-2xl border-[6px] border-white bg-white text-[#071516] shadow-2xl transition duration-300 hover:rotate-0">
                <img
                  src="/images/concert.jpg"
                  alt="Concerts"
                  className="h-60 w-full object-cover"
                />
                <div className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-xs font-bold">{events.length} Live Events</p>
                    <p className="text-[11px] text-[#5F556A]">Ready to book</p>
                  </div>
                  <span className="rounded-full bg-[#FD4621] px-2.5 py-1 text-[11px] font-bold text-white">
                    Live
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div className="w-52 rotate-3 overflow-hidden rounded-2xl border-[5px] border-white bg-white text-[#071516] shadow-2xl transition duration-300 hover:rotate-0">
                  <img
                    src="/images/sports.jpg"
                    alt="Sports Arena"
                    className="h-36 w-full object-cover"
                  />
                  <div className="px-3.5 py-2.5">
                    <p className="text-xs font-bold">{totalSeatsAvailable} Open Seats</p>
                    <p className="text-[11px] text-[#FD4621] font-semibold">Instant Pass</p>
                  </div>
                </div>
                <div className="w-48 -translate-x-4 -rotate-2 overflow-hidden rounded-2xl border-[5px] border-white bg-white text-[#071516] shadow-xl">
                  <img
                    src={spotlightEvent ? getEventCoverImage(spotlightEvent.category) : '/images/theatre.jpg'}
                    alt="Theatre Spotlight"
                    className="h-28 w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Smooth Curved Wave */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 70"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -bottom-px left-0 h-10 w-full text-[#F7F9F9] sm:h-14"
        >
          <path
            fill="currentColor"
            d="M0,48 C360,0 1080,80 1440,24 L1440,70 L0,70 Z"
          />
        </svg>
      </section>

      {/* Collapsible Date & Price Filter Panel */}
      {showAdvanced && (
        <form
          onSubmit={handleSearch}
          className="rounded-2xl border border-[#071516]/10 bg-white p-5 turie-card-shadow"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#071516]">Filter by Date & Price</h2>
            <button
              type="button"
              onClick={() => setShowAdvanced(false)}
              className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-[#071516]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F556A]">Min Price (₹)</label>
              <input
                type="number"
                min={0}
                aria-label="Minimum price"
                placeholder="0"
                value={filters.min_price ?? ''}
                onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9F9] px-3 py-2 text-sm focus:border-[#FD4621] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F556A]">Max Price (₹)</label>
              <input
                type="number"
                min={0}
                aria-label="Maximum price"
                placeholder="5000"
                value={filters.max_price ?? ''}
                onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9F9] px-3 py-2 text-sm focus:border-[#FD4621] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F556A]">From Date</label>
              <input
                type="datetime-local"
                aria-label="Start date"
                value={filters.start_date ?? ''}
                onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9F9] px-3 py-2 text-sm focus:border-[#FD4621] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F556A]">To Date</label>
              <input
                type="datetime-local"
                aria-label="End date"
                value={filters.end_date ?? ''}
                onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9F9] px-3 py-2 text-sm focus:border-[#FD4621] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#FD4621]/25 bg-[#FD4621]/10 px-5 py-2 text-xs font-bold text-[#FD4621] transition hover:bg-[#FD4621] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-full bg-[#071516] px-6 py-2 text-xs font-bold text-white transition hover:bg-[#FD4621]"
            >
              Apply Filters
            </button>
          </div>
        </form>
      )}

      {/* 2. Turie "Discover events by category" Section */}
      <section className="space-y-6">
        <div className="text-center">
          <span className="turie-script text-xl text-[#FD4621]">
            Wonderful experiences for you
          </span>
          <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#071516]">
            Discover events by category
          </h2>
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => handleCategoryPick('')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition ${
                (filters.category ?? '') === ''
                  ? 'bg-[#071516] text-white shadow'
                  : 'border border-slate-200 bg-white text-[#071516] hover:border-[#FD4621] hover:text-[#FD4621]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              All Events
            </button>
          </div>
        </div>

        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          role="group"
          aria-label="Category filters"
        >
          {CATEGORY_CARDS.map(({ value, label, subtitle, image, Icon }) => {
            const active = (filters.category ?? '') === value;
            return (
              <button
                key={value}
                type="button"
                aria-label={label}
                onClick={() => handleCategoryPick(value)}
                className={`group relative h-52 cursor-pointer overflow-hidden rounded-2xl text-left shadow-md transition-all duration-300 ${
                  active ? 'ring-4 ring-[#FD4621] ring-offset-2' : 'hover:-translate-y-1 hover:shadow-xl'
                }`}
              >
                <img
                  src={image}
                  alt={label}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071516]/85 via-[#071516]/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-4 text-white">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-white/80">
                      <Icon className="h-3.5 w-3.5 text-[#FFA33B]" />
                      {subtitle}
                    </p>
                    <p className="mt-0.5 text-lg font-bold">{label}</p>
                  </div>
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5 ${
                      active
                        ? 'bg-[#FD4621] text-white'
                        : 'bg-white/20 text-white backdrop-blur-sm group-hover:bg-[#FD4621]'
                    }`}
                  >
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Turie Featured Event Listings Section */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="turie-script text-lg text-[#FD4621]">Live schedule</span>
            <h2 className="text-2xl font-bold tracking-tight text-[#071516] sm:text-3xl">
              Upcoming Events ({sortedEvents.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => clearSingleFilter(chip.key)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FD4621]/10 px-3 py-1.5 text-xs font-bold text-[#FD4621] hover:bg-[#FD4621] hover:text-white"
              >
                {chip.label}
                <X className="h-3 w-3" />
              </button>
            ))}

            <div className="relative flex items-center">
              <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#FD4621]" />
              <select
                aria-label="Sort events"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="cursor-pointer rounded-full border border-slate-200 bg-white py-2 pl-8 pr-4 text-xs font-bold text-[#071516] focus:border-[#FD4621] focus:outline-none"
              >
                <option value="date_asc">Soonest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="seats_desc">Most Seats Available</option>
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl bg-white turie-card-shadow"
              />
            ))}
          </div>
        ) : sortedEvents.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-base font-bold text-[#071516]">
              No upcoming events match your search.
            </p>
            <p className="mt-1 text-sm text-[#5F556A]">
              Try clearing your filters or picking another category.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 cursor-pointer rounded-full bg-[#FD4621] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#E52700]"
            >
              Show All Upcoming Events
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
      </section>

      {/* 4. Turie About / Highlight Banner Strip */}
      <section className="grid gap-6 rounded-3xl bg-white p-6 turie-card-shadow lg:grid-cols-12 lg:p-8">
        <div className="relative overflow-hidden rounded-2xl bg-[#FD4621] p-7 text-white lg:col-span-5">
          <span className="text-xs font-bold uppercase tracking-wider text-white/80">
            Book With Confidence
          </span>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-5xl font-extrabold">100</span>
            <span className="text-2xl font-bold">%</span>
          </div>
          <p className="mt-1 text-lg font-bold">Atomic Seat Protection</p>
          <p className="mt-2 text-xs leading-relaxed text-white/85">
            Every ticket reservation locks inventory inside a single database transaction —
            preventing overbooking and snapshotting your exact price at checkout.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7 lg:items-center">
          <div className="rounded-2xl bg-[#F7F9F9] p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FD4621]/10 text-[#FD4621]">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-[#071516]">
              Instant Digital Passes
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5F556A]">
              Receive your perforated EventPulse Pass with unique booking reference and
              scannable barcode immediately upon confirmation.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F7F9F9] p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-[#071516]">
              Pre-Showtime Cancellation
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5F556A]">
              Plans changed? Cancel confirmed tickets anytime before the event starts and
              seats automatically return to live availability.
            </p>
          </div>
        </div>
      </section>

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
    </div>
  );
}
