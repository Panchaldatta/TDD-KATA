import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Music,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Theater,
  Trophy,
  X,
} from 'lucide-react';
import { bookingsApi, eventsApi } from '../api/client';
import { useDebounce } from '../hooks/useDebounce';
import type { BookingItem, EventItem, EventSearchFilters } from '../types';
import { formatCurrency, formatDateTime, getEventCoverImage, isPastDate } from '../utils/format';
import { BookModal } from './BookModal';
import { EventCard } from './EventCard';
import { EventDetailModal } from './EventDetailModal';
import { Pagination } from './Pagination';
import { SmearCarousel, type SmearItem } from './SmearCarousel';
import { TicketPassModal } from './TicketPassModal';

interface EventsDashboardProps {
  onBooked: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
  externalSearchQuery?: string;
  externalCategory?: string;
  externalCity?: string;
  onCategorySync?: (category: string) => void;
  onCitySync?: (city: string) => void;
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

const EXPLORE_CATEGORIES = [
  {
    value: 'concert',
    label: 'Concerts',
    subtitle: 'Live Music & Festivals',
    image: '/images/concert.jpg',
    pastelBg: 'from-[#EEF0FF] via-[#F7F8FF] to-white',
    Icon: Music,
  },
  {
    value: 'conference',
    label: 'Conferences',
    subtitle: 'Tech & Design Summits',
    image: '/images/conference.jpg',
    pastelBg: 'from-[#E9F7FA] via-[#F5FCFD] to-white',
    Icon: Sparkles,
  },
  {
    value: 'sports',
    label: 'Sports',
    subtitle: 'Stadium Matches',
    image: '/images/sports.jpg',
    pastelBg: 'from-[#FFF4E0] via-[#FFFBF2] to-white',
    Icon: Trophy,
  },
  {
    value: 'theatre',
    label: 'Theatre',
    subtitle: 'Plays & Stage Arts',
    image: '/images/theatre.jpg',
    pastelBg: 'from-[#FFECE6] via-[#FFF8F6] to-white',
    Icon: Theater,
  },
];

const VENUES_NEAR_YOU = [
  {
    venue: 'Prithvi Theatre, Mumbai',
    city: 'Mumbai',
    distance: 'Mumbai · Cultural Stage',
    nextEvent: 'The Midnight Stage: Modern Hamlet',
    nextDate: 'Live Acoustic & Theatre',
    image: '/images/theatre.jpg',
  },
  {
    venue: 'Wankhede Stadium, Mumbai',
    city: 'Mumbai',
    distance: 'Mumbai · Floodlit Arena',
    nextEvent: 'Champions T20 Night Clash',
    nextDate: 'Stadium Matchday',
    image: '/images/sports.jpg',
  },
  {
    venue: 'BIEC Convention Centre',
    city: 'Bengaluru',
    distance: 'Bengaluru · Exhibition Hub',
    nextEvent: 'FastAPI & AI Engineering Summit',
    nextDate: 'Keynotes & Workshops',
    image: '/images/conference.jpg',
  },
  {
    venue: 'Jawaharlal Nehru Stadium',
    city: 'New Delhi',
    distance: 'New Delhi · Open-Air Arena',
    nextEvent: 'Symphony Under the Stars',
    nextDate: 'Evening Concert Tour',
    image: '/images/concert.jpg',
  },
];

const ARTISTS_STRIP = [
  { name: 'Symphony Live', category: 'concert', image: '/images/concert.jpg' },
  { name: 'Modern Stage', category: 'theatre', image: '/images/theatre.jpg' },
  { name: 'Stadium Pro T20', category: 'sports', image: '/images/sports.jpg' },
  { name: 'AI Engineers', category: 'conference', image: '/images/conference.jpg' },
  { name: 'Festival Collective', category: 'concert', image: '/images/hero-stage.jpg' },
];

const DISTRICT_FAQS = [
  {
    q: 'How does EventPulse guarantee seats without overbooking?',
    a: 'Every booking executes inside an atomic database transaction that verifies remaining inventory and deducts seats before issuing your EventPulse Digital Pass.',
  },
  {
    q: 'Can I filter upcoming events by city, price range, or category?',
    a: 'Yes. Use the Filters bar above All Events or click any category tile under Explore Events to filter live shows by name, venue, category, date range, or ticket price.',
  },
  {
    q: 'When do I receive my digital ticket pass?',
    a: 'Immediately upon clicking Confirm Booking. Your perforated EventPulse Digital Pass opens automatically and remains accessible in My Bookings at any time.',
  },
  {
    q: 'What is the cancellation policy for upcoming bookings?',
    a: 'You can cancel any confirmed booking prior to event showtime from My Bookings. Cancelled seats are returned immediately to live inventory.',
  },
];

export function EventsDashboard({
  onBooked,
  onNotify,
  externalSearchQuery,
  externalCategory,
  externalCity,
  onCategorySync,
  onCitySync,
}: EventsDashboardProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL_FILTERS);
  const [sortBy, setSortBy] = useState<SortOption>('date_asc');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailEvent, setDetailEvent] = useState<EventItem | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [issuedPass, setIssuedPass] = useState<BookingItem | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(4);

  const gridRef = useRef<HTMLElement | null>(null);
  const requestSeqRef = useRef(0);
  const debouncedExternalSearch = useDebounce(externalSearchQuery, 300);

  const loadEvents = useCallback(async (activeFilters: EventSearchFilters) => {
    const reqId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const hasFilters = Object.values(activeFilters).some((v) => Boolean(v?.trim()));
      const data = hasFilters
        ? await eventsApi.search(activeFilters)
        : await eventsApi.listUpcoming();
      if (reqId === requestSeqRef.current) {
        setEvents(data);
      }
    } catch (err) {
      if (reqId === requestSeqRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to load events.');
      }
    } finally {
      if (reqId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadEvents(INITIAL_FILTERS);
  }, [loadEvents]);

  useEffect(() => {
    if (debouncedExternalSearch === undefined) return;
    if (!debouncedExternalSearch.trim() && !filters.name) return;
    const next = { ...filters, name: debouncedExternalSearch };
    setFilters(next);
    setPage(1);
    void loadEvents(next);
    gridRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedExternalSearch]);

  useEffect(() => {
    if (externalCategory === undefined) return;
    if ((filters.category ?? '') === externalCategory) return;
    const next = { ...filters, category: externalCategory };
    setFilters(next);
    setPage(1);
    void loadEvents(next);
    gridRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalCategory]);

  useEffect(() => {
    if (externalCity === undefined) return;
    const normalizedCity = externalCity === 'All Cities' ? '' : externalCity;
    if ((filters.venue ?? '') === normalizedCity) return;
    const next = { ...filters, venue: normalizedCity };
    setFilters(next);
    setPage(1);
    void loadEvents(next);
    gridRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalCity]);

  const sortedEvents = useMemo(() => {
    const copy = [...events];
    if (sortBy === 'price_asc') return copy.sort((a, b) => a.ticket_price - b.ticket_price);
    if (sortBy === 'price_desc') return copy.sort((a, b) => b.ticket_price - a.ticket_price);
    if (sortBy === 'seats_desc') return copy.sort((a, b) => b.seats_available - a.seats_available);
    return copy.sort(
      (a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime()
    );
  }, [events, sortBy]);

  const heroEvents = useMemo(
    () => sortedEvents.filter((item) => item.seats_available > 0 && !isPastDate(item.date_time)),
    [sortedEvents]
  );

  const activeSpotlight = heroEvents.length > 0 ? heroEvents[heroIndex % heroEvents.length] : null;

  const smearItems: SmearItem[] = useMemo(() => {
    if (heroEvents.length > 0) {
      return heroEvents.map((ev) => ({
        src: getEventCoverImage(ev.category, ev.image_url),
        alt: ev.name,
        title: ev.name,
        caption: `${ev.venue} · ${formatDateTime(ev.date_time)} · ${formatCurrency(ev.ticket_price)} onwards`,
      }));
    }
    return [
      {
        src: '/images/concert.jpg',
        alt: 'Live Music & Arena Concerts',
        title: 'Live Concerts & Music Festivals',
        caption: 'Atomic seat lock · Instant EventPulse Digital Pass',
      },
      {
        src: '/images/sports.jpg',
        alt: 'Stadium Sports Clashes',
        title: 'Championship Stadium Matches',
        caption: 'Floodlit arenas · Zero platform fees',
      },
      {
        src: '/images/theatre.jpg',
        alt: 'Stage Theatre & Plays',
        title: 'Evening Theatre & Stage Arts',
        caption: 'Curated cultural performances across cities',
      },
    ];
  }, [heroEvents]);

  const totalPages = Math.max(1, Math.ceil(sortedEvents.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedEvents = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedEvents.slice(start, start + pageSize);
  }, [sortedEvents, safePage, pageSize]);

  function handlePageChange(nextPage: number) {
    setPage(nextPage);
    gridRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPage(1);
    void loadEvents(filters);
  }

  function handleCategoryPick(category: string) {
    const next = { ...filters, category };
    setFilters(next);
    onCategorySync?.(category);
    setPage(1);
    void loadEvents(next);
  }

  function handleVenuePick(city: string) {
    const next = { ...filters, venue: city };
    setFilters(next);
    onCitySync?.(city || 'All Cities');
    setPage(1);
    void loadEvents(next);
    gridRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  function handlePriceCap(maxPrice: string) {
    const next = { ...filters, max_price: filters.max_price === maxPrice ? '' : maxPrice };
    setFilters(next);
    setPage(1);
    void loadEvents(next);
  }

  function clearSingleFilter(key: keyof EventSearchFilters) {
    const next = { ...filters, [key]: '' };
    setFilters(next);
    if (key === 'category') onCategorySync?.('');
    if (key === 'venue') onCitySync?.('All Cities');
    setPage(1);
    void loadEvents(next);
  }

  function handleReset() {
    setFilters(INITIAL_FILTERS);
    onCategorySync?.('');
    onCitySync?.('All Cities');
    setSortBy('date_asc');
    setPage(1);
    void loadEvents(INITIAL_FILTERS);
  }

  async function handleConfirmBooking(eventId: number, tickets: number) {
    const booking = await bookingsApi.book(eventId, tickets);
    onNotify('success', `Confirmed ${tickets} ticket(s)! Digital pass issued.`);
    setIssuedPass(booking);
    await loadEvents(filters);
    onBooked();
  }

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
      ? [{ key: 'max_price' as const, label: `Under ₹${filters.max_price}` }]
      : []),
  ];

  return (
    <div className="w-full bg-white text-[#131316]">
      {/* 1. District WebGL2 SmearCarousel Spotlight Hero */}
      <section className="relative overflow-hidden border-b border-[#EFEFF4] bg-[#F7F7FA]">
        {/* Soft Blurred Poster Atmospheric Backdrop Fading to Pure White */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <img
            src={getEventCoverImage(activeSpotlight?.category ?? 'concert', activeSpotlight?.image_url)}
            alt=""
            className="h-full w-full scale-110 object-cover opacity-25 blur-3xl saturate-150 transition-all duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/55 via-white/75 to-white" />
        </div>

        {/* Subtle Top Eyebrow Pill */}
        <div className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-4 pt-5 sm:px-6">

          <span className="hidden text-xs font-medium text-[#6E6E77] sm:inline">
          </span>
        </div>

        {/* Interactive WebGL2 SmearCarousel */}
        <div className="relative z-10">
          <SmearCarousel
            items={smearItems}
            smear={0.35}
            flare={0.4}
            depth={0.12}
            spacing={1.1}
            radius={16}
            autoplay={5}
            yOffsetNdc={0.22}
            onActiveChange={(idx) => setHeroIndex(idx)}
            onSelectCenter={(idx) => {
              const target = heroEvents[idx % heroEvents.length];
              if (target) setDetailEvent(target);
            }}
            renderFooter={(idx) => {
              const target = heroEvents.length > 0 ? heroEvents[idx % heroEvents.length] : null;
              if (!target) return null;
              return (
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(target)}
                    className="turie-btn-primary cursor-pointer rounded-2xl bg-[#131316] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6445F5]"
                  >
                    Book tickets
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailEvent(target)}
                    className="cursor-pointer rounded-2xl border border-[#D4D4DD] bg-white/95 px-5 py-2.5 text-xs font-bold text-[#131316] transition hover:border-[#131316]"
                  >
                    View details
                  </button>
                </div>
              );
            }}
            className="h-[490px] w-full sm:h-[530px]"
          />
        </div>
      </section>

      {/* 2. Explore Events Soft Pastel Tiles (matching district.in/events/) */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-extrabold tracking-tight text-[#131316]">
            Explore Events
          </h2>
          {filters.category && (
            <button
              type="button"
              onClick={() => handleCategoryPick('')}
              className="cursor-pointer text-xs font-bold text-[#6445F5] hover:underline"
            >
              Reset category
            </button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-5">
          {EXPLORE_CATEGORIES.map((cat, idx) => {
            const active = filters.category === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                aria-label={cat.label}
                style={{ animationDelay: `${idx * 65}ms` }}
                onClick={() => handleCategoryPick(active ? '' : cat.value)}
                className={`ep-fade-up group flex cursor-pointer flex-col items-center justify-between overflow-hidden rounded-2xl border bg-gradient-to-b p-4 text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${cat.pastelBg} ${active
                  ? 'border-[#6445F5] ring-2 ring-[#6445F5]/25'
                  : 'border-[#ECECF2]'
                  }`}
              >
                <div className="mb-3">
                  <p className="text-base font-extrabold text-[#131316]">{cat.label}</p>
                  <p className="text-[11px] font-medium text-[#6E6E77]">{cat.subtitle}</p>
                </div>
                <div className="relative h-24 w-full overflow-hidden rounded-xl border border-black/5">
                  <img
                    src={cat.image}
                    alt={cat.label}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Happening at venues near you (matching district.in dark photo overlay cards) */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h2 className="text-[22px] font-extrabold tracking-tight text-[#131316]">
          Happening at venues near you
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VENUES_NEAR_YOU.map((item) => (
            <button
              key={item.venue}
              type="button"
              onClick={() => handleVenuePick(item.city)}
              className="group relative flex h-72 cursor-pointer flex-col justify-end overflow-hidden rounded-2xl text-left shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <img
                src={item.image}
                alt={item.venue}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />

              <div className="relative p-4 text-white">
                <p className="text-base font-bold leading-snug">{item.venue}</p>
                <p className="mt-0.5 text-xs text-white/75">{item.distance}</p>

                <div className="my-2.5 border-t border-dashed border-white/25" />

                <p className="text-[10px] font-bold uppercase tracking-widest text-white/65">
                  NEXT UP
                </p>
                <p className="mt-0.5 truncate text-xs font-bold text-white">{item.nextEvent}</p>
                <p className="text-[11px] text-white/75">{item.nextDate}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Artists in your District (circular avatar row matching district.in) */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <h2 className="text-[22px] font-extrabold tracking-tight text-[#131316]">
          Curators &amp; Stages in your District
        </h2>

        <div className="mt-5 flex items-center gap-6 overflow-x-auto pb-2">
          {ARTISTS_STRIP.map((artist) => (
            <button
              key={artist.name}
              type="button"
              onClick={() => {
                handleCategoryPick(artist.category);
                gridRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
              }}
              className="group flex shrink-0 cursor-pointer flex-col items-center gap-2.5 text-center"
            >
              <div className="h-28 w-28 overflow-hidden rounded-full border border-[#E6E6EB] shadow-sm transition duration-300 group-hover:scale-105 group-hover:border-[#6445F5] sm:h-32 sm:w-32">
                <img
                  src={artist.image}
                  alt={artist.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <span className="text-xs font-bold text-[#131316] group-hover:text-[#6445F5]">
                {artist.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 5. All Events + Crisp White Filter Bar + 4-Col Vertical Posters */}
      <section ref={gridRef} id="events-grid" className="mx-auto max-w-7xl scroll-mt-32 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-[22px] font-extrabold tracking-tight text-[#131316]">
            All Events ({sortedEvents.length})
          </h2>

          <select
            aria-label="Sort events"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as SortOption);
              setPage(1);
            }}
            className="cursor-pointer rounded-xl border border-[#E2E2EA] bg-white px-3.5 py-2 text-xs font-bold text-[#131316] focus:border-[#6445F5] focus:outline-none"
          >
            <option value="date_asc">Sort: Soonest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="seats_desc">Most Seats Available</option>
          </select>
        </div>

        {/* Exact District Rectangular-Pill Filter Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowFiltersPanel((s) => !s)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${showFiltersPanel
              ? 'border-[#131316] bg-[#131316] text-white'
              : 'border-[#E2E2EA] bg-white text-[#131316] hover:border-[#131316]'
              }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            aria-label="Filter schedule by All Events"
            onClick={() => handleReset()}
            className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${!filters.category && !filters.max_price && !filters.venue && !filters.name
              ? 'border-[#131316] bg-[#131316] text-white'
              : 'border-[#E2E2EA] bg-white text-[#131316] hover:border-[#131316]'
              }`}
          >
            All
          </button>

          <button
            type="button"
            onClick={() => handlePriceCap('1500')}
            className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${filters.max_price === '1500'
              ? 'border-[#6445F5] bg-[#F3F0FF] text-[#6445F5]'
              : 'border-[#E2E2EA] bg-white text-[#131316] hover:border-[#131316]'
              }`}
          >
            Under ₹1,500
          </button>

          {EXPLORE_CATEGORIES.map((cat) => {
            const active = filters.category === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                aria-label={`Filter schedule by ${cat.label}`}
                onClick={() => handleCategoryPick(active ? '' : cat.value)}
                className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${active
                  ? 'border-[#6445F5] bg-[#F3F0FF] text-[#6445F5]'
                  : 'border-[#E2E2EA] bg-white text-[#131316] hover:border-[#131316]'
                  }`}
              >
                {cat.label}
              </button>
            );
          })}

          {activeFilterChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => clearSingleFilter(chip.key)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#DDD6FE] bg-[#F3F0FF] px-3 py-2 text-xs font-bold text-[#6445F5]"
            >
              {chip.label}
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>

        {/* Expandable Search & Filters Panel */}
        {showFiltersPanel && (
          <form
            onSubmit={handleSearch}
            className="mt-4 grid gap-3 rounded-2xl border border-[#E2E2EA] bg-[#FAFAFC] p-4 sm:grid-cols-2 lg:grid-cols-6"
          >
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                Event Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  aria-label="Search events by name"
                  value={filters.name ?? ''}
                  onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                  placeholder="Search event..."
                  className="w-full rounded-xl border border-[#E2E2EA] bg-white py-2 pl-3 pr-7 text-xs text-[#131316] focus:border-[#6445F5] focus:outline-none"
                />
                {filters.name && (
                  <button
                    type="button"
                    aria-label="Clear event name search"
                    onClick={() => clearSingleFilter('name')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-[#6E6E77] hover:text-[#131316]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                Venue / City
              </label>
              <input
                type="text"
                aria-label="Filter by venue"
                value={filters.venue ?? ''}
                onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                placeholder="Mumbai, Bengaluru..."
                className="w-full rounded-xl border border-[#E2E2EA] bg-white px-3 py-2 text-xs text-[#131316] focus:border-[#6445F5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                Category
              </label>
              <select
                aria-label="Filter by category"
                value={filters.category ?? ''}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="w-full rounded-xl border border-[#E2E2EA] bg-white px-3 py-2 text-xs text-[#131316] focus:border-[#6445F5] focus:outline-none"
              >
                <option value="">All Categories</option>
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                Min Price (₹)
              </label>
              <input
                type="number"
                min={0}
                value={filters.min_price ?? ''}
                onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
                placeholder="0"
                className="w-full rounded-xl border border-[#E2E2EA] bg-white px-3 py-2 text-xs text-[#131316] focus:border-[#6445F5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                Max Price (₹)
              </label>
              <input
                type="number"
                min={0}
                value={filters.max_price ?? ''}
                onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
                placeholder="5000"
                className="w-full rounded-xl border border-[#E2E2EA] bg-white px-3 py-2 text-xs text-[#131316] focus:border-[#6445F5] focus:outline-none"
              />
            </div>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="flex-1 cursor-pointer rounded-xl bg-[#131316] px-4 py-2 text-xs font-bold text-white hover:bg-[#6445F5]"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset filters"
                className="cursor-pointer rounded-xl border border-[#E2E2EA] bg-white p-2 text-[#545459] hover:text-[#131316]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <div className="mt-6">
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-96 animate-pulse rounded-2xl border border-[#E6E6EB] bg-[#F6F6F9]"
                />
              ))}
            </div>
          ) : sortedEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D4D4DD] bg-[#FAFAFC] p-12 text-center">
              <p className="text-base font-bold text-[#131316]">
                No upcoming events match your search.
              </p>
              <p className="mt-1 text-sm text-[#6E6E77]">
                Try clearing your filters or picking another category.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-4 cursor-pointer rounded-xl bg-[#131316] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#6445F5]"
              >
                Show All Upcoming Events
              </button>
            </div>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {paginatedEvents.map((event, idx) => (
                  <div
                    key={`${safePage}-${event.id}`}
                    style={{ animationDelay: `${idx * 65}ms` }}
                    className="ep-fade-up"
                  >
                    <EventCard
                      event={event}
                      onDetailsClick={(item) => setDetailEvent(item)}
                      onBookClick={(item) => setSelectedEvent(item)}
                    />
                  </div>
                ))}
              </div>
              <Pagination
                currentPage={safePage}
                totalItems={sortedEvents.length}
                pageSize={pageSize}
                pageSizeOptions={[4, 8, 12]}
                itemLabel="events"
                onPageChange={handlePageChange}
                onPageSizeChange={(nextSize) => {
                  setPageSize(nextSize);
                  setPage(1);
                }}
              />
            </>
          )}
        </div>
      </section>

      {/* 6. District Frequently Asked Questions Accordion (matching district.in/events/) */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6">
        <h2 className="text-[22px] font-extrabold tracking-tight text-[#131316]">
          Frequently Asked Questions
        </h2>

        <div className="mt-5 divide-y divide-[#ECECF2] rounded-2xl border border-[#E6E6EB] bg-white">
          {DISTRICT_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q} className="px-6 py-4">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
                >
                  <span className="text-sm font-bold text-[#131316] sm:text-[15px]">{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#545459] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                      }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2.5 text-sm leading-relaxed text-[#545459]">{faq.a}</p>
                )}
              </div>
            );
          })}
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
