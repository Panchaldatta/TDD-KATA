import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  CalendarCheck,
  Compass,
  Lock,
  MapPin,
  Music,
  Quote,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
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

const NUMBERED_FEATURES = [
  {
    index: '001',
    title: 'Instant Reservations',
    desc: 'Zero-lag atomic seat checkout guarantees every confirmed seat belongs solely to your booking.',
  },
  {
    index: '002',
    title: 'Digital Gate Passes',
    desc: 'Every purchase issues a perforated EventPulse Pass with booking code, pricing, and venue details.',
  },
  {
    index: '003',
    title: 'Seamless Cancellation',
    desc: 'Cancel anytime prior to event start with instant seat release back to live event inventory.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Aarav Mehta',
    role: 'Concert Enthusiast · Mumbai',
    initials: 'AM',
    quote:
      'Booked four front-row festival tickets in under ten seconds. The instant digital pass made stadium entry effortless.',
  },
  {
    name: 'Priya Nair',
    role: 'Tech Summit Attendee · Bengaluru',
    initials: 'PN',
    quote:
      'Clear seat counts, honest pricing with zero hidden steps, and instant cancellation when my flight changed.',
  },
  {
    name: 'Rohan Kapoor',
    role: 'Live Sports Fan · New Delhi',
    initials: 'RK',
    quote:
      'Cleanest event discovery workflow I have used. Filtering by venue and price range takes a single click.',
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

  const gridRef = useRef<HTMLElement | null>(null);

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

  function handleCityPick(city: string) {
    const next = { ...filters, venue: city };
    setFilters(next);
    void loadEvents(next);
    gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    <div className="w-full">
      {/* 1. Turie tp-hero-4 Coral Hero (#FD4621) + Dashed Route Curve + Tilted Collage + White Wave */}
      <section className="relative overflow-hidden bg-[#FD4621] pb-24 pt-10 text-white lg:pb-28 lg:pt-14">
        {/* Ambient Coral Glows & Subtle Dotted Path */}
        <div className="pointer-events-none absolute -left-24 top-8 h-80 w-80 rounded-full bg-white/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 top-4 h-96 w-96 rounded-full bg-[#071516]/20 blur-3xl" />
        <svg
          aria-hidden="true"
          viewBox="0 0 600 220"
          fill="none"
          className="pointer-events-none absolute right-12 top-16 hidden h-44 w-96 opacity-35 lg:block"
        >
          <path
            d="M10,180 C120,20 260,210 380,60 C460,-10 530,80 590,30"
            stroke="white"
            strokeWidth="2"
            strokeDasharray="6 8"
          />
        </svg>

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
          {/* Hero Left */}
          <div className="space-y-6 lg:col-span-6">
            <span className="turie-script inline-block text-3xl text-white sm:text-[34px]">
              Welcome to EventPulse
            </span>
            <h1 className="text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-[62px]">
              The live event destinations
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-white/90 sm:text-lg">
              Unforgettable Live Experiences Crafted by Top Organisers.
            </p>

            {/* Turie h-[60px] Glass Pill Search Form */}
            <form onSubmit={handleSearch} className="max-w-xl space-y-3 pt-1">
              <div className="flex flex-col gap-2.5 sm:h-[60px] sm:flex-row sm:items-center sm:rounded-full sm:border sm:border-white/30 sm:bg-white/12 sm:p-1.5 sm:backdrop-blur-md">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-white/85" />
                  <input
                    type="text"
                    aria-label="Search by event name"
                    placeholder="Search events or activities..."
                    value={filters.name ?? ''}
                    onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                    className="w-full rounded-full border border-white/30 bg-white/15 py-3 pl-11 pr-4 text-sm font-medium text-white placeholder-white/85 focus:outline-none sm:border-0 sm:bg-transparent"
                  />
                </div>
                <div className="sm:w-40 sm:border-l sm:border-white/25 sm:pl-2">
                  <input
                    type="text"
                    aria-label="Filter by venue"
                    placeholder="City / venue"
                    value={filters.venue ?? ''}
                    onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                    className="w-full rounded-full border border-white/30 bg-white/15 px-4 py-3 text-sm font-medium text-white placeholder-white/85 focus:outline-none sm:border-0 sm:bg-transparent sm:px-2"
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
                        : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                  </button>
                  <button
                    type="submit"
                    className="h-11 flex-1 cursor-pointer rounded-full bg-white px-7 text-sm font-extrabold text-[#071516] shadow-md transition hover:bg-[#071516] hover:text-white sm:flex-none"
                  >
                    Search
                  </button>
                </div>
              </div>

              {spotlightEvent && (
                <div className="inline-flex flex-wrap items-center gap-3 rounded-full bg-[#071516]/20 px-4 py-2 text-xs backdrop-blur-sm">
                  <span className="text-white/95">
                    Spotlight: <strong className="font-bold text-white">{spotlightEvent.name}</strong> ·{' '}
                    {formatCurrency(spotlightEvent.ticket_price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(spotlightEvent)}
                    className="cursor-pointer rounded-full bg-white px-3.5 py-1 text-[11px] font-extrabold text-[#FD4621] transition hover:bg-[#071516] hover:text-white"
                  >
                    Quick Book
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Hero Right: Authentic Turie -rotate-6 Framed Vertical Card + Layered Collage */}
          <div className="relative hidden items-center justify-center lg:col-span-6 lg:flex">
            <div className="relative flex items-center gap-6">
              <div className="w-64 -rotate-6 overflow-hidden rounded-[26px] border-[7px] border-white bg-white text-[#071516] shadow-2xl transition duration-500 hover:rotate-0">
                <img
                  src="/images/concert.jpg"
                  alt="Concerts"
                  className="h-72 w-full object-cover"
                />
                <div className="flex items-center justify-between px-4 py-3.5">
                  <div>
                    <p className="text-sm font-extrabold">{events.length} Live Events</p>
                    <p className="text-[11px] font-medium text-[#5F556A]">Verified Organisers</p>
                  </div>
                  <span className="rounded-full bg-[#FD4621] px-3 py-1 text-[11px] font-bold text-white">
                    Live
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-5">
                <div className="w-56 rotate-3 overflow-hidden rounded-[22px] border-[6px] border-white bg-white text-[#071516] shadow-2xl transition duration-500 hover:rotate-0">
                  <img
                    src="/images/sports.jpg"
                    alt="Sports Arena"
                    className="h-40 w-full object-cover"
                  />
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <p className="text-xs font-extrabold">{totalSeatsAvailable} Open Seats</p>
                    <span className="text-[11px] font-bold text-[#FD4621]">Instant Pass</span>
                  </div>
                </div>
                <div className="w-52 -translate-x-4 -rotate-2 overflow-hidden rounded-[22px] border-[6px] border-white bg-white text-[#071516] shadow-xl transition duration-500 hover:rotate-0">
                  <img
                    src={
                      spotlightEvent ? getEventCoverImage(spotlightEvent.category) : '/images/theatre.jpg'
                    }
                    alt="Stage Spotlight"
                    className="h-32 w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Turie Smooth Curved White Wave */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -bottom-px left-0 h-12 w-full text-[#F7F9F9] sm:h-16"
        >
          <path
            fill="currentColor"
            d="M0,56 C380,4 1060,92 1440,26 L1440,80 L0,80 Z"
          />
        </svg>
      </section>

      {/* Collapsible Date & Price Filter Drawer */}
      {showAdvanced && (
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
          <form
            onSubmit={handleSearch}
            className="rounded-2xl border border-[#071516]/10 bg-white p-6 turie-card-shadow"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#071516]">Filter by Date & Price</h2>
              <button
                type="button"
                onClick={() => setShowAdvanced(false)}
                className="cursor-pointer rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#071516]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#5F556A]">Min Price (₹)</label>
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
                <label className="mb-1 block text-xs font-bold text-[#5F556A]">Max Price (₹)</label>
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
                <label className="mb-1 block text-xs font-bold text-[#5F556A]">From Date</label>
                <input
                  type="datetime-local"
                  aria-label="Start date"
                  value={filters.start_date ?? ''}
                  onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9F9] px-3 py-2 text-sm focus:border-[#FD4621] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#5F556A]">To Date</label>
                <input
                  type="datetime-local"
                  aria-label="End date"
                  value={filters.end_date ?? ''}
                  onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9F9] px-3 py-2 text-sm focus:border-[#FD4621] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#FD4621]/30 bg-[#FD4621]/10 px-5 py-2 text-xs font-bold text-[#FD4621] transition hover:bg-[#FD4621] hover:text-white"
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
        </div>
      )}

      {/* 2. Turie tp-destination-area: Category Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="turie-script text-2xl text-[#FD4621] sm:text-3xl">
            Wonderful experiences for you
          </span>
          <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-[#071516] sm:text-4xl">
            Discover events by category
          </h2>
          <p className="mt-2.5 text-sm text-[#5F556A]">
            Explore sold-out stadiums, intimate acoustic nights, technical summits, and live stage arts.
          </p>
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => handleCategoryPick('')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition ${
                (filters.category ?? '') === ''
                  ? 'bg-[#071516] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-[#071516] hover:border-[#FD4621] hover:text-[#FD4621]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              All Events
            </button>
          </div>
        </div>

        <div
          className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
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
                className={`group relative h-64 cursor-pointer overflow-hidden rounded-[22px] text-left shadow-md transition-all duration-300 ${
                  active ? 'ring-4 ring-[#FD4621] ring-offset-2' : 'hover:-translate-y-1.5 hover:shadow-xl'
                }`}
              >
                <img
                  src={image}
                  alt={label}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071516]/90 via-[#071516]/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-5 text-white">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-white/85">
                      <Icon className="h-3.5 w-3.5 text-[#FFA33B]" />
                      {subtitle}
                    </p>
                    <p className="mt-0.5 text-xl font-extrabold">{label}</p>
                  </div>
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-300 group-hover:translate-x-0.5 ${
                      active
                        ? 'bg-[#FD4621] text-white'
                        : 'bg-white text-[#071516] group-hover:bg-[#FD4621] group-hover:text-white'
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

      {/* 3. Turie tp-about-5: Asymmetric Who We Are + 100% Atomic Lock Overlay + 3 Service Stack */}
      <section className="bg-white py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
          <div className="relative lg:col-span-6">
            <span className="turie-script text-2xl text-[#FD4621]">Who we are</span>
            <h2 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight text-[#071516] sm:text-4xl">
              Live ticketing engineered for stress-free booking
            </h2>

            <div className="relative mt-7 grid grid-cols-12 items-end gap-4">
              {/* Coral Guarantee Card overlapping Photo */}
              <div className="col-span-12 rounded-3xl bg-[#FD4621] p-7 text-white shadow-xl sm:col-span-6">
                <span className="text-[11px] font-bold uppercase tracking-widest text-white/85">
                  Book With Confidence
                </span>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-5xl font-extrabold tracking-tight">100</span>
                  <span className="text-2xl font-bold">%</span>
                </div>
                <p className="mt-1 text-lg font-extrabold">Atomic Seat Lock</p>
                <p className="mt-2 text-xs leading-relaxed text-white/90">
                  Every checkout locks inventory inside a single ACID transaction, eliminating double-booking completely.
                </p>
              </div>

              <div className="col-span-12 overflow-hidden rounded-3xl border-4 border-[#F7F9F9] shadow-lg sm:col-span-6">
                <img
                  src="/images/conference.jpg"
                  alt="Tech Conference Audience"
                  className="h-56 w-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div>
              <span className="turie-script text-2xl text-[#FD4621]">What we offer</span>
              <h3 className="mt-1 text-2xl font-extrabold text-[#071516] sm:text-3xl">
                Built around instant passes and real seat control
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5F556A]">
                From discovery to entry gate, EventPulse gives fans transparent seat counts, instant digital tickets, and clean self-service refunds before doors open.
              </p>
            </div>

            <div className="space-y-4">
              {[
                {
                  Icon: Lock,
                  title: 'Atomic Seat Inventory',
                  text: 'Concurrent checkout validation prevents overselling down to the final seat.',
                },
                {
                  Icon: CalendarCheck,
                  title: 'Instant Perforated Digital Passes',
                  text: 'View and print your unique booking code and QR verification pass immediately.',
                },
                {
                  Icon: ShieldCheck,
                  title: 'Pre-Showtime Cancellation',
                  text: 'Cancel confirmed bookings before event start time and seats return automatically.',
                },
              ].map(({ Icon, title, text }) => (
                <div
                  key={title}
                  className="group flex items-start gap-4 rounded-2xl border border-[#071516]/8 bg-[#F7F9F9] p-4 transition hover:border-[#FD4621]/30 hover:bg-white hover:shadow-md"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#FD4621] shadow-sm transition group-hover:bg-[#FD4621] group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-[#071516]">{title}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#5F556A]">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Turie tp-feature-area: Numbered [001] [002] [003] Strip */}
      <section className="bg-[#F2F5F5] py-12">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:grid-cols-3 sm:px-6">
          {NUMBERED_FEATURES.map((item) => (
            <div
              key={item.index}
              className="rounded-2xl border border-[#071516]/8 bg-white p-6 turie-card-shadow transition hover:-translate-y-1 hover:shadow-lg"
            >
              <span className="font-mono text-xs font-extrabold tracking-widest text-[#FD4621]">
                [ {item.index} ]
              </span>
              <h3 className="mt-2.5 text-base font-extrabold uppercase tracking-tight text-[#071516]">
                {item.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#5F556A]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Turie tp-tour-area: Live Event Listings Grid */}
      <section ref={gridRef} id="events-grid" className="mx-auto max-w-7xl space-y-7 px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="turie-script text-2xl text-[#FD4621]">Live schedule</span>
            <h2 className="mt-0.5 text-3xl font-extrabold tracking-tight text-[#071516] sm:text-4xl">
              Upcoming Events ({sortedEvents.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => clearSingleFilter(chip.key)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FD4621]/10 px-3.5 py-1.5 text-xs font-bold text-[#FD4621] transition hover:bg-[#FD4621] hover:text-white"
              >
                {chip.label}
                <X className="h-3 w-3" />
              </button>
            ))}

            {activeFilterChips.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="cursor-pointer rounded-full border border-[#071516]/15 bg-white px-4 py-2 text-xs font-bold text-[#071516] transition hover:border-[#FD4621] hover:text-[#FD4621]"
              >
                View All Events
              </button>
            )}

            <div className="relative flex items-center">
              <ArrowUpDown className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-[#FD4621]" />
              <select
                aria-label="Sort events"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="cursor-pointer rounded-full border border-slate-200 bg-white py-2 pl-9 pr-4 text-xs font-bold text-[#071516] focus:border-[#FD4621] focus:outline-none"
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
                className="h-84 animate-pulse rounded-2xl bg-white turie-card-shadow"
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

      {/* 6. Turie tp-testimonial-4: Attendee Reviews */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <span className="turie-script text-2xl text-[#FD4621]">What guests say</span>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-[#071516] sm:text-4xl">
              Our Guest Testimonials
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((review) => (
              <article
                key={review.name}
                className="relative flex flex-col justify-between rounded-2xl border border-[#071516]/8 bg-[#F7F9F9] p-6 transition hover:-translate-y-1 hover:bg-white hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-[#FFA33B]" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FD4621] text-white shadow-sm">
                      <Quote className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#071516]">
                    "{review.quote}"
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-[#071516]/8 pt-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#071516] text-xs font-bold text-white">
                    {review.initials}
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#071516]">{review.name}</p>
                    <p className="text-xs text-[#5F556A]">{review.role}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Turie tp-destination-city-area: Asymmetric City / Venue Mosaic */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="turie-script text-2xl text-[#FD4621]">Explore by destination</span>
            <h2 className="mt-0.5 text-3xl font-extrabold tracking-tight text-[#071516] sm:text-4xl">
              Popular Event Cities & Venues
            </h2>
          </div>
          <p className="text-xs font-medium text-[#5F556A]">
            Click any city tile to filter live shows by venue
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left Tall Feature Tile */}
          <button
            type="button"
            onClick={() => handleCityPick('Mumbai')}
            className="group relative min-h-[340px] cursor-pointer overflow-hidden rounded-3xl text-left shadow-md lg:col-span-6"
          >
            <img
              src="/images/concert.jpg"
              alt="Mumbai Live Arenas"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071516]/85 via-[#071516]/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-7 text-white">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFA33B]">
                  <MapPin className="h-3.5 w-3.5" />
                  Arenas & Festivals
                </p>
                <p className="mt-1 text-2xl font-extrabold">Mumbai</p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#071516] transition group-hover:bg-[#FD4621] group-hover:text-white">
                <ArrowRight className="h-5 w-5" />
              </span>
            </div>
          </button>

          {/* Right 2+1 Asymmetric Tiles */}
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-6">
            <button
              type="button"
              onClick={() => handleCityPick('Bengaluru')}
              className="group relative h-44 cursor-pointer overflow-hidden rounded-3xl text-left shadow-md"
            >
              <img
                src="/images/conference.jpg"
                alt="Bengaluru Tech Hubs"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071516]/85 via-[#071516]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-5 text-white">
                <div>
                  <p className="text-[11px] font-bold text-[#FFA33B]">Tech & Design</p>
                  <p className="text-lg font-extrabold">Bengaluru</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#071516] transition group-hover:bg-[#FD4621] group-hover:text-white">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleCityPick('Delhi')}
              className="group relative h-44 cursor-pointer overflow-hidden rounded-3xl text-left shadow-md"
            >
              <img
                src="/images/sports.jpg"
                alt="New Delhi Stadiums"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071516]/85 via-[#071516]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-5 text-white">
                <div>
                  <p className="text-[11px] font-bold text-[#FFA33B]">Stadium Series</p>
                  <p className="text-lg font-extrabold">New Delhi</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#071516] transition group-hover:bg-[#FD4621] group-hover:text-white">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleCityPick('Hall')}
              className="group relative h-44 cursor-pointer overflow-hidden rounded-3xl text-left shadow-md sm:col-span-2"
            >
              <img
                src="/images/theatre.jpg"
                alt="Grand Stage Halls"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071516]/85 via-[#071516]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-5 text-white">
                <div>
                  <p className="text-[11px] font-bold text-[#FFA33B]">Theatre & Cultural Halls</p>
                  <p className="text-lg font-extrabold">All Symphony & Stage Halls</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#071516] transition group-hover:bg-[#FD4621] group-hover:text-white">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </button>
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
