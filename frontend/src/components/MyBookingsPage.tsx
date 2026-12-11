import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, CreditCard, MapPin, QrCode, Sparkles, Ticket, XCircle } from 'lucide-react';
import { bookingsApi } from '../api/client';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTime, getEventCoverImage, isPastDate } from '../utils/format';
import { TicketPassModal } from './TicketPassModal';

interface MyBookingsPageProps {
  onNotify?: (type: 'success' | 'error' | 'info', text: string) => void;
}

function getTimeBadge(isoString: string): string {
  const diffMs = new Date(isoString).getTime() - Date.now();
  if (diffMs <= 0) return 'Event passed';
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 24) return `Starts in ${Math.max(1, hours)}h`;
  const days = Math.ceil(hours / 24);
  return `In ${days} ${days === 1 ? 'day' : 'days'}`;
}

export function MyBookingsPage({ onNotify }: MyBookingsPageProps) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<BookingItem | null>(null);
  const [passTarget, setPassTarget] = useState<BookingItem | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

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

  const visibleBookings = bookings.filter((b) =>
    statusFilter === 'all' ? true : b.status === statusFilter
  );

  return (
    <section className="space-y-7 text-white">
      {/* District Dark Wallet Banner */}
      <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#14131D] px-6 py-7 shadow-2xl sm:px-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-[#7C3AED]/25 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#A78BFA]">
              Your District Wallet
            </span>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                My Bookings
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#8B5CF6]/30 bg-[#7C3AED]/20 px-3 py-1 text-xs font-bold text-[#C4B5FD]">
                <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
                {confirmedBookings.length}{' '}
                {confirmedBookings.length === 1 ? 'active pass' : 'active passes'}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-slate-400">
              Access your scannable EventPulse passes or manage upcoming seat reservations.
            </p>
          </div>

          <div
            className="inline-flex self-start rounded-full border border-white/10 bg-[#0B0A12] p-1 sm:self-auto"
            role="group"
            aria-label="Filter bookings by status"
          >
            {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`cursor-pointer rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  statusFilter === tab
                    ? 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#14131D] p-5 shadow-lg">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Bookings
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-white">{bookings.length}</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-[#0B0A12] text-slate-200">
            <Ticket className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#14131D] p-5 shadow-lg">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Confirmed Tickets
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-emerald-400">{activeTickets}</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#14131D] p-5 shadow-lg">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Active Spend
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-[#C4B5FD]">
              {formatCurrency(confirmedSpend)}
            </p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#8B5CF6]/25 bg-[#7C3AED]/15 text-[#A78BFA]">
            <CreditCard className="h-5 w-5" />
          </span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 animate-pulse rounded-3xl border border-white/[0.06] bg-[#14131D]" />
          ))}
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#14131D] p-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#7C3AED]/20 text-[#A78BFA]">
            <Ticket className="h-7 w-7" />
          </div>
          <p className="mt-4 text-lg font-extrabold text-white">No bookings found</p>
          <p className="mt-1 text-sm text-slate-400">
            {statusFilter === 'all'
              ? 'Explore Upcoming Events to reserve your first seats.'
              : `You have no ${statusFilter} bookings.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleBookings.map((booking) => {
            const eventStarted = booking.event
              ? isPastDate(booking.event.date_time)
              : true;
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="district-card group relative flex flex-col overflow-hidden rounded-3xl transition-all duration-300 hover:-translate-y-0.5 md:flex-row"
              >
                {/* Left Cover Poster Stub */}
                <div className="relative h-40 w-full shrink-0 bg-[#09090D] md:h-auto md:w-48">
                  <img
                    src={getEventCoverImage(booking.event?.category ?? 'concert')}
                    alt={booking.event?.name ?? 'Booked event'}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/30" />
                  <span
                    className={`absolute left-3 top-3 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm ${
                      booking.status === 'confirmed'
                        ? 'bg-emerald-500/95'
                        : 'bg-slate-600/95'
                    }`}
                  >
                    {booking.status}
                  </span>
                  <span className="absolute bottom-3 left-3 rounded-lg border border-white/15 bg-black/70 px-2.5 py-1 font-mono text-[11px] font-bold text-white backdrop-blur-sm">
                    Booking #{booking.id}
                  </span>
                </div>

                {/* Middle Event Info */}
                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {booking.event && (
                        <span className="rounded-full border border-white/10 bg-[#0B0A12] px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-200">
                          {booking.event.event_code}
                        </span>
                      )}
                      {booking.event && (
                        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                          {booking.event.category}
                        </span>
                      )}
                      {booking.event && booking.status === 'confirmed' && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#8B5CF6]/30 bg-[#7C3AED]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#C4B5FD]">
                          <Clock className="h-3 w-3" />
                          {getTimeBadge(booking.event.date_time)}
                        </span>
                      )}
                    </div>

                    <h2 className="mt-2.5 text-xl font-extrabold tracking-tight text-white">
                      {booking.event?.name ?? `Event #${booking.event_id}`}
                    </h2>

                    {booking.event && (
                      <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-medium text-slate-400">
                        <span className="inline-flex items-center gap-1.5 text-slate-300">
                          <MapPin className="h-3.5 w-3.5 text-[#A78BFA]" />
                          {booking.event.venue}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#A78BFA]" />
                          {formatDateTime(booking.event.date_time)}
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="mt-4 text-[11px] font-medium text-slate-500">
                    Reserved on {formatDateTime(booking.booked_at)}
                  </p>
                </div>

                {/* Perforated Tear-Off Action Stub */}
                <div className="relative flex flex-row items-center justify-between gap-4 border-t-2 border-dashed border-white/15 bg-[#1B1927]/80 p-5 md:w-60 md:flex-col md:items-stretch md:justify-center md:border-l-2 md:border-t-0">
                  <div className="hidden md:block">
                    <span className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full bg-[#09090D]" />
                    <span className="absolute -bottom-2.5 -left-2.5 h-5 w-5 rounded-full bg-[#09090D]" />
                  </div>

                  <div className="md:text-center">
                    <span className="inline-block rounded-full border border-white/15 bg-[#0B0A12] px-3 py-0.5 text-[11px] font-bold text-slate-200">
                      {booking.tickets} {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
                    </span>
                    <p className="mt-1.5 text-2xl font-extrabold text-[#C4B5FD]">
                      {formatCurrency(booking.total_price)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 md:flex-col">
                    <button
                      type="button"
                      onClick={() => setPassTarget(booking)}
                      className="turie-btn-primary inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#7C3AED] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6D28D9]"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      View Pass
                    </button>

                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => setConfirmTarget(booking)}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-300 transition hover:bg-rose-600 hover:text-white disabled:opacity-60"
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
      )}

      {passTarget && (
        <TicketPassModal booking={passTarget} onClose={() => setPassTarget(null)} />
      )}

      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
        >
          <div className="turie-modal-pop w-full max-w-md overflow-hidden rounded-[28px] border border-white/15 bg-[#14131D] p-6 text-white shadow-2xl">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
              <XCircle className="h-6 w-6" />
            </div>
            <h2 id="cancel-dialog-title" className="text-xl font-extrabold text-white">
              Cancel Booking?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Are you sure you want to cancel your{' '}
              <strong className="text-white">{confirmTarget.tickets} ticket(s)</strong> for{' '}
              <span className="font-bold text-white">
                {confirmTarget.event?.name ?? `Event #${confirmTarget.event_id}`}
              </span>
              ? Seats will immediately be released back to the event.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="cursor-pointer rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/10 hover:text-white"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={cancellingId !== null}
                onClick={() => void handleConfirmCancel()}
                className="cursor-pointer rounded-full bg-rose-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-rose-700 disabled:opacity-60"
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
