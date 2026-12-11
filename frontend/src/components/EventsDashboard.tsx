import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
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

const HERO_SLIDES = [
  {
    id: 'concerts',
    category: 'concert',
    badge: 'Concerts & Festivals',
    subtitle: 'Welcome to EventPulse',
    titleLine1: 'The live event',
    titleLine2: 'destinations',
    tagline: 'Exotic Live Experiences Crafted by Organisers.',
    cutout: '/images/hero-cutout.png',
    cutoutAlt: 'EventPulse festival attendee holding mobile ticket and VIP pass',
    stageCard: '/images/hero-stage.jpg',
    sideCard1: '/images/sports.jpg',
    sideCard2: '/images/concert.jpg',
  },
  {
    id: 'conferences',
    category: 'conference',
    badge: 'Tech & Design Summits',
    subtitle: 'Keynotes & networking',
    titleLine1: 'Global tech &',
    titleLine2: 'design summits',
    tagline: 'Curated Keynotes, Workshops & Instant Badge Access.',
    cutout: '/images/hero-cutout-2.png',
    cutoutAlt: 'Conference attendee holding lanyard VIP pass and smartphone',
    stageCard: '/images/conference.jpg',
    sideCard1: '/images/theatre.jpg',
    sideCard2: '/images/hero-stage.jpg',
  },
  {
    id: 'sports',
    category: 'sports',
    badge: 'Stadium & Stage Arts',
    subtitle: 'Feel every roar live',
    titleLine1: 'Stadium sports &',
    titleLine2: 'grand theatre',
    tagline: 'Front-Row Arena Seats with Instant Digital Entry.',
    cutout: '/images/hero-cutout-3.png',
    cutoutAlt: 'Live stadium fan holding event tickets and smartphone',
    stageCard: '/images/sports.jpg',
    sideCard1: '/images/concert.jpg',
    sideCard2: '/images/theatre.jpg',
  },
];

