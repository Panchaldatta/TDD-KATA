import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, MapPin, QrCode, Ticket, XCircle } from 'lucide-react';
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
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-6 turie-card-shadow sm:flex-row sm:items-center">
        <div>
          <span className="turie-script text-lg text-[#FD4621]">Your reservations</span>
          <h1 className="text-2xl font-bold tracking-tight text-[#071516] sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-[#5F556A]">
            View your digital passes and manage upcoming event tickets.
          </p>
        </div>

        <div
          className="inline-flex rounded-full bg-[#F2F5F5] p-1"
          role="group"
          aria-label="Filter bookings by status"
        >
          {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wide transition ${
                statusFilter === tab
                  ? 'bg-[#FD4621] text-white shadow-sm'
                  : 'text-[#5F556A] hover:text-[#071516]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 turie-card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5F556A]">
            Total Bookings
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#071516]">{bookings.length}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 turie-card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5F556A]">
            Confirmed Tickets
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
            {activeTickets}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-5 turie-card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5F556A]">
            Active Spend
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#FD4621]">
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
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-9 w-9 text-[#FD4621]" />
          <p className="mt-2 text-base font-bold text-[#071516]">No bookings found</p>
          <p className="mt-1 text-sm text-[#5F556A]">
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
                className="flex flex-col justify-between gap-4 overflow-hidden rounded-2xl bg-white p-4 turie-card-shadow transition hover:-translate-y-0.5 hover:shadow-lg sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={getEventCoverImage(booking.event?.category ?? 'concert')}
                    alt={booking.event?.name ?? 'Booked event'}
                    className="hidden h-24 w-24 shrink-0 rounded-xl object-cover sm:block"
                  />

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                          booking.status === 'confirmed'
                            ? 'bg-[#EBF8EB] text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {booking.status}
                      </span>
                      {booking.event && (
                        <span className="font-mono text-xs text-[#5F556A]">
                          {booking.event.event_code}
                        </span>
                      )}
                      {booking.event && booking.status === 'confirmed' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FD4621]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#FD4621]">
                          <Clock className="h-3 w-3" />
                          {getTimeBadge(booking.event.date_time)}
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg font-bold text-[#071516]">
                      {booking.event?.name ?? `Event #${booking.event_id}`}
                    </h2>

                    {booking.event && (
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-[#5F556A]">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#FD4621]" />
                          {booking.event.venue}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#FD4621]" />
                          {formatDateTime(booking.event.date_time)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs font-semibold text-[#5F556A]">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="text-lg font-extrabold text-[#071516]">
                      {formatCurrency(booking.total_price)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPassTarget(booking)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#FD4621]/30 bg-white px-4 py-2 text-xs font-bold text-[#FD4621] transition hover:bg-[#FD4621] hover:text-white"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      View Pass
                    </button>

                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => setConfirmTarget(booking)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-60"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071516]/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h2 id="cancel-dialog-title" className="text-lg font-bold text-[#071516]">
              Cancel Booking?
            </h2>
            <p className="mt-2 text-sm text-[#5F556A]">
              Are you sure you want to cancel your {confirmTarget.tickets} ticket(s) for{' '}
              <span className="font-bold text-[#071516]">
                {confirmTarget.event?.name ?? `Event #${confirmTarget.event_id}`}
              </span>
              ? Seats will immediately be released back to the event.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="cursor-pointer rounded-full border border-slate-200 px-5 py-2.5 text-xs font-bold text-[#071516] hover:bg-slate-50"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={cancellingId !== null}
                onClick={() => void handleConfirmCancel()}
                className="cursor-pointer rounded-full bg-rose-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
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
