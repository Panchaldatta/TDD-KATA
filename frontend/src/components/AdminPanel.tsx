import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  BarChart3,
  Calendar,
  CalendarRange,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  ImagePlus,
  Layers,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  PlusCircle,
  Receipt,
  Search,
  Sparkles,
  Ticket,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { adminApi, eventsApi } from '../api/client';
import { useDebounce } from '../hooks/useDebounce';
import type { AdminAnalytics, EventItem, EventPayload, User } from '../types';
import {
  formatCurrency,
  formatDateTime,
  getEventCoverImage,
  isPastDate,
  toLocalDateTimeInputValue,
} from '../utils/format';
import { compressPosterFile } from '../utils/imageUpload';
import { AdminAnalyticsCharts } from './AdminAnalyticsCharts';
import { BrandLogo } from './BrandLogo';
import { Pagination } from './Pagination';

interface AdminPanelProps {
  onEventsChanged: () => void;
  onNotify?: (type: 'success' | 'error' | 'info', text: string) => void;
  adminUser?: User | null;
  onOpenCustomerSite?: () => void;
  onLogout?: () => void;
}

type StudioSection = 'overview' | 'analytics' | 'bookings' | 'catalog' | 'alerts';

const CATEGORIES = [
  { key: 'concert', label: 'Concert', accent: 'bg-[#7C3AED]', soft: 'bg-[#F3F0FF] text-[#6D28D9]' },
  { key: 'conference', label: 'Conference', accent: 'bg-sky-500', soft: 'bg-sky-50 text-sky-700' },
  { key: 'sports', label: 'Sports', accent: 'bg-emerald-500', soft: 'bg-emerald-50 text-emerald-700' },
  { key: 'theatre', label: 'Theatre', accent: 'bg-amber-500', soft: 'bg-amber-50 text-amber-800' },
] as const;

const EMPTY_FORM: EventPayload = {
  event_code: '',
  name: '',
  venue: '',
  category: 'conference',
  date_time: '',
  ticket_price: 500,
  seats_available: 50,
  image_url: '',
};

