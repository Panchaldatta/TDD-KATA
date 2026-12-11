import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Flame,
  Lock,
  MapPin,
  Music,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Theater,
  Ticket,
  Trophy,
  X,
} from 'lucide-react';
import { bookingsApi, eventsApi } from '../api/client';
import type { BookingItem, EventItem, EventSearchFilters } from '../types';
import { formatCurrency, formatDateTime, getEventCoverImage, isPastDate } from '../utils/format';
import { useReveal } from '../utils/useReveal';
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

const HERO_SLIDES = [
  {
    badge: '01 / 03 · Concerts & Festivals',
    eyebrow: 'District Spotlight',
    headline: 'Live nights built for the front row.',
    description:
      'Headlining concerts, open-air festivals, and electric acoustics with instant QR gate passes.',
    image: '/images/concert.jpg',
    category: 'concert',
  },
  {
    badge: '02 / 03 · Stadium Sports',
    eyebrow: 'Matchday Energy',
    headline: 'Championship clashes under stadium lights.',
    description:
      'Pick exact seat blocks for packed cricket, football, and floodlit derby evenings.',
    image: '/images/sports.jpg',
    category: 'sports',
  },
  {
    badge: '03 / 03 · Summits & Stage',
    eyebrow: 'Culture & Tech',
    headline: 'Stage theatre & AI keynotes across cities.',
    description:
      'From intimate playhouses to packed auditoriums — book with zero platform surcharges.',
    image: '/images/theatre.jpg',
    category: 'theatre',
  },
];

const CITIES_OUT = [
  {
    city: 'Mumbai',
    venues: 'Prithvi Theatre · Wankhede Stadium',
    image: '/images/theatre.jpg',
    tag: 'Live Music & Plays',
  },
  {
    city: 'Bengaluru',
    venues: 'BIEC Convention Centre',
    image: '/images/conference.jpg',
    tag: 'AI & Design Summits',
  },
  {
    city: 'New Delhi',
    venues: 'Jawaharlal Nehru Stadium',
    image: '/images/concert.jpg',
    tag: 'Mega Arena Tours',
  },
  {
    city: 'Hyderabad',
    venues: 'HITEX Exhibition Center',
    image: '/images/sports.jpg',
    tag: 'Tech & Nightlife',
  },
];