function ArrowCircle({ active = false, size = 'md' }: { active?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClass = size === 'lg' ? 'h-11 w-11' : size === 'sm' ? 'h-9 w-9' : 'h-10 w-10';
  const iconClass = size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';
  return (
    <span
      aria-hidden="true"
      className={`turie-arrow-circle flex shrink-0 items-center justify-center rounded-full ${sizeClass} ${
        active
          ? 'bg-[#FD4621] text-white'
          : 'bg-white text-[#071516] group-hover:bg-[#FD4621] group-hover:text-white'
      }`}
    >
      <ArrowRight className={`turie-arrow-primary ${iconClass}`} />
      <ArrowRight className={`turie-arrow-secondary ${iconClass}`} />
    </span>
  );
}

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
  const aboutReveal = useReveal();
  const featuresReveal = useReveal();
  const eventsReveal = useReveal();
  const testimonialsReveal = useReveal();
  const citiesReveal = useReveal();

  useEffect(() => {
    if (heroPaused) return;
    const timer = window.setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [heroPaused, heroSlide]);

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
    <div className="w-full">
      {/* 1. Turie tp-hero-4 Coral Hero (1:1 visual architecture matching index-4.html) */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FD4621] via-[#FD4621] to-[#F7474F] pb-12 pt-4 text-white lg:pb-16 lg:pt-8">
        {/* Turie .tp-hero-4-shadow (#AE59EB) & .tp-hero-4-shadow.two (#CE5A8F) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-[26%] h-[420px] w-[420px] rounded-full bg-[#AE59EB] opacity-55 blur-[160px]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-0 h-96 w-96 rounded-full bg-[#CE5A8F] opacity-55 blur-[160px]"
        />

        {/* Turie .tp-hero-4-shape Crisp Dark Bottom-Left Amphitheatre & Skyline Silhouette */}
        <svg
          aria-hidden="true"
          viewBox="0 0 720 260"
          fill="currentColor"
          className="pointer-events-none absolute bottom-0 left-0 h-44 w-[420px] text-[#1A1025] opacity-90 sm:h-60 sm:w-[560px]"
        >
          <path d="M0,260 L0,192 L24,178 L42,192 L42,148 L56,122 L70,148 L70,192 L95,180 L95,105 L118,52 L141,105 L141,175 L168,162 L168,90 C168,66 205,54 232,54 C259,54 296,66 296,90 L296,158 L322,150 L322,64 L344,18 L366,64 L366,144 L394,142 L416,105 L438,142 L472,146 L488,118 L504,146 L535,165 C555,152 572,155 585,172 L620,192 L720,260 Z" />
          {/* Festival Palm Trees at Arch Edge */}
          <path d="M518,195 C522,175 524,160 520,148 C510,149 500,155 495,163 C503,157 512,154 519,154 C512,160 506,168 504,175 C510,167 517,159 522,155 C527,160 534,168 538,176 C535,167 528,158 523,153 C531,152 541,156 547,163 C541,153 531,148 522,147 C525,160 524,178 522,195 Z" />
        </svg>

        {/* Turie .tp-hero-4-shape-2 Swinging Tilted Outline Camera/Pass Crest */}
        <svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          fill="none"
          className="turie-swing pointer-events-none absolute left-[45%] top-12 hidden h-10 w-10 text-white/45 lg:block"
        >
          <rect x="6" y="13" width="36" height="23" rx="6" stroke="currentColor" strokeWidth="2.4" />
          <circle cx="24" cy="24.5" r="6" stroke="currentColor" strokeWidth="2.4" />
          <path d="M17 13L20 8H28L31 13" stroke="currentColor" strokeWidth="2.4" />
        </svg>

        {/* Turie .tp-hero-4-shape-3 Loop-de-Loop Dotted Trail in Mid-Gap */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 170"
          fill="none"
          className="pointer-events-none absolute left-[35%] top-44 hidden h-40 w-80 text-white/45 lg:block"
        >
          <path
            d="M14,26 C72,92 122,126 154,94 C186,62 152,22 118,46 C84,70 116,138 205,134 C272,130 315,95 344,145"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <path d="M8,22 L28,16 L18,34 Z" fill="currentColor" />
          <circle cx="344" cy="145" r="4.5" fill="currentColor" />
        </svg>

        {/* Turie .tp-hero-4-shape-5 Minimal White Clouds + Soaring Ticket Emblem Top Right */}
        <svg
          aria-hidden="true"
          viewBox="0 0 210 54"
          fill="currentColor"
          className="turie-float-y pointer-events-none absolute right-[15%] top-6 hidden h-11 w-44 text-white/90 lg:block"
        >
          <path d="M26,42 C13,42 5,36 5,28 C5,20 13,14 23,15 C28,7 39,4 49,7 C56,4 68,7 73,15 C83,14 91,21 90,29 C89,37 81,42 69,42 Z M132,36 C124,36 118,31 118,26 C118,21 124,16 132,17 C137,11 149,11 155,17 C161,16 167,21 167,26 C167,32 161,36 152,36 Z" />
        </svg>
        <div
          aria-hidden="true"
          className="turie-float-x pointer-events-none absolute right-[8%] top-12 hidden -rotate-12 items-center gap-2 rounded-2xl border border-white/35 bg-white/15 px-3.5 py-2 text-xs font-bold text-white shadow-lg backdrop-blur-md lg:flex"
        >
          <Sparkles className="h-4 w-4 text-[#FFA33B]" />
          <span>{totalSeatsAvailable} Live Seats</span>
        </div>

        <div
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          className="relative z-10 mx-auto grid max-w-7xl items-center gap-6 px-4 sm:px-6 lg:grid-cols-12"
        >
          {/* Left Content (Turie col-xl-5: Ultra-Clean Typography + Single 60px Search Pill + Slider Pager) */}
          <div className="space-y-4 pb-10 pt-4 lg:col-span-5 lg:pb-16 lg:pt-8">
            <div key={activeSlide.id} className="turie-slide-text space-y-4">
              <span className="turie-script inline-block text-[32px] font-bold leading-none text-white">
                {activeSlide.subtitle}
              </span>
              <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-6xl xl:text-[74px]">
                {activeSlide.titleLine1}
                <br />
                {activeSlide.titleLine2}
              </h1>
              <p className="max-w-md text-lg font-normal text-white/95 sm:text-[20px]">
                {activeSlide.tagline}
              </p>
            </div>

            {/* Turie Exact Single 60px Search Pill (.tp-hero-4-form) */}
            <form onSubmit={handleSearch} className="turie-hero-stagger-4 max-w-[468px] pt-3">
              <div className="relative flex h-[60px] items-center rounded-full border border-white/25 bg-white/[0.06] pl-5 pr-[6px] shadow-[0_12px_32px_rgba(7,21,22,0.12)] backdrop-blur-sm transition-all duration-300 focus-within:border-white/60 focus-within:bg-white/15 focus-within:shadow-[0_16px_38px_rgba(7,21,22,0.2)]">
                <Search className="mr-3 h-[17px] w-[17px] shrink-0 text-white/90" />
                <input
                  type="text"
                  aria-label="Search by event name"
                  placeholder="Search events or activities"
                  value={filters.name ?? ''}
                  onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                  className="h-full w-full bg-transparent text-[15px] font-normal text-white placeholder-white/95 focus:outline-none sm:text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  aria-label="Toggle date and price filters"
                  title="Filter by venue, date & price"
                  className={`mr-1.5 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-200 active:scale-90 ${
                    showAdvanced
                      ? 'bg-[#071516] text-white rotate-90'
                      : 'text-white/85 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
                <button
                  type="submit"
                  className="turie-btn-white group inline-flex h-[48px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-white px-6 text-xs font-extrabold uppercase tracking-wider text-[#071516] hover:bg-[#071516] hover:text-white"
                >
                  <span>Search</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
              </div>
            </form>

            {/* Sleek Auto-Progress Carousel Dots + Interactive Category Label */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
                {HERO_SLIDES.map((slide, idx) => {
                  const active = idx === heroSlide;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Show slide ${idx + 1}: ${slide.badge}`}
                      onClick={() => setHeroSlide(idx)}
                      className={`relative h-1.5 cursor-pointer overflow-hidden rounded-full transition-all duration-300 ${
                        active ? 'w-10 bg-white/30' : 'w-2.5 bg-white/40 hover:bg-white/75'
                      }`}
                    >
                      {active && (
                        <span
                          key={`progress-${heroSlide}`}
                          style={{ animationPlayState: heroPaused ? 'paused' : 'running' }}
                          className="turie-carousel-progress absolute inset-0 rounded-full bg-white"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  handleCategoryPick(activeSlide.category);
                  gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="group inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold tracking-wide text-white/90 transition hover:text-white"
              >
                <span className="underline decoration-white/40 underline-offset-4 group-hover:decoration-white">
                  {activeSlide.badge}
                </span>
                <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>

          {/* Right True Horizontal Sliding Carousel Track (lg:col-span-7) */}
          <div className="relative hidden overflow-hidden lg:col-span-7 lg:block">
            <button
              type="button"
              aria-label="Previous hero slide"
              onClick={() =>
                setHeroSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
              }
              className="absolute left-2 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-white/15 text-white backdrop-blur-md transition-all duration-200 hover:scale-110 hover:bg-white hover:text-[#071516] active:scale-90"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              aria-label="Next hero slide"
              onClick={() => setHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
              className="absolute right-2 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-white/15 text-white backdrop-blur-md transition-all duration-200 hover:scale-110 hover:bg-white hover:text-[#071516] active:scale-90"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div
              className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translateX(-${heroSlide * 100}%)` }}
            >
              {HERO_SLIDES.map((slide, idx) => {
                const isCurrent = idx === heroSlide;
                return (
                  <div
                    key={slide.id}
                    className={`relative flex min-h-[485px] w-full shrink-0 items-end justify-end pr-6 transition-all duration-700 xl:pr-10 ${
                      isCurrent ? 'opacity-100 scale-100' : 'opacity-35 scale-95'
                    }`}
                  >
                    {/* Back-Right -14deg Tall White-Bordered Card */}
                    <div className="group absolute right-10 top-14 z-10 w-[255px] -rotate-[14deg] overflow-hidden rounded-[14px] border-[6px] border-white bg-[#071516] shadow-[0_24px_55px_rgba(7,21,22,0.32)] transition-all duration-500 ease-out hover:-translate-y-2 hover:-rotate-6 xl:right-12 xl:w-[290px]">
                      <img
                        src={slide.stageCard}
                        alt={slide.badge}
                        className="h-[330px] w-full object-cover transition duration-500 group-hover:scale-105 xl:h-[370px]"
                      />
                    </div>

                    {/* Far-Right Edge Tilted Venue Card */}
                    <div className="absolute right-1 top-52 z-10 w-36 rotate-[7deg] overflow-hidden rounded-[20px] shadow-2xl transition-all duration-500 ease-out hover:-translate-y-1.5 hover:rotate-2 xl:w-40">
                      <img
                        src={slide.sideCard1}
                        alt="Featured Arena"
                        className="h-28 w-full object-cover xl:h-32"
                      />
                    </div>

                    {/* Bottom-Right Tilted Venue Tile */}
                    <div className="absolute bottom-5 right-14 z-10 w-36 -rotate-[12deg] overflow-hidden rounded-[22px] shadow-2xl transition-all duration-500 ease-out hover:-translate-y-1.5 hover:-rotate-3 xl:right-16 xl:w-44">
                      <img
                        src={
                          idx === 0 && spotlightEvent
                            ? getEventCoverImage(spotlightEvent.category)
                            : slide.sideCard2
                        }
                        alt="Featured Live Event"
                        className="h-28 w-full object-cover xl:h-32"
                      />
                    </div>

                    {/* Foreground Cutout Subject Resting Cleanly Above White Convex Arch */}
                    <img
                      src={slide.cutout}
                      alt={slide.cutoutAlt}
                      className="pointer-events-none relative z-20 mr-32 h-[440px] w-auto select-none object-contain drop-shadow-[0_18px_28px_rgba(7,21,22,0.25)] transition-transform duration-700 hover:scale-[1.02] xl:mr-40 xl:h-[485px]"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Turie Smooth Convex White Arch (.tp-hero-4-bottom-shape) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 68"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -bottom-px left-0 z-30 h-9 w-full text-[#F7F9F9] sm:h-12"
        >
          <path fill="currentColor" d="M0,68 Q720,0 1440,68 L1440,68 L0,68 Z" />
        </svg>
      </section>

      {/* Collapsible Venue, Date & Price Filter Drawer */}
      {showAdvanced && (
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
          <form
            onSubmit={handleSearch}
            className="rounded-2xl border border-[#071516]/10 bg-white p-6 turie-card-shadow"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#071516]">
                Filter by Venue, Date & Price
              </h2>
              <button
                type="button"
                onClick={() => setShowAdvanced(false)}
                className="cursor-pointer rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#071516]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#5F556A]">Venue / City</label>
                <input
                  type="text"
                  aria-label="Filter by venue"
                  placeholder="Mumbai, Delhi..."
                  value={filters.venue ?? ''}
                  onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9F9] px-3 py-2 text-sm focus:border-[#FD4621] focus:bg-white focus:outline-none"
                />
              </div>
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
                className="turie-btn-outline inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#FD4621]/30 bg-white px-5 py-2.5 text-xs font-bold text-[#FD4621]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
              <button
                type="submit"
                className="turie-btn-primary cursor-pointer rounded-full bg-[#071516] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#FD4621]"
              >
                Apply Filters
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2. Turie tp-destination-area: Category Showcase */}
      <section
        ref={categoriesReveal.ref}
        className={`turie-reveal mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16 ${
          categoriesReveal.visible ? 'is-visible' : ''
        }`}
      >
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
              className={`turie-btn-white inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold ${
                (filters.category ?? '') === ''
                  ? 'bg-[#071516] text-white shadow-md'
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
          {CATEGORY_CARDS.map(({ value, label, subtitle, image, Icon }, idx) => {
            const active = (filters.category ?? '') === value;
            return (
              <button
                key={value}
                type="button"
                aria-label={label}
                onClick={() => handleCategoryPick(value)}
                style={{ transitionDelay: `${idx * 70}ms` }}
                className={`group relative h-64 cursor-pointer overflow-hidden rounded-[22px] text-left shadow-md transition-all duration-300 active:scale-[0.98] ${
                  active ? 'ring-4 ring-[#FD4621] ring-offset-2' : 'hover:-translate-y-2 hover:shadow-2xl'
                }`}
              >
                <img
                  src={image}
                  alt={label}
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071516]/90 via-[#071516]/25 to-transparent transition-opacity duration-300 group-hover:from-[#071516]/95" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-5 text-white">
                  <div className="transition-transform duration-300 group-hover:-translate-y-0.5">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-white/85">
                      <Icon className="h-3.5 w-3.5 text-[#FFA33B]" />
                      {subtitle}
                    </p>
                    <p className="mt-0.5 text-xl font-extrabold">{label}</p>
                  </div>
                  <ArrowCircle active={active} size="md" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Turie tp-about-5: Asymmetric Who We Are + 100% Atomic Lock Overlay + 3 Service Stack */}
      <section
        ref={aboutReveal.ref}
        className={`turie-reveal bg-white py-16 ${aboutReveal.visible ? 'is-visible' : ''}`}
      >
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
          <div className="relative lg:col-span-6">
            <span className="turie-script text-2xl text-[#FD4621]">Who we are</span>
            <h2 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight text-[#071516] sm:text-4xl">
              Live ticketing engineered for stress-free booking
            </h2>

            <div className="relative mt-7 grid grid-cols-12 items-end gap-4">
              {/* Coral Guarantee Card overlapping Photo */}
              <div className="col-span-12 rounded-3xl bg-[#FD4621] p-7 text-white shadow-xl transition-transform duration-500 hover:-translate-y-1.5 hover:shadow-2xl sm:col-span-6">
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

              <div className="group col-span-12 overflow-hidden rounded-3xl border-4 border-[#F7F9F9] shadow-lg sm:col-span-6">
                <img
                  src="/images/conference.jpg"
                  alt="Tech Conference Audience"
                  className="h-56 w-full object-cover transition-transform duration-700 group-hover:scale-105"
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
                  className="group flex items-start gap-4 rounded-2xl border border-[#071516]/8 bg-[#F7F9F9] p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FD4621]/30 hover:bg-white hover:shadow-md"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#FD4621] shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 group-hover:bg-[#FD4621] group-hover:text-white">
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
      <section
        ref={featuresReveal.ref}
        className={`turie-reveal bg-[#F2F5F5] py-12 ${featuresReveal.visible ? 'is-visible' : ''}`}
      >
        <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:grid-cols-3 sm:px-6">
          {NUMBERED_FEATURES.map((item) => (
            <div
              key={item.index}
              className="group relative overflow-hidden rounded-2xl border border-[#071516]/8 bg-white p-6 turie-card-shadow transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl"
            >
              <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-[#FD4621] transition-transform duration-300 group-hover:scale-x-100" />
              <span className="font-mono text-xs font-extrabold tracking-widest text-[#FD4621]">
                [ {item.index} ]
              </span>
              <h3 className="mt-2.5 text-base font-extrabold uppercase tracking-tight text-[#071516] transition-colors group-hover:text-[#FD4621]">
                {item.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#5F556A]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Turie tp-tour-area: Live Event Listings Grid */}
      <section
        ref={(el) => {
          gridRef.current = el;
          eventsReveal.ref.current = el as HTMLDivElement | null;
        }}
        id="events-grid"
        className={`turie-reveal mx-auto max-w-7xl space-y-7 px-4 py-16 sm:px-6 ${
          eventsReveal.visible ? 'is-visible' : ''
        }`}
      >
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
                className="turie-btn-outline cursor-pointer rounded-full border border-[#071516]/15 bg-white px-4 py-2 text-xs font-bold text-[#071516]"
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
              className="turie-btn-primary mt-4 cursor-pointer rounded-full bg-[#FD4621] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#E52700]"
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
      <section
        ref={testimonialsReveal.ref}
        className={`turie-reveal bg-white py-16 ${testimonialsReveal.visible ? 'is-visible' : ''}`}
      >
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
                className="group relative flex flex-col justify-between rounded-2xl border border-[#071516]/8 bg-[#F7F9F9] p-6 transition-all duration-300 hover:-translate-y-1.5 hover:bg-white hover:shadow-xl"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-[#FFA33B]" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FD4621] text-white shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                      <Quote className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#071516]">
                    "{review.quote}"
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-[#071516]/8 pt-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#071516] text-xs font-bold text-white transition-colors group-hover:bg-[#FD4621]">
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
      <section
        ref={citiesReveal.ref}
        className={`turie-reveal mx-auto max-w-7xl px-4 py-16 sm:px-6 ${
          citiesReveal.visible ? 'is-visible' : ''
        }`}
      >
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
            className="group relative min-h-[340px] cursor-pointer overflow-hidden rounded-3xl text-left shadow-md transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl active:scale-[0.99] lg:col-span-6"
          >
            <img
              src="/images/concert.jpg"
              alt="Mumbai Live Arenas"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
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
              <ArrowCircle size="lg" />
            </div>
          </button>

          {/* Right 2+1 Asymmetric Tiles */}
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-6">
            <button
              type="button"
              onClick={() => handleCityPick('Bengaluru')}
              className="group relative h-44 cursor-pointer overflow-hidden rounded-3xl text-left shadow-md transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl active:scale-[0.98]"
            >
              <img
                src="/images/conference.jpg"
                alt="Bengaluru Tech Hubs"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071516]/85 via-[#071516]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-5 text-white">
                <div>
                  <p className="text-[11px] font-bold text-[#FFA33B]">Tech & Design</p>
                  <p className="text-lg font-extrabold">Bengaluru</p>
                </div>
                <ArrowCircle size="sm" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleCityPick('Delhi')}
              className="group relative h-44 cursor-pointer overflow-hidden rounded-3xl text-left shadow-md transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl active:scale-[0.98]"
            >
              <img
                src="/images/sports.jpg"
                alt="New Delhi Stadiums"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071516]/85 via-[#071516]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-5 text-white">
                <div>
                  <p className="text-[11px] font-bold text-[#FFA33B]">Stadium Series</p>
                  <p className="text-lg font-extrabold">New Delhi</p>
                </div>
                <ArrowCircle size="sm" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleCityPick('Hall')}
              className="group relative h-44 cursor-pointer overflow-hidden rounded-3xl text-left shadow-md transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl active:scale-[0.98] sm:col-span-2"
            >
              <img
                src="/images/theatre.jpg"
                alt="Grand Stage Halls"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071516]/85 via-[#071516]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-5 text-white">
                <div>
                  <p className="text-[11px] font-bold text-[#FFA33B]">Theatre & Cultural Halls</p>
                  <p className="text-lg font-extrabold">All Symphony & Stage Halls</p>
                </div>
                <ArrowCircle size="sm" />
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
