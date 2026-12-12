import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, CheckCircle2, Clock, CreditCard, MapPin, QrCode, Sparkles, Ticket, XCircle } from 'lucide-react';
import { bookingsApi } from '../api/client';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTime, getEventCoverImage, isPastDate } from '../utils/format';
import { Pagination } from './Pagination';
import { TicketPassModal } from './TicketPassModal';
import { TicketQrCode } from './TicketQrCode';

interface MyBookingsPageProps {
  onNotify?: (type: 'success' | 'error' | 'info', text: string) => void;
  onBookingsChanged?: () => void;
}

function getTimeBadge(isoString: string): string {
  const diffMs = new Date(isoString).getTime() - Date.now();
  if (diffMs <= 0) return 'Event passed';
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 24) return `Starts in ${Math.max(1, hours)}h`;
  const days = Math.ceil(hours / 24);
  return `In ${days} ${days === 1 ? 'day' : 'days'}`;
}

export function MyBookingsPage({ onNotify, onBookingsChanged }: MyBookingsPageProps) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<BookingItem | null>(null);
  const [passTarget, setPassTarget] = useState<BookingItem | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(4);
  const listTopRef = useRef<HTMLDivElement | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await bookingsApi.myBookings();
      setBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  async function handleConfirmCancel() {
    if (!confirmTarget) return;
    setCancellingId(confirmTarget.id);
    setError(null);
    try {
      await bookingsApi.cancel(confirmTarget.id);
      onNotify?.('info', 'Booking cancelled and seats returned to event inventory.');
      setConfirmTarget(null);
      await loadBookings();
      onBookingsChanged?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to cancel booking.';
      setError(message);
      onNotify?.('error', message);
      setConfirmTarget(null);
    } finally {
      setCancellingId(null);
    }
  }

  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const activeTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const confirmedSpend = confirmedBookings.reduce((sum, b) => sum + b.total_price, 0);

  const visibleBookings = useMemo(
    () => bookings.filter((b) => (statusFilter === 'all' ? true : b.status === statusFilter)),
    [bookings, statusFilter]
  );

  const totalPages = Math.max(1, Math.ceil(visibleBookings.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedBookings = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return visibleBookings.slice(start, start + pageSize);
  }, [visibleBookings, safePage, pageSize]);

  function handlePageChange(nextPage: number) {
    setPage(nextPage);
    listTopRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  return (
    <section className="space-y-6 text-[#131316]">
      {/* District White Soft Gradient Header */}
      <div className="relative overflow-hidden rounded-3xl border border-[#ECECF2] bg-gradient-to-r from-[#F4F1FF] via-white to-[#FAFAFC] px-6 py-7 sm:px-8">
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#6445F5]">
              Your District Passes
            </span>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#131316] sm:text-3xl">
                My Bookings
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#DDD6FE] bg-white px-3 py-1 text-xs font-bold text-[#6445F5]">
                <Sparkles className="h-3.5 w-3.5" />
                {confirmedBookings.length}{' '}
                {confirmedBookings.length === 1 ? 'active pass' : 'active passes'}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-[#545459]">
              Access your scannable EventPulse digital passes or manage upcoming seat reservations.
            </p>
          </div>

          <div
            className="inline-flex self-start rounded-xl border border-[#E2E2EA] bg-white p-1 sm:self-auto"
            role="group"
            aria-label="Filter bookings by status"
          >
            {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setStatusFilter(tab);
                  setPage(1);
                }}
                className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  statusFilter === tab
                    ? 'bg-[#131316] text-white shadow-sm'
                    : 'text-[#6E6E77] hover:text-[#131316]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div ref={listTopRef} className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-[#ECECF2] bg-white p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6E6E77]">
              Total Bookings
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-[#131316]">{bookings.length}</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F4F4F8] text-[#131316]">
            <Ticket className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#ECECF2] bg-white p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6E6E77]">
              Confirmed Tickets
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-emerald-700">{activeTickets}</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#ECECF2] bg-white p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6E6E77]">
              Active Spend
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-[#6445F5]">
              {formatCurrency(confirmedSpend)}
            </p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3F0FF] text-[#6445F5]">
            <CreditCard className="h-5 w-5" />
          </span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 animate-pulse rounded-3xl border border-[#ECECF2] bg-[#FAFAFC]" />
          ))}
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#D4D4DD] bg-[#FAFAFC] p-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3F0FF] text-[#6445F5]">
            <Ticket className="h-7 w-7" />
          </div>
          <p className="mt-4 text-lg font-extrabold text-[#131316]">No bookings found</p>
          <p className="mt-1 text-sm text-[#6E6E77]">
            {statusFilter === 'all'
              ? 'Explore Upcoming Events to reserve your first seats.'
              : `You have no ${statusFilter} bookings.`}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {paginatedBookings.map((booking) => {
            const eventStarted = booking.event
              ? isPastDate(booking.event.date_time)
              : true;
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="district-card group relative flex flex-col overflow-hidden rounded-3xl md:flex-row"
              >
                {/* Left Cover Poster Stub */}
                <div className="relative h-40 w-full shrink-0 bg-[#131316] md:h-auto md:w-48">
                  <img
                    src={getEventCoverImage(booking.event?.category ?? 'concert', booking.event?.image_url)}
                    alt={booking.event?.name ?? 'Booked event'}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/20" />
                  <span
                    className={`absolute left-3 top-3 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white ${
                      booking.status === 'confirmed'
                        ? 'bg-emerald-500'
                        : 'bg-slate-600'
                    }`}
                  >
                    {booking.status}
                  </span>
                  <span className="absolute bottom-3 left-3 rounded-lg bg-black/65 px-2.5 py-1 font-mono text-[11px] font-bold text-white backdrop-blur-sm">
                    Booking #{booking.id}
                  </span>
                </div>

                {/* Middle Event Info */}
                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {booking.event && (
                        <span className="rounded-md bg-[#F4F4F8] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#131316]">
                          {booking.event.event_code}
                        </span>
                      )}
                      {booking.event && (
                        <span className="rounded-md border border-[#E2E2EA] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#545459]">
                          {booking.event.category}
                        </span>
                      )}
                      {booking.event && booking.status === 'confirmed' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F0FF] px-2.5 py-0.5 text-[11px] font-bold text-[#6445F5]">
                          <Clock className="h-3 w-3" />
                          {getTimeBadge(booking.event.date_time)}
                        </span>
                      )}
                    </div>

                    <h2 className="mt-2.5 text-xl font-extrabold tracking-tight text-[#131316]">
                      {booking.event?.name ?? `Event #${booking.event_id}`}
                    </h2>

                    {booking.event && (
                      <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-medium text-[#545459]">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#6445F5]" />
                          {booking.event.venue}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#6445F5]" />
                          {formatDateTime(booking.event.date_time)}
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="mt-4 text-[11px] font-medium text-[#6E6E77]">
                    Reserved on {formatDateTime(booking.booked_at)}
                  </p>
                </div>

                {/* Perforated Tear-Off Action Stub */}
                <div className="relative flex flex-row items-center justify-between gap-4 border-t-2 border-dashed border-[#E2E2EA] bg-[#FAFAFC] p-5 md:w-60 md:flex-col md:items-stretch md:justify-center md:border-l-2 md:border-t-0">
                  <div className="hidden md:block">
                    <span className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full border border-[#ECECF2] bg-white" />
                    <span className="absolute -bottom-2.5 -left-2.5 h-5 w-5 rounded-full border border-[#ECECF2] bg-white" />
                  </div>

                  <div className="flex items-center justify-between gap-3 md:flex-col md:justify-center">
                    <button
                      type="button"
                      onClick={() => setPassTarget(booking)}
                      title="Open scannable digital pass"
                      className="hidden cursor-pointer rounded-xl border border-[#E6E6EB] bg-white p-1.5 shadow-sm transition hover:border-[#6445F5] md:inline-flex"
                    >
                      <TicketQrCode
                        value={`EVENTPULSE|EP-${String(booking.id).padStart(5, '0')}|${booking.event?.event_code ?? `EV-${booking.event_id}`}|ADMIT:${booking.tickets}|${booking.status.toUpperCase()}`}
                        size={56}
                        accent={booking.status === 'confirmed' ? 'purple' : 'muted'}
                        label={`Mini QR preview for booking ${booking.id}`}
                        className={booking.status === 'confirmed' ? '' : 'opacity-45 grayscale'}
                      />
                    </button>

                    <div className="md:text-center">
                      <span className="inline-block rounded-full bg-[#131316] px-3 py-0.5 text-[11px] font-bold text-white">
                        {booking.tickets} {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
                      </span>
                      <p className="mt-1.5 text-2xl font-extrabold text-[#131316]">
                        {formatCurrency(booking.total_price)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 md:flex-col">
                    <button
                      type="button"
                      onClick={() => setPassTarget(booking)}
                      className="turie-btn-primary inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-[#131316] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6445F5]"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      View Pass
                    </button>

                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => setConfirmTarget(booking)}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-60"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          </div>
          <Pagination
            currentPage={safePage}
            totalItems={visibleBookings.length}
            pageSize={pageSize}
            pageSizeOptions={[4, 6, 10]}
            itemLabel="bookings"
            onPageChange={handlePageChange}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            }}
          />
        </>
      )}

      {passTarget && (
        <TicketPassModal booking={passTarget} onClose={() => setPassTarget(null)} />
      )}

      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#131316]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
        >
          <div className="turie-modal-pop w-full max-w-md overflow-hidden rounded-[28px] border border-[#E6E6EB] bg-white p-6 text-[#131316] shadow-2xl">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <XCircle className="h-6 w-6" />
            </div>
            <h2 id="cancel-dialog-title" className="text-xl font-extrabold text-[#131316]">
              Cancel Booking?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#545459]">
              Are you sure you want to cancel your{' '}
              <strong className="text-[#131316]">{confirmTarget.tickets} ticket(s)</strong> for{' '}
              <span className="font-bold text-[#131316]">
                {confirmTarget.event?.name ?? `Event #${confirmTarget.event_id}`}
              </span>
              ? Seats will immediately be released back to the event.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="cursor-pointer rounded-2xl border border-[#E2E2EA] px-5 py-2.5 text-xs font-bold text-[#131316] hover:border-[#131316]"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={cancellingId !== null}
                onClick={() => void handleConfirmCancel()}
                className="cursor-pointer rounded-2xl bg-rose-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {cancellingId !== null ? 'Cancelling...' : 'Yes, Cancel Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