const DISTRICT_PROMISES = [
  {
    index: '01',
    title: 'Zero Platform Fee',
    desc: 'Direct box-office ticket prices with complete transparency and zero hidden checkout charges.',
    Icon: Ticket,
  },
  {
    index: '02',
    title: 'Atomic Seat Lock',
    desc: 'Single-transaction seat locks ensure your chosen seats cannot be double-booked at checkout.',
    Icon: Lock,
  },
  {
    index: '03',
    title: 'Instant Gate Pass',
    desc: 'Receive a scannable EventPulse Digital Pass immediately, with free cancellation before showtime.',
    Icon: ShieldCheck,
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
  const [heroSlide, setHeroSlide] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);

  const gridRef = useRef<HTMLElement | null>(null);
  const categoriesReveal = useReveal();
  const eventsReveal = useReveal();
  const citiesReveal = useReveal();

  useEffect(() => {
    if (heroPaused) return;
    const timer = window.setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [heroPaused]);

  const activeSlide = HERO_SLIDES[heroSlide];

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
    <div className="w-full bg-[#09090D] text-white">
      {/* 1. District Spotlight Stage Carousel + Search Command */}
      <section
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative overflow-hidden border-b border-white/[0.07] bg-[#0B0A12] py-10 lg:py-14"
      >
        {/* Cosmic District Violet Ambient Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#7C3AED]/25 blur-[150px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 h-[420px] w-[420px] rounded-full bg-[#A855F7]/20 blur-[160px]"
        />

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          {/* Left: District Editorial Spotlight + Search Pill */}
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/40 bg-[#7C3AED]/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#C4B5FD]">
                <Sparkles className="h-3.5 w-3.5" />
                {activeSlide.eyebrow}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-slate-300">
                <CalendarCheck className="h-3.5 w-3.5 text-emerald-400" />
                {totalSeatsAvailable} Live Seats Ready
              </span>
            </div>

            <div key={heroSlide} className="turie-slide-text space-y-3">
              <h1 className="max-w-xl text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[54px]">
                {activeSlide.headline}
              </h1>
              <p className="max-w-lg text-base text-slate-400">
                {activeSlide.description}
              </p>
            </div>

            {/* District Frosted Search Pill */}
            <form
              onSubmit={handleSearch}
              className="flex w-full max-w-xl items-center gap-2 rounded-full border border-white/15 bg-[#14131D]/90 p-1.5 pl-4 shadow-2xl backdrop-blur-xl focus-within:border-[#8B5CF6]"
            >
              <Search className="h-4 w-4 shrink-0 text-[#A78BFA]" />
              <input
                type="text"
                aria-label="Search events by name"
                value={filters.name ?? ''}
                onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                placeholder="Search concerts, comedy, venues or cities..."
                className="w-full bg-transparent py-2 text-sm text-white placeholder-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowAdvanced((s) => !s)}
                aria-label="Toggle advanced filters"
                className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition ${
                  showAdvanced
                    ? 'bg-[#7C3AED] text-white'
                    : 'bg-white/[0.06] text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
              <button
                type="submit"
                className="turie-btn-primary inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#7C3AED] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6D28D9]"
              >
                Search
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            {/* Spotlight Carousel Pager */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] p-1">
                <button
                  type="button"
                  onClick={() =>
                    setHeroSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                  }
                  aria-label="Previous spotlight slide"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-1.5 px-1.5">
                  {HERO_SLIDES.map((s, idx) => (
                    <button
                      key={s.badge}
                      type="button"
                      onClick={() => setHeroSlide(idx)}
                      aria-label={`Spotlight slide ${idx + 1}`}
                      className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                        idx === heroSlide ? 'w-6 bg-[#8B5CF6]' : 'w-2 bg-white/25 hover:bg-white/50'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
                  aria-label="Next spotlight slide"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <span className="text-xs font-semibold text-slate-400">{activeSlide.badge}</span>
            </div>
          </div>

          {/* Right: Live District Spotlight Featured Poster Card */}
          <div className="lg:col-span-5">
            {spotlightEvent ? (
              <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#14131D] shadow-2xl">
                <div className="relative h-64">
                  <img
                    src={getEventCoverImage(spotlightEvent.category)}
                    alt={spotlightEvent.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14131D] via-[#14131D]/30 to-black/30" />

                  <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-black">
                      <Flame className="h-3 w-3" />
                      Featured Next
                    </span>
                    <span className="rounded-full border border-white/15 bg-black/60 px-3 py-1 font-mono text-[11px] font-bold text-white backdrop-blur-md">
                      {spotlightEvent.seats_available} seats open
                    </span>
                  </div>

                  <div className="absolute inset-x-5 bottom-4">
                    <span className="rounded-md bg-[#7C3AED] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                      {spotlightEvent.category}
                    </span>
                    <p className="mt-2 line-clamp-1 text-xl font-extrabold text-white">
                      {spotlightEvent.name}
                    </p>
                  </div>
                </div>

                <div className="space-y-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#A78BFA]" />
                      {spotlightEvent.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-slate-400">
                      <Calendar className="h-3.5 w-3.5 text-[#A78BFA]" />
                      {formatDateTime(spotlightEvent.date_time)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
                    <div>
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Tickets from
                      </span>
                      <span className="text-xl font-extrabold text-white">
                        {formatCurrency(spotlightEvent.ticket_price)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailEvent(spotlightEvent)}
                        className="cursor-pointer rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-bold text-white transition hover:bg-white/10"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(spotlightEvent)}
                        className="turie-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#7C3AED] px-5 py-2 text-xs font-bold text-white hover:bg-[#6D28D9]"
                      >
                        Book Now
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#14131D] shadow-2xl">
                <div className="relative h-80">
                  <img
                    src={activeSlide.image}
                    alt={activeSlide.headline}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14131D] via-transparent to-black/25" />
                  <div className="absolute inset-x-5 bottom-5">
                    <span className="rounded-full bg-[#7C3AED] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                      {activeSlide.category}
                    </span>
                    <p className="mt-2 text-lg font-extrabold text-white">{activeSlide.headline}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible District Filter Drawer */}
        {showAdvanced && (
          <div className="relative z-10 mx-auto mt-8 max-w-7xl px-4 sm:px-6">
            <form
              onSubmit={handleSearch}
              className="grid gap-3 rounded-3xl border border-white/15 bg-[#14131D] p-5 shadow-2xl md:grid-cols-6"
            >
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Venue / City
                </label>
                <input
                  type="text"
                  aria-label="Filter by venue"
                  value={filters.venue ?? ''}
                  onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                  placeholder="Mumbai, Bengaluru..."
                  className="w-full rounded-full border border-white/10 bg-[#0B0A11] px-4 py-2 text-xs text-white placeholder-slate-500 focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Category
                </label>
                <select
                  aria-label="Filter by category"
                  value={filters.category ?? ''}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                  className="w-full rounded-full border border-white/10 bg-[#0B0A11] px-4 py-2 text-xs text-white focus:border-[#8B5CF6] focus:outline-none"
                >
                  <option value="">All Categories</option>
                  <option value="concert">Concert</option>
                  <option value="conference">Conference</option>
                  <option value="sports">Sports</option>
                  <option value="theatre">Theatre</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Min Price (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={filters.min_price ?? ''}
                  onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
                  placeholder="0"
                  className="w-full rounded-full border border-white/10 bg-[#0B0A11] px-4 py-2 text-xs text-white placeholder-slate-500 focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Max Price (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={filters.max_price ?? ''}
                  onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
                  placeholder="5000"
                  className="w-full rounded-full border border-white/10 bg-[#0B0A11] px-4 py-2 text-xs text-white placeholder-slate-500 focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  From Date
                </label>
                <input
                  type="datetime-local"
                  value={filters.start_date ?? ''}
                  onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                  className="w-full rounded-full border border-white/10 bg-[#0B0A11] px-4 py-2 text-xs text-white focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="submit"
                  className="turie-btn-primary flex-1 cursor-pointer rounded-full bg-[#7C3AED] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#6D28D9]"
                >
                  Apply
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset all filters"
                  className="inline-flex cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.05] p-2.5 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        )}
      </section>

      {/* 2. District Explore by Experience Strip */}
      <section
        ref={(el) => {
          categoriesReveal.ref.current = el as HTMLDivElement | null;
        }}
        className={`turie-reveal border-b border-white/[0.06] bg-[#09090D] py-12 ${
          categoriesReveal.visible ? 'is-visible' : ''
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#A78BFA]">
                Curated Categories
              </span>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Pick your vibe tonight
              </h2>
            </div>
            {filters.category && (
              <button
                type="button"
                onClick={() => handleCategoryPick('')}
                className="cursor-pointer rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs font-bold text-slate-300 hover:border-[#8B5CF6] hover:text-white"
              >
                Show All Experiences
              </button>
            )}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORY_CARDS.map((cat) => {
              const active = filters.category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  aria-label={cat.label}
                  onClick={() => handleCategoryPick(active ? '' : cat.value)}
                  className={`group relative flex h-44 cursor-pointer flex-col justify-end overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 hover:-translate-y-1 ${
                    active
                      ? 'border-[#8B5CF6] ring-2 ring-[#8B5CF6]/40'
                      : 'border-white/10 hover:border-[#8B5CF6]/60'
                  }`}
                >
                  <img
                    src={cat.image}
                    alt={cat.label}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/55 to-black/20" />
                  <div className="relative flex items-end justify-between gap-3">
                    <div>
                      <span className="mb-1.5 inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#7C3AED]/85 text-white backdrop-blur-sm">
                        <cat.Icon className="h-4 w-4" />
                      </span>
                      <p className="text-lg font-extrabold text-white">{cat.label}</p>
                      <p className="text-xs text-slate-300">{cat.subtitle}</p>
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition group-hover:bg-[#7C3AED]">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. District Live Upcoming Events Booking Grid */}
      <section
        ref={(el) => {
          gridRef.current = el;
          eventsReveal.ref.current = el as HTMLDivElement | null;
        }}
        id="events-grid"
        className={`turie-reveal bg-[#09090D] py-14 ${eventsReveal.visible ? 'is-visible' : ''}`}
      >
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#A78BFA]">
                Box Office Open
              </span>
              <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Upcoming Events ({sortedEvents.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => clearSingleFilter(chip.key)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#8B5CF6]/40 bg-[#7C3AED]/20 px-3.5 py-1.5 text-xs font-bold text-[#C4B5FD] transition hover:bg-[#7C3AED] hover:text-white"
                >
                  {chip.label}
                  <X className="h-3 w-3" />
                </button>
              ))}

              <div className="relative flex items-center">
                <ArrowUpDown className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-[#A78BFA]" />
                <select
                  aria-label="Sort events"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="cursor-pointer rounded-full border border-white/15 bg-[#14131D] py-2 pl-9 pr-4 text-xs font-bold text-white focus:border-[#8B5CF6] focus:outline-none"
                >
                  <option value="date_asc">Soonest First</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="seats_desc">Most Seats Available</option>
                </select>
              </div>
            </div>
          </div>

          {/* Interactive District Quick-Filter & Schedule Bar */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#14131D] p-3.5 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label="Filter schedule by All Events"
                onClick={() => handleCategoryPick('')}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  !filters.category
                    ? 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/25'
                    : 'bg-white/[0.05] text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                All Shows
              </button>
              {CATEGORY_CARDS.map((cat) => {
                const active = filters.category === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    aria-label={`Filter schedule by ${cat.label}`}
                    onClick={() => handleCategoryPick(active ? '' : cat.value)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/25'
                        : 'bg-white/[0.05] text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <cat.Icon className="h-3.5 w-3.5" />
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSearch}
              className="flex w-full items-center gap-2 lg:w-auto"
            >
              <div className="relative flex-1 lg:w-64">
                <Search className="pointer-events-none absolute left-3.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  aria-label="Quick search events by name"
                  value={filters.name ?? ''}
                  onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                  placeholder="Search shows or artists..."
                  className="w-full rounded-full border border-white/10 bg-[#0B0A11] py-2 pl-9 pr-4 text-xs font-medium text-white placeholder-slate-500 focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="turie-btn-primary cursor-pointer rounded-full bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white hover:bg-[#6D28D9]"
              >
                Find
              </button>
              {activeFilterChips.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="cursor-pointer rounded-full border border-white/15 px-3.5 py-2 text-xs font-bold text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  Clear
                </button>
              )}
            </form>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-96 animate-pulse rounded-2xl border border-white/[0.06] bg-[#14131D]"
                />
              ))}
            </div>
          ) : sortedEvents.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 bg-[#14131D] p-12 text-center">
              <p className="text-base font-bold text-white">
                No upcoming events match your search.
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Try clearing your filters or picking another category.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="turie-btn-primary mt-4 cursor-pointer rounded-full bg-[#7C3AED] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#6D28D9]"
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
        </div>
      </section>

      {/* 4. Trending Cities Going Out */}
      <section
        ref={(el) => {
          citiesReveal.ref.current = el as HTMLDivElement | null;
        }}
        className={`turie-reveal border-t border-white/[0.06] bg-[#0B0A12] py-14 ${
          citiesReveal.visible ? 'is-visible' : ''
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#A78BFA]">
                Active Venues
              </span>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Explore events by city
              </h2>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CITIES_OUT.map((item) => (
              <button
                key={item.city}
                type="button"
                onClick={() => handleCityPick(item.city)}
                className="group relative h-56 cursor-pointer overflow-hidden rounded-2xl border border-white/10 text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#8B5CF6]/60"
              >
                <img
                  src={item.image}
                  alt={item.city}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/55 to-black/15" />
                <div className="absolute inset-x-4 bottom-4">
                  <span className="inline-block rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C4B5FD] backdrop-blur-md">
                    {item.tag}
                  </span>
                  <h3 className="mt-1.5 text-xl font-extrabold text-white">{item.city}</h3>
                  <p className="mt-0.5 truncate text-xs text-slate-300">{item.venues}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. District Ticketing Guarantees */}
      <section className="border-t border-white/[0.06] bg-[#09090D] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-5 md:grid-cols-3">
            {DISTRICT_PROMISES.map((item) => (
              <div
                key={item.index}
                className="rounded-3xl border border-white/[0.08] bg-[#14131D] p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#7C3AED]/15 text-[#A78BFA]">
                    <item.Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-500">[{item.index}]</span>
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            ))}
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
