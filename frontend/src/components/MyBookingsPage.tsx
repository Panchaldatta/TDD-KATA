import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, MapPin, QrCode, Ticket, XCircle } from 'lucide-react';
import { bookingsApi } from '../api/client';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTime, isPastDate } from '../utils/format';
import { TicketPassModal } from './TicketPassModal';

interface MyBookingsPageProps {
  onNotify?: (type: 'success' | 'error' | 'info', text: string) => void;
}

const ACCENT_STRIPE: Record<string, string> = {
  concert: 'border-l-[#FF6B00]',
  conference: 'border-l-[#222531]',
  sports: 'border-l-emerald-500',
  theatre: 'border-l-amber-500',
};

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
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1E202A]">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Access your orange digital passes and manage upcoming reservations.
          </p>
        </div>

        {/* Evenro 19_Event- Upcoming Segmented Pill Switcher */}
        <div
          className="inline-flex rounded-2xl bg-[#F3F4F6] p-1"
          role="group"
          aria-label="Filter bookings by status"
        >
          {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`cursor-pointer rounded-xl px-4 py-1.5 text-xs font-extrabold uppercase tracking-wide transition ${
                statusFilter === tab
                  ? 'bg-white text-[#FF6B00] shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Bookings
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#1E202A]">{bookings.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Confirmed Tickets
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
            {activeTickets}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Active Spend
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#FF6B00]">
            {formatCurrency(confirmedSpend)}
          </p>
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
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-9 w-9 text-[#FF6B00]" />
          <p className="mt-2 text-base font-bold text-[#1E202A]">No bookings found</p>
          <p className="mt-1 text-sm text-slate-500">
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
            const stripeClass = booking.event
              ? (ACCENT_STRIPE[booking.event.category.toLowerCase()] ?? 'border-l-slate-400')
              : 'border-l-slate-400';

            return (
              <article
                key={booking.id}
                className={`flex flex-col justify-between gap-4 overflow-hidden rounded-3xl border border-slate-200/80 border-l-4 ${stripeClass} bg-white p-5 shadow-sm transition hover:shadow-md sm:flex-row sm:items-center`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {booking.event && (
                      <span className="font-mono text-xs text-slate-500">
                        {booking.event.event_code}
                      </span>
                    )}
                    {booking.event && booking.status === 'confirmed' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1E6] px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B00]">
                        <Clock className="h-3 w-3" />
                        {getTimeBadge(booking.event.date_time)}
                      </span>
                    )}
                    <span className="text-xs text-slate-400">
                      Booked {formatDateTime(booking.booked_at)}
                    </span>
                  </div>

                  <h2 className="text-lg font-extrabold text-[#1E202A]">
                    {booking.event?.name ?? `Event #${booking.event_id}`}
                  </h2>

                  {booking.event && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-[#FF6B00]" />
                        {booking.event.venue}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-[#FF6B00]" />
                        {formatDateTime(booking.event.date_time)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-sm font-medium text-slate-500">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="text-lg font-extrabold text-[#1E202A]">
                      {formatCurrency(booking.total_price)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPassTarget(booking)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FFF1E6] px-3.5 py-2 text-sm font-bold text-[#FF6B00] transition hover:bg-orange-100"
                    >
                      <QrCode className="h-4 w-4" />
                      View Pass
                    </button>

                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => setConfirmTarget(booking)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                      >
                        <XCircle className="h-4 w-4" />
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h2 id="cancel-dialog-title" className="text-lg font-extrabold text-[#1E202A]">
              Cancel Booking?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to cancel your {confirmTarget.tickets} ticket(s) for{' '}
              <span className="font-bold text-[#1E202A]">
                {confirmTarget.event?.name ?? `Event #${confirmTarget.event_id}`}
              </span>
              ? Seats will immediately be released back to the event.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="cursor-pointer rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={cancellingId !== null}
                onClick={() => void handleConfirmCancel()}
                className="cursor-pointer rounded-2xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60"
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
