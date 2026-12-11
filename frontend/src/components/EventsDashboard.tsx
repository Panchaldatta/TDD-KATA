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
import { getEventCoverImage, isPastDate } from '../utils/format';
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
      {/* 1. Turie tp-hero-4 Coral Hero (#FD4621 + #AE59EB/#CE5A8F glows + Cutout Layered Over -14deg Stage Frame + Convex Bottom Arch) */}
      <section className="relative overflow-hidden bg-[#FD4621] pb-16 pt-8 text-white lg:pb-24 lg:pt-12">
        {/* Turie .tp-hero-4-shadow (#AE59EB) & .tp-hero-4-shadow.two (#CE5A8F) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-[28%] h-96 w-96 rounded-full bg-[#AE59EB] opacity-75 blur-[160px]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-0 h-96 w-96 rounded-full bg-[#CE5A8F] opacity-65 blur-[160px]"
        />

        {/* Turie .tp-hero-4-shape Bottom-Left Subtle Arena/Stage Watermark Silhouette */}
        <svg
          aria-hidden="true"
          viewBox="0 0 640 280"
          fill="currentColor"
          className="pointer-events-none absolute bottom-0 left-0 h-52 w-[480px] text-[#071516] opacity-[0.12] sm:h-64 sm:w-[580px]"
        >
          <path d="M0,280 L0,190 L38,190 L38,130 L56,110 L74,130 L74,190 L108,190 L108,95 L130,60 L152,95 L152,190 L185,190 L185,115 C185,95 220,82 245,82 C270,82 305,95 305,115 L305,190 L345,190 L345,70 L372,28 L399,70 L399,190 L440,190 L440,138 L470,122 L500,138 L500,190 L560,190 L585,165 L610,190 L640,190 L640,280 Z" />
        </svg>

        {/* Turie .tp-hero-4-shape-2 Swinging Outline Ticket/Camera Crest */}
        <svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          fill="none"
          className="turie-swing pointer-events-none absolute left-[45%] top-14 hidden h-10 w-10 text-white/45 lg:block"
        >
          <rect
            x="6"
            y="12"
            width="36"
            height="24"
            rx="6"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <circle cx="24" cy="24" r="6" stroke="currentColor" strokeWidth="2.5" />
          <path d="M17 12L20 7H28L31 12" stroke="currentColor" strokeWidth="2.5" />
        </svg>

        {/* Turie .tp-hero-4-shape-3 Loop-de-Loop Dotted Path with Pin */}
        <svg
          aria-hidden="true"
          viewBox="0 0 540 220"
          fill="none"
          className="pointer-events-none absolute left-[34%] top-44 hidden h-48 w-[380px] text-white/35 lg:block"
        >
          <path
            d="M16,24 C85,105 140,155 182,112 C225,68 188,18 145,42 C102,66 135,152 245,148 C345,145 430,90 510,185"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <circle cx="510" cy="185" r="5" fill="currentColor" />
          <path d="M12,18 L34,12 L22,32 Z" fill="currentColor" />
        </svg>

        {/* Turie .tp-hero-4-shape-4 & .tp-hero-4-shape-5 Top-Right Floating Pill + Clouds */}
        <div
          aria-hidden="true"
          className="turie-float-x pointer-events-none absolute right-[7%] top-8 hidden items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-[11px] font-bold text-white backdrop-blur-md lg:flex"
        >
          <span className="h-2 w-2 rounded-full bg-[#FFA33B]" />
          {totalSeatsAvailable} Live Seats
        </div>
        <svg
          aria-hidden="true"
          viewBox="0 0 180 46"
          fill="currentColor"
          className="turie-float-y pointer-events-none absolute right-[19%] top-12 hidden h-9 w-36 text-white/75 xl:block"
        >
          <path d="M22,36 C11,36 4,30 4,23 C4,16 11,11 19,12 C23,5 32,2 41,5 C47,2 57,5 61,12 C69,11 76,17 75,24 C75,31 68,36 58,36 Z M105,30 C99,30 95,26 95,22 C95,18 100,14 106,15 C110,10 119,10 124,15 C129,14 134,18 134,22 C134,27 129,30 122,30 Z" />
        </svg>

        <div className="relative z-10 mx-auto grid max-w-7xl items-end gap-8 px-4 sm:px-6 lg:grid-cols-12">
          {/* Left Content (Turie col-xl-5 exact typography & single 60px pill search) */}
          <div className="space-y-5 pb-6 pt-4 lg:col-span-5 lg:pb-14 lg:pt-12">
            <span className="turie-script inline-block text-[32px] font-bold leading-none text-white">
              Welcome to EventPulse
            </span>
            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-6xl xl:text-[72px]">
              The live event
              <br />
              destinations
            </h1>
            <p className="max-w-md text-lg font-normal text-white/95 sm:text-[20px]">
              Unforgettable Live Experiences Crafted by Organisers.
            </p>

            {/* Turie .tp-hero-4-form 60px Search Pill */}
            <form onSubmit={handleSearch} className="max-w-[468px] space-y-3 pt-3">
              <div className="relative flex h-[60px] items-center rounded-full border border-white/25 bg-white/[0.06] pl-5 pr-[7px] backdrop-blur-sm transition focus-within:border-white/50 focus-within:bg-white/10">
                <Search className="mr-3 h-[17px] w-[17px] shrink-0 text-white" />
                <input
                  type="text"
                  aria-label="Search by event name"
                  placeholder="Search events or activities"
                  value={filters.name ?? ''}
                  onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                  className="h-full w-full bg-transparent text-[15px] font-normal text-white placeholder-white/95 focus:outline-none sm:text-base"
                />
                <button
                  type="submit"
                  className="h-[48px] shrink-0 cursor-pointer rounded-full bg-white px-6 text-sm font-bold text-[#071516] transition hover:bg-[#071516] hover:text-white"
                >
                  Search
                </button>
              </div>

              {/* Minimal Translucent Inline Controls */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <div className="relative flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1.5 backdrop-blur-sm">
                  <MapPin className="mr-1.5 h-3.5 w-3.5 text-white/85" />
                  <input
                    type="text"
                    aria-label="Filter by venue"
                    placeholder="City / venue"
                    value={filters.venue ?? ''}
                    onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                    className="w-28 bg-transparent text-xs font-medium text-white placeholder-white/85 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  aria-label="Toggle date and price filters"
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    showAdvanced
                      ? 'border-[#071516] bg-[#071516] text-white'
                      : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Date & Price
                </button>

                {spotlightEvent && (
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(spotlightEvent)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#071516]/25 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-[#071516]"
                  >
                    <span className="truncate max-w-[130px]">{spotlightEvent.name}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#FD4621]">
                      Quick Book
                    </span>
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Right Collage (Turie col-xl-7: Open Transparent Cutout IN FRONT of -14deg Stage Card + Tilted Rounded Tiles) */}
          <div className="relative hidden min-h-[470px] items-end justify-center lg:col-span-7 lg:flex">
            {/* Back-Right -14deg White-Bordered Stage Card (Turie .tp-hero-4-video) */}
            <div className="group absolute right-8 top-6 z-10 w-[290px] -rotate-[14deg] overflow-hidden rounded-[14px] border-[6px] border-white bg-[#071516] shadow-[0_24px_55px_rgba(7,21,22,0.3)] transition duration-500 hover:-rotate-6 xl:right-14 xl:w-[325px]">
              <img
                src="/images/hero-stage.jpg"
                alt="Live Stage Performance"
                className="h-[360px] w-full object-cover transition duration-500 group-hover:scale-105 xl:h-[402px]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071516]/65 via-transparent to-transparent" />
              <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#FD4621]" />
                {events.length} Live Events
              </div>
            </div>

            {/* Right-Edge Tilted Rounded Destination Tile #2 (Turie .tp-hero-4-thumb-2) */}
            <div className="absolute -right-2 top-36 z-10 w-36 rotate-[8deg] overflow-hidden rounded-[20px] shadow-2xl transition duration-500 hover:rotate-2 xl:-right-4 xl:w-44">
              <img
                src="/images/sports.jpg"
                alt="Stadium Sports Event"
                className="h-28 w-full object-cover xl:h-32"
              />
            </div>

            {/* Bottom-Right Tilted Rounded Spotlight Tile #3 (Turie .tp-hero-4-thumb-3) */}
            <div className="absolute bottom-2 right-4 z-10 w-40 -rotate-[12deg] overflow-hidden rounded-[22px] shadow-2xl transition duration-500 hover:-rotate-3 xl:right-10 xl:w-48">
              <img
                src={
                  spotlightEvent ? getEventCoverImage(spotlightEvent.category) : '/images/concert.jpg'
                }
                alt="Spotlight Event"
                className="h-28 w-full object-cover xl:h-32"
              />
            </div>

            {/* Foreground Transparent PNG Cutout Person (Turie .tp-hero-4-thumb-left — NO box or border!) */}
            <img
              src="/images/hero-cutout.png"
              alt="EventPulse fan holding smartphone and VIP concert pass"
              className="pointer-events-none relative z-20 -mb-6 -ml-24 h-[430px] w-auto select-none object-contain drop-shadow-[0_20px_30px_rgba(7,21,22,0.28)] xl:-mb-10 xl:-ml-28 xl:h-[485px]"
            />
          </div>
        </div>

        {/* Bottom Turie Smooth Convex White Arch (.tp-hero-4-bottom-shape) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -bottom-px left-0 z-30 h-9 w-full text-[#F7F9F9] sm:h-12"
        >
          <path
            fill="currentColor"
            d="M0,72 Q720,0 1440,72 L1440,72 L0,72 Z"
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