export function AdminPanel({
  onEventsChanged,
  onNotify,
  adminUser,
  onOpenCustomerSite,
  onLogout,
}: AdminPanelProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');
  const [studioSection, setStudioSection] = useState<StudioSection>('overview');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [soldOutOnly, setSoldOutOnly] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [form, setForm] = useState<EventPayload>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState(25);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [posterUploading, setPosterUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sortKey, setSortKey] = useState<'date' | 'price' | 'seats'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);
  const tableTopRef = useRef<HTMLDivElement | null>(null);
  const debouncedSearch = useDebounce(searchTerm, 250);

  const loadEvents = useCallback(async () => {
    try {
      const [eventData, analyticsData] = await Promise.all([
        eventsApi.listUpcoming(),
        adminApi.analytics().catch(() => null),
      ]);
      setEvents(eventData);
      if (analyticsData) {
        setAnalytics(analyticsData);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin catalog.');
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  function openCreateModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setShowFormModal(true);
  }

  function startEdit(item: EventItem) {
    setEditingId(item.id);
    setForm({
      event_code: item.event_code,
      name: item.name,
      venue: item.venue,
      category: item.category,
      date_time: toLocalDateTimeInputValue(item.date_time),
      ticket_price: item.ticket_price,
      seats_available: item.seats_available,
      image_url: item.image_url ?? '',
    });
    setError(null);
    setShowFormModal(true);
  }

  async function handlePosterFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setPosterUploading(true);
    try {
      const dataUri = await compressPosterFile(file);
      setForm((prev) => ({ ...prev, image_url: dataUri }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process selected poster image.');
    } finally {
      setPosterUploading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsedDate = new Date(form.date_time);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Please pick a valid future date and time.');
      return;
    }

    const payload: EventPayload = {
      ...form,
      date_time: parsedDate.toISOString(),
      image_url: form.image_url?.trim() ? form.image_url.trim() : null,
    };

    if (isPastDate(payload.date_time)) {
      setError('Event date and time must be in the future.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId !== null) {
        await eventsApi.update(editingId, payload);
        onNotify?.('success', `Updated event "${payload.name}".`);
      } else {
        await eventsApi.create(payload);
        onNotify?.('success', `Published event "${payload.name}".`);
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

  async function handleAddSeats(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!seatTarget) return;
    setError(null);
    try {
      await eventsApi.addSeats(seatTarget.id, seatsToAdd);
      onNotify?.('success', `Added ${seatsToAdd} seats to "${seatTarget.name}".`);
      setSeatTarget(null);
      await loadEvents();
      onEventsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats.');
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

  const totalSeats = useMemo(
    () => events.reduce((sum, e) => sum + e.seats_available, 0),
    [events]
  );
  const soldOutCount = useMemo(
    () => events.filter((e) => e.seats_available === 0).length,
    [events]
  );
  const lowStockQueue = useMemo(
    () =>
      [...events]
        .filter((e) => e.seats_available <= 20)
        .sort((a, b) => a.seats_available - b.seats_available),
    [events]
  );
  const avgPrice = useMemo(
    () =>
      events.length > 0
        ? events.reduce((sum, e) => sum + e.ticket_price, 0) / events.length
        : 0,
    [events]
  );
  const grossInventoryValue = useMemo(
    () => events.reduce((sum, e) => sum + e.ticket_price * e.seats_available, 0),
    [events]
  );

  const categoryBreakdown = useMemo(() => {
    const safeSeatTotal = Math.max(totalSeats, 1);
    return CATEGORIES.map((cat) => {
      const items = events.filter((e) => e.category.toLowerCase() === cat.key);
      const seats = items.reduce((sum, e) => sum + e.seats_available, 0);
      const share = totalSeats > 0 ? Math.round((seats / safeSeatTotal) * 100) : 0;
      return { ...cat, count: items.length, seats, share };
    });
  }, [events, totalSeats]);

  const filteredEvents = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const list = events.filter((item) => {
      if (soldOutOnly && item.seats_available > 0) return false;
      if (studioSection === 'alerts' && !soldOutOnly && item.seats_available > 20) return false;
      if (categoryFilter !== 'all' && item.category.toLowerCase() !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.event_code.toLowerCase().includes(q) ||
        item.venue.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === 'price') return (a.ticket_price - b.ticket_price) * dir;
      if (sortKey === 'seats') return (a.seats_available - b.seats_available) * dir;
      return (new Date(a.date_time).getTime() - new Date(b.date_time).getTime()) * dir;
    });
  }, [events, soldOutOnly, studioSection, categoryFilter, debouncedSearch, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedEvents = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredEvents.slice(start, start + pageSize);
  }, [filteredEvents, safePage, pageSize]);

  // Real daily 7-day trend, category metrics, & top events fallback cleanly from events when analytics is absent
  const chartDailyTrend = useMemo(() => {
    if (analytics?.daily_trend?.length) return analytics.daily_trend;
    const today = new Date();
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (6 - idx)));
      return {
        date: d.toISOString().slice(0, 10),
        tickets_sold: 0,
        revenue: 0,
        bookings_count: 0,
      };
    });
  }, [analytics]);

  const chartCategoryMetrics = useMemo(() => {
    if (analytics?.category_breakdown?.length) return analytics.category_breakdown;
    return categoryBreakdown.map((cat) => ({
      category: cat.key,
      event_count: cat.count,
      seats_available: cat.seats,
      tickets_sold: 0,
      revenue: 0,
    }));
  }, [analytics, categoryBreakdown]);

  const chartTopEvents = useMemo(() => {
    if (analytics?.top_events?.length) return analytics.top_events;
    return events.slice(0, 4).map((e) => ({
      event_id: e.id,
      event_code: e.event_code,
      name: e.name,
      venue: e.venue,
      category: e.category,
      ticket_price: e.ticket_price,
      seats_available: e.seats_available,
      tickets_sold: 0,
      revenue: 0,
      sell_through_pct: 0,
    }));
  }, [analytics, events]);

  const recentBookings = analytics?.recent_bookings ?? [];
  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return recentBookings.filter((b) => {
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        b.customer_name.toLowerCase().includes(q) ||
        b.customer_email.toLowerCase().includes(q) ||
        b.event_name.toLowerCase().includes(q) ||
        b.event_code.toLowerCase().includes(q)
      );
    });
  }, [recentBookings, bookingSearch, bookingStatusFilter]);

  function toggleSort(nextKey: 'date' | 'price' | 'seats') {
    if (sortKey === nextKey) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(nextKey);
      setSortDir('asc');
    }
    setPage(1);
  }

  function switchSection(next: StudioSection) {
    setStudioSection(next);
    setPage(1);
  }

  const sectionMeta: Record<StudioSection, { title: string; subtitle: string }> = {
    overview: {
      title: 'Admin Studio',
      subtitle: 'Real-time revenue charts, ticket velocity, bookings telemetry, and catalog control.',
    },
    analytics: {
      title: 'Analytics & Revenue',
      subtitle: 'Deep-dive 7-day sales velocity, category revenue share, and top performing events.',
    },
    bookings: {
      title: 'Bookings Ledger',
      subtitle: 'Audit real customer reservations, cancellations, ticket quantities, and total spend.',
    },
    catalog: {
      title: 'Event Catalog',
      subtitle: 'Create, edit pricing, manage capacities, and curate live schedules.',
    },
    alerts: {
      title: 'Capacity Alerts',
      subtitle: 'Prioritize sold-out shows and replenish low-inventory events fast.',
    },
  };

  return (
    <div className="min-h-screen w-full bg-[#F8F8FB] text-[#131316] lg:flex lg:h-screen lg:overflow-hidden">
      {/* Desktop Daylight White Admin Sidebar */}
      <aside className="studio-scrollbar hidden w-[272px] shrink-0 flex-col justify-between border-r border-[#E6E6EB] bg-white p-6 text-[#131316] lg:flex lg:h-full lg:overflow-y-auto">
        <div className="space-y-7">
          {/* Brand + Studio Tag */}
          <div>
            <BrandLogo variant="on-light" size="sm" />
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#E4DAFE] bg-[#F5F2FF] px-3 py-1">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#6D28D9]">
                Admin Studio · /admin
              </span>
            </div>
          </div>

          {/* Primary Action */}
          <button
            type="button"
            onClick={openCreateModal}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#7C3AED] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-md shadow-[#7C3AED]/20 transition hover:bg-[#6D28D9]"
          >
            <PlusCircle className="h-4 w-4" />
            Create Event
          </button>

          {/* Workspace Navigation */}
          <nav aria-label="Admin workspace sections" className="space-y-1.5">
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#6E6E77]">
              Workspace
            </p>
            <button
              type="button"
              onClick={() => switchSection('overview')}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                studioSection === 'overview'
                  ? 'bg-[#F5F2FF] text-[#6D28D9] ring-1 ring-[#E4DAFE]'
                  : 'text-[#545459] hover:bg-[#F6F6FA] hover:text-[#131316]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <LayoutDashboard
                  className={`h-4 w-4 ${studioSection === 'overview' ? 'text-[#7C3AED]' : 'text-[#6E6E77]'}`}
                />
                Studio Overview
              </span>
            </button>

            <button
              type="button"
              onClick={() => switchSection('analytics')}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                studioSection === 'analytics'
                  ? 'bg-[#F5F2FF] text-[#6D28D9] ring-1 ring-[#E4DAFE]'
                  : 'text-[#545459] hover:bg-[#F6F6FA] hover:text-[#131316]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <BarChart3
                  className={`h-4 w-4 ${studioSection === 'analytics' ? 'text-[#7C3AED]' : 'text-[#6E6E77]'}`}
                />
                Analytics
              </span>
              <span className="rounded-full bg-[#EFEFF5] px-2 py-0.5 font-mono text-[11px] font-bold text-[#131316]">
                {(analytics?.sell_through_rate ?? 0).toFixed(0)}%
              </span>
            </button>

            <button
              type="button"
              onClick={() => switchSection('bookings')}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                studioSection === 'bookings'
                  ? 'bg-[#F5F2FF] text-[#6D28D9] ring-1 ring-[#E4DAFE]'
                  : 'text-[#545459] hover:bg-[#F6F6FA] hover:text-[#131316]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Receipt
                  className={`h-4 w-4 ${studioSection === 'bookings' ? 'text-[#7C3AED]' : 'text-[#6E6E77]'}`}
                />
                Bookings Ledger
              </span>
              <span className="rounded-full bg-[#EFEFF5] px-2 py-0.5 font-mono text-[11px] font-bold text-[#131316]">
                {recentBookings.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => switchSection('catalog')}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                studioSection === 'catalog'
                  ? 'bg-[#F5F2FF] text-[#6D28D9] ring-1 ring-[#E4DAFE]'
                  : 'text-[#545459] hover:bg-[#F6F6FA] hover:text-[#131316]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <CalendarRange
                  className={`h-4 w-4 ${studioSection === 'catalog' ? 'text-[#7C3AED]' : 'text-[#6E6E77]'}`}
                />
                Event Catalog
              </span>
              <span className="rounded-full bg-[#EFEFF5] px-2 py-0.5 font-mono text-[11px] font-bold text-[#131316]">
                {events.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => switchSection('alerts')}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                studioSection === 'alerts'
                  ? 'bg-[#F5F2FF] text-[#6D28D9] ring-1 ring-[#E4DAFE]'
                  : 'text-[#545459] hover:bg-[#F6F6FA] hover:text-[#131316]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Capacity Alerts
              </span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                  lowStockQueue.length > 0
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {lowStockQueue.length}
              </span>
            </button>
          </nav>

          {/* Live Category Quick Filter */}
          <div className="space-y-2 border-t border-[#ECECF2] pt-5">
            <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#6E6E77]">
              Category Mix
            </p>
            <div className="space-y-1">
              {categoryBreakdown.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => {
                    setCategoryFilter((prev) => (prev === cat.key ? 'all' : cat.key));
                    setPage(1);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs transition ${
                    categoryFilter === cat.key
                      ? 'bg-[#F5F2FF] font-bold text-[#6D28D9] ring-1 ring-[#E4DAFE]'
                      : 'text-[#545459] hover:bg-[#F6F6FA] hover:text-[#131316]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${cat.accent}`} />
                    {cat.label}
                  </span>
                  <span className="font-mono text-[11px] text-[#6E6E77]">
                    {cat.count} · {cat.seats} seats
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Operator Card & Quick Switch */}
        <div className="mt-6 space-y-3 border-t border-[#ECECF2] pt-5">
          <div className="rounded-2xl border border-[#ECECF2] bg-[#FAFAFC] p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7C3AED]">
              Signed in Operator
            </p>
            <p className="mt-1 truncate text-sm font-bold text-[#131316]">
              {adminUser?.name ?? 'EventPulse Admin'}
            </p>
            <p className="truncate text-xs text-[#6E6E77]">
              {adminUser?.email ?? 'Box Office Operations'}
            </p>
          </div>

          <div className="grid gap-2">
            {onOpenCustomerSite && (
              <button
                type="button"
                onClick={onOpenCustomerSite}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#E2E2EA] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#131316] transition hover:border-[#7C3AED] hover:text-[#6D28D9]"
              >
                <span>Customer Storefront</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#7C3AED]" />
              </button>
            )}
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-600 hover:text-white"
              >
                <span>Sign Out</span>
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Command Workspace */}
      <div className="studio-scrollbar flex min-w-0 flex-1 flex-col lg:h-full lg:overflow-y-auto">
        {/* Top Command Header */}
        <header className="sticky top-0 z-20 border-b border-[#E6E6EB] bg-white/95 px-4 py-4 backdrop-blur sm:px-8">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="lg:hidden">
                <BrandLogo variant="on-light" size="sm" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7C3AED]">
                    Organizer Command
                  </span>
                  <span className="hidden rounded-md bg-[#F4F4F8] px-2 py-0.5 font-mono text-[10px] font-bold text-[#6E6E77] sm:inline-flex">
                    /admin
                  </span>
                </div>
                <h1 className="text-xl font-extrabold tracking-tight text-[#131316] sm:text-2xl">
                  {sectionMeta[studioSection].title}
                </h1>
                <p className="hidden text-xs text-[#6E6E77] sm:block">
                  {sectionMeta[studioSection].subtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {onOpenCustomerSite && (
                <button
                  type="button"
                  onClick={onOpenCustomerSite}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E2E2EA] bg-white px-3.5 py-2.5 text-xs font-bold text-[#131316] transition hover:border-[#131316] lg:hidden"
                >
                  <span>Storefront</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={openCreateModal}
                className="turie-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#131316] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#7C3AED]"
              >
                <PlusCircle className="h-4 w-4" />
                New Event
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Admin sign out"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white lg:hidden"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Mobile Section Pills */}
          <div className="mx-auto mt-3 flex max-w-[1440px] gap-2 overflow-x-auto pb-0.5 lg:hidden">
            {([
              { id: 'overview', label: 'Overview' },
              { id: 'analytics', label: 'Analytics' },
              { id: 'bookings', label: `Bookings (${recentBookings.length})` },
              { id: 'catalog', label: `Catalog (${events.length})` },
              { id: 'alerts', label: `Alerts (${lowStockQueue.length})` },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchSection(tab.id)}
                className={`shrink-0 cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  studioSection === tab.id
                    ? 'bg-[#131316] text-white'
                    : 'bg-[#F4F4F8] text-[#545459] hover:text-[#131316]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </header>

        {/* Scrollable Studio Canvas */}
        <section className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-4 py-6 sm:px-8 sm:py-8">
          {/* Executive KPI Cards (Real Box-Office Revenue, Sales, Capacity & Registered Users) */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div
              style={{ animationDelay: '0ms' }}
              className="ep-fade-up ep-hover-lift flex items-center justify-between gap-3 rounded-2xl border border-[#E6E6EB] bg-white p-5 shadow-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                  Gross Revenue
                </p>
                <p className="mt-1.5 truncate text-xl font-extrabold text-[#131316] xl:text-2xl">
                  {formatCurrency(analytics?.gross_revenue ?? 0)}
                </p>
                <p className="mt-1 text-xs text-[#6E6E77]">
                  {analytics?.confirmed_bookings ?? 0} paid · {formatCurrency(analytics?.refunded_amount ?? 0)} refunded
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F3F0FF] text-[#7C3AED]">
                <CreditCard className="h-5 w-5" />
              </span>
            </div>

            <div
              style={{ animationDelay: '60ms' }}
              className="ep-fade-up ep-hover-lift flex items-center justify-between gap-3 rounded-2xl border border-[#E6E6EB] bg-white p-5 shadow-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                  Tickets Sold
                </p>
                <p className="mt-1.5 text-3xl font-extrabold text-emerald-700">
                  {(analytics?.tickets_sold ?? 0).toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-xs text-[#6E6E77]">
                  {(analytics?.sell_through_rate ?? 0).toFixed(1)}% sell-through · {analytics?.cancelled_bookings ?? 0} cancelled
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Ticket className="h-5 w-5" />
              </span>
            </div>

            <div
              style={{ animationDelay: '120ms' }}
              className="ep-fade-up ep-hover-lift flex items-center justify-between gap-3 rounded-2xl border border-[#E6E6EB] bg-white p-5 shadow-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                  Upcoming &amp; Seats Left
                </p>
                <p className="mt-1.5 text-3xl font-extrabold text-[#131316]">
                  {totalSeats.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-xs text-[#6E6E77]">
                  {events.length} active shows · {soldOutCount} sold out
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                <Calendar className="h-5 w-5" />
              </span>
            </div>

            <div
              style={{ animationDelay: '180ms' }}
              className="ep-fade-up ep-hover-lift flex items-center justify-between gap-3 rounded-2xl border border-[#E6E6EB] bg-white p-5 shadow-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                  Users &amp; Pool Value
                </p>
                <p className="mt-1.5 truncate text-xl font-extrabold text-[#131316] xl:text-2xl">
                  {formatCurrency(grossInventoryValue)}
                </p>
                <p className="mt-1 text-xs text-[#6E6E77]">
                  {analytics?.registered_users ?? '—'} users · Avg {formatCurrency(avgPrice)}
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#131316] text-white">
                <Users className="h-5 w-5" />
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

          {/* Real Revenue Velocity, Category Donut, & Leaderboard (Overview & Analytics tabs) */}
          {(studioSection === 'overview' || studioSection === 'analytics') && (
            <AdminAnalyticsCharts
              dailyTrend={chartDailyTrend}
              categoryMetrics={chartCategoryMetrics}
              topEvents={chartTopEvents}
              grossRevenue={analytics?.gross_revenue ?? 0}
              refundedAmount={analytics?.refunded_amount ?? 0}
              confirmedBookings={analytics?.confirmed_bookings ?? 0}
              cancelledBookings={analytics?.cancelled_bookings ?? 0}
              ticketsSold={analytics?.tickets_sold ?? 0}
              sellThroughRate={analytics?.sell_through_rate ?? 0}
              selectedCategory={categoryFilter}
              onSelectCategory={(nextCat) => {
                setCategoryFilter(nextCat);
                setPage(1);
              }}
            />
          )}

          {/* Category Telemetry + Restock Queue Row (visible in Overview) */}
          {studioSection === 'overview' && (
            <div className="grid gap-5 xl:grid-cols-12">
              {/* Category Distribution Panel */}
              <div className="rounded-3xl border border-[#E6E6EB] bg-white p-6 xl:col-span-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                      <BarChart3 className="h-4 w-4" />
                      <span>Seat Mix &amp; Category Breakdown</span>
                    </div>
                    <h2 className="mt-1 text-lg font-extrabold text-[#131316]">
                      Inventory Allocation by Format
                    </h2>
                  </div>
                  {categoryFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter('all');
                        setPage(1);
                      }}
                      className="cursor-pointer rounded-xl border border-[#E2E2EA] px-3 py-1.5 text-xs font-bold text-[#545459] hover:border-[#131316] hover:text-[#131316]"
                    >
                      Show All Formats
                    </button>
                  )}
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {categoryBreakdown.map((cat) => {
                    const active = categoryFilter === cat.key;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => {
                          setCategoryFilter((prev) => (prev === cat.key ? 'all' : cat.key));
                          setPage(1);
                        }}
                        className={`cursor-pointer rounded-2xl border p-4 text-left transition ${
                          active
                            ? 'border-[#7C3AED] bg-[#FAF8FF] ring-2 ring-[#7C3AED]/15'
                            : 'border-[#ECECF2] bg-[#FAFAFC] hover:border-[#D4D4DE] hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${cat.soft}`}>
                            {cat.label}
                          </span>
                          <span className="font-mono text-xs font-bold text-[#131316]">
                            {cat.share}% seats
                          </span>
                        </div>
                        <div className="mt-3 flex items-baseline justify-between">
                          <p className="text-xl font-extrabold text-[#131316]">
                            {cat.seats.toLocaleString('en-IN')}{' '}
                            <span className="text-xs font-semibold text-[#6E6E77]">seats</span>
                          </p>
                          <span className="text-xs font-semibold text-[#545459]">
                            {cat.count} {cat.count === 1 ? 'show' : 'shows'}
                          </span>
                        </div>
                        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E6E6EB]">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${cat.accent}`}
                            style={{ width: `${Math.max(cat.seats > 0 ? 6 : 0, cat.share)}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Urgent Capacity / Restock Queue */}
              <div className="flex flex-col justify-between rounded-3xl border border-[#E6E6EB] bg-white p-6 xl:col-span-5">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700">
                      <Layers className="h-4 w-4" />
                      <span>Capacity Watchlist</span>
                    </div>
                    <span className="rounded-full bg-[#F4F4F8] px-2.5 py-1 font-mono text-[11px] font-bold text-[#131316]">
                      ≤ 20 seats left
                    </span>
                  </div>
                  <h2 className="mt-1 text-lg font-extrabold text-[#131316]">
                    Quick Seat Replenishment
                  </h2>

                  {lowStockQueue.length === 0 ? (
                    <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-8 text-center">
                      <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                      <p className="mt-2.5 text-sm font-extrabold text-emerald-950">
                        All Events Well Stocked
                      </p>
                      <p className="mt-1 text-xs text-emerald-800/80">
                        Every upcoming event currently has more than 20 available seats.
                      </p>
                    </div>
                  ) : (
                    <ul className="mt-4 space-y-2.5">
                      {lowStockQueue.slice(0, 4).map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-[#ECECF2] bg-[#FAFAFC] px-3.5 py-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-block h-2 w-2 shrink-0 rounded-full ${
                                  item.seats_available === 0 ? 'bg-rose-500' : 'bg-amber-500'
                                }`}
                              />
                              <p className="truncate text-sm font-bold text-[#131316]">
                                {`${item.name} · ${item.event_code}`}
                              </p>
                            </div>
                            <p className="mt-0.5 truncate pl-4 text-xs text-[#6E6E77]">
                              {item.event_code} ·{' '}
                              <span
                                className={
                                  item.seats_available === 0
                                    ? 'font-bold text-rose-600'
                                    : 'font-bold text-amber-700'
                                }
                              >
                                {item.seats_available === 0
                                  ? 'Sold Out'
                                  : `${item.seats_available} seats left`}
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSeatTarget(item);
                              setSeatsToAdd(25);
                            }}
                            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#DDD6FE] bg-[#F3F0FF] px-3 py-1.5 text-xs font-bold text-[#6D28D9] transition hover:bg-[#7C3AED] hover:text-white"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Restock
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {lowStockQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={() => switchSection('alerts')}
                    className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] py-2 text-xs font-bold text-[#131316] transition hover:border-[#131316] hover:bg-white"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#7C3AED]" />
                    Open Full Alerts View ({lowStockQueue.length})
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Full Platform Bookings Ledger (Overview compact + Bookings tab full table) */}
          {studioSection === 'bookings' && (
            <div className="overflow-hidden rounded-3xl border border-[#E6E6EB] bg-white shadow-sm">
              <div className="flex flex-col gap-4 border-b border-[#ECECF2] p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-lg font-extrabold text-[#131316]">Platform Bookings Ledger</h2>
                    <span className="rounded-full bg-[#F4F4F8] px-2.5 py-0.5 font-mono text-xs font-bold text-[#545459]">
                      {filteredBookings.length} records
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(['all', 'confirmed', 'cancelled'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setBookingStatusFilter(status)}
                        className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold capitalize transition ${
                          bookingStatusFilter === status
                            ? 'bg-[#131316] text-white'
                            : 'bg-[#F4F4F8] text-[#545459] hover:text-[#131316]'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                    <div className="relative w-full sm:w-64">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#6E6E77]" />
                      <input
                        type="text"
                        aria-label="Filter booking ledger"
                        value={bookingSearch}
                        onChange={(e) => setBookingSearch(e.target.value)}
                        placeholder="Search customer or event..."
                        className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] py-2 pl-9 pr-3 text-xs text-[#131316] focus:border-[#7C3AED] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="studio-scrollbar overflow-x-auto">
                <table className="w-full divide-y divide-[#ECECF2] text-left text-sm">
                  <thead className="bg-[#FAFAFC] text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                    <tr>
                      <th className="px-4 py-3">Booking ID</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Event</th>
                      <th className="px-4 py-3">Tickets</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Booked At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECECF2]">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-12 text-center text-sm text-[#6E6E77]">
                          No booking transactions recorded yet matching these filters.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => (
                        <tr key={b.id} className="transition hover:bg-[#FAF9FE]">
                          <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#131316]">
                            EP-{String(b.id).padStart(5, '0')}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-[#131316]">{b.customer_name}</p>
                            <p className="text-xs text-[#6E6E77]">{b.customer_email}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-[#131316]">{b.event_name}</p>
                            <p className="font-mono text-[11px] text-[#6E6E77]">{b.event_code}</p>
                          </td>
                          <td className="px-4 py-3.5 font-bold text-[#131316]">{b.tickets}</td>
                          <td className="px-4 py-3.5 font-extrabold text-[#131316]">
                            {formatCurrency(b.total_price)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                                b.status === 'confirmed'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {b.status}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-[#545459]">
                            {formatDateTime(b.booked_at)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Full Spacious Event Inventory Table (hidden only when viewing full Bookings Ledger) */}
          {studioSection !== 'bookings' && (
          <div ref={tableTopRef} className="overflow-hidden rounded-3xl border border-[#E6E6EB] bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-[#ECECF2] p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-lg font-extrabold text-[#131316]">Event Inventory</h2>
                  <span className="rounded-full bg-[#F4F4F8] px-2.5 py-0.5 font-mono text-xs font-bold text-[#545459]">
                    {filteredEvents.length} shown
                  </span>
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

                <div className="relative w-full lg:w-80">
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
                    className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] py-2 pl-10 pr-8 text-sm text-[#131316] focus:border-[#7C3AED] focus:bg-white focus:outline-none"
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

              {/* Quick Category Pills Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('all');
                      setPage(1);
                    }}
                    className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      categoryFilter === 'all'
                        ? 'bg-[#131316] text-white'
                        : 'bg-[#F4F4F8] text-[#545459] hover:text-[#131316]'
                    }`}
                  >
                    All Formats ({events.length})
                  </button>
                  {categoryBreakdown.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(cat.key);
                        setPage(1);
                      }}
                      className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        categoryFilter === cat.key
                          ? 'bg-[#7C3AED] text-white'
                          : 'bg-[#F4F4F8] text-[#545459] hover:text-[#131316]'
                      }`}
                    >
                      {cat.label} ({cat.count})
                    </button>
                  ))}
                </div>

                {studioSection === 'alerts' && (
                  <button
                    type="button"
                    onClick={() => switchSection('overview')}
                    className="cursor-pointer text-xs font-bold text-[#7C3AED] hover:underline"
                  >
                    Back to Full Catalog →
                  </button>
                )}
              </div>
            </div>

            <div className="studio-scrollbar overflow-x-auto">
              <table className="w-full divide-y divide-[#ECECF2] text-left text-sm">
                <thead className="bg-[#FAFAFC] text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                  <tr>
                    <th className="px-3.5 py-3">Code</th>
                    <th className="px-3.5 py-3">Event &amp; Venue</th>
                    <th className="px-3.5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('date')}
                        className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-[#131316]"
                      >
                        Date
                        <ArrowUpDown className={`h-3 w-3 ${sortKey === 'date' ? 'text-[#7C3AED]' : ''}`} />
                      </button>
                    </th>
                    <th className="px-3.5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('price')}
                        className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-[#131316]"
                      >
                        Price
                        <ArrowUpDown className={`h-3 w-3 ${sortKey === 'price' ? 'text-[#7C3AED]' : ''}`} />
                      </button>
                    </th>
                    <th className="px-3.5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('seats')}
                        className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-[#131316]"
                      >
                        Seats
                        <ArrowUpDown className={`h-3 w-3 ${sortKey === 'seats' ? 'text-[#7C3AED]' : ''}`} />
                      </button>
                    </th>
                    <th className="px-3.5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECF2]">
                  {paginatedEvents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#6E6E77]">
                        No inventory events match your current filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedEvents.map((item) => {
                      const seatRatio =
                        item.seats_available <= 0
                          ? 0
                          : Math.min(100, Math.max(8, Math.round((item.seats_available / 150) * 100)));
                      const poolValue = item.ticket_price * item.seats_available;
                      return (
                        <tr key={item.id} className="transition hover:bg-[#FAF9FE]">
                          <td className="px-3.5 py-3 align-middle">
                            <span className="inline-block whitespace-nowrap rounded-lg bg-[#F4F4F8] px-2 py-1 font-mono text-[11px] font-bold text-[#131316]">
                              {item.event_code}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 align-middle">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={getEventCoverImage(item.category, item.image_url)}
                                alt=""
                                aria-hidden="true"
                                className="hidden h-10 w-10 shrink-0 rounded-xl border border-[#ECECF2] object-cover sm:block"
                              />
                              <div className="min-w-0 max-w-[210px] xl:max-w-[260px]">
                                <p className="truncate font-bold text-[#131316]">{item.name}</p>
                                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#6E6E77]">
                                  <span className="truncate">{item.venue}</span>
                                  <span className="shrink-0 rounded-md bg-[#F3F0FF] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#6D28D9]">
                                    {item.category}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 align-middle text-xs font-medium text-[#545459]">
                            {formatDateTime(item.date_time)}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 align-middle">
                            <p className="font-extrabold text-[#131316]">
                              {formatCurrency(item.ticket_price)}
                            </p>
                            <p className="mt-0.5 text-[11px] font-medium text-[#6E6E77]">
                              {formatCurrency(poolValue)} pool
                            </p>
                          </td>
                          <td className="px-3.5 py-3 align-middle">
                            <div className="w-24 space-y-1.5">
                              <span
                                className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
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
                                        : 'bg-[#7C3AED]'
                                  }`}
                                  style={{ width: `${seatRatio}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-3.5 py-3 align-middle">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSeatTarget(item);
                                  setSeatsToAdd(25);
                                }}
                                className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-[#DDD6FE] bg-[#F3F0FF] px-2 py-1.5 text-[11px] font-bold text-[#6D28D9] transition hover:bg-[#7C3AED] hover:text-white"
                              >
                                <Plus className="h-3 w-3" />
                                Seats
                              </button>
                              <button
                                type="button"
                                onClick={() => startEdit(item)}
                                className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-[#E2E2EA] bg-white px-2 py-1.5 text-[11px] font-bold text-[#131316] transition hover:border-[#131316]"
                              >
                                <Pencil className="h-3 w-3" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
                                className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50 px-2 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white"
                              >
                                <Trash2 className="h-3 w-3" />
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

            <div className="px-5 pb-5 sm:px-6">
              <Pagination
                currentPage={safePage}
                totalItems={filteredEvents.length}
                pageSize={pageSize}
                pageSizeOptions={[6, 12, 24]}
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
          )}
        </section>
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
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#7C3AED]">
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
                    Event Code <span className="text-[#7C3AED]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="CONF-2026-01"
                    value={form.event_code}
                    onChange={(e) => setForm({ ...form, event_code: e.target.value })}
                    className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#131316]">
                    Event Type <span className="text-[#7C3AED]">*</span>
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none"
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-[#131316]">
                    Event Name <span className="text-[#7C3AED]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Type your event name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-[#131316]">
                    Venue <span className="text-[#7C3AED]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Bengaluru Convention Centre"
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#131316]">
                    Date &amp; Time <span className="text-[#7C3AED]">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.date_time}
                    onChange={(e) => setForm({ ...form, date_time: e.target.value })}
                    className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#131316]">
                      Price (₹) <span className="text-[#7C3AED]">*</span>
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
                      className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#131316]">
                      Seats <span className="text-[#7C3AED]">*</span>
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
                      className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Custom Poster Upload / URL Section */}
                <div className="sm:col-span-2">
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-bold text-[#131316]">
                      Event Poster Image{' '}
                      <span className="font-normal text-[#6E6E77]">(optional — defaults to category art)</span>
                    </label>
                    {form.image_url && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, image_url: '' }))}
                        className="cursor-pointer text-[11px] font-bold text-rose-600 hover:underline"
                      >
                        Reset Default
                      </button>
                    )}
                  </div>

                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      void handlePosterFile(e.dataTransfer.files?.[0]);
                    }}
                    className="flex flex-col gap-3 rounded-2xl border border-dashed border-[#D8D8E4] bg-[#FAFAFC] p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-xl border border-[#E6E6EB] bg-white">
                      <img
                        src={getEventCoverImage(form.category, form.image_url)}
                        alt="Event poster preview"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 rounded bg-[#131316]/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                        {form.image_url?.trim() ? 'Custom' : 'Preset'}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DDD6FE] bg-[#F5F2FF] px-3 py-1.5 text-xs font-bold text-[#6D28D9] transition hover:bg-[#7C3AED] hover:text-white">
                          {posterUploading ? (
                            <ImagePlus className="h-3.5 w-3.5 animate-pulse" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          <span>{posterUploading ? 'Optimizing...' : 'Upload Poster'}</span>
                          <input
                            type="file"
                            aria-label="Upload event poster image"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={(e) => {
                              void handlePosterFile(e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        <span className="text-[11px] text-[#6E6E77]">
                          or drag &amp; drop PNG/JPG/WEBP
                        </span>
                      </div>

                      <input
                        type="text"
                        aria-label="Event poster image URL"
                        placeholder="Or paste HTTPS image URL (https://...)"
                        value={form.image_url?.startsWith('data:') ? '' : (form.image_url ?? '')}
                        onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                        className="w-full rounded-xl border border-[#E2E2EA] bg-white px-3 py-1.5 text-xs text-[#131316] focus:border-[#7C3AED] focus:outline-none"
                      />
                    </div>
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
                  className="turie-btn-primary cursor-pointer rounded-2xl bg-[#131316] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#7C3AED] disabled:opacity-60"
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
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3F0FF] text-[#7C3AED]">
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
              className="mt-4 w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] px-4 py-2.5 text-sm font-bold focus:border-[#7C3AED] focus:bg-white focus:outline-none"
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
                className="turie-btn-primary cursor-pointer rounded-2xl bg-[#131316] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#7C3AED]"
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
    </div>
  );
}
