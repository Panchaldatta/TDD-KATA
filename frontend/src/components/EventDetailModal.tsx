import { useEffect } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  ShieldCheck,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime, getEventCoverImage, isPastDate } from '../utils/format';

interface EventDetailModalProps {
  event: EventItem;
  onClose: () => void;
  onBook: (event: EventItem) => void;
}

export function EventDetailModal({ event, onClose, onBook }: EventDetailModalProps) {
  const soldOut = event.seats_available <= 0;
  const started = isPastDate(event.date_time);
  const disabled = soldOut || started;
  const fillingFast = !soldOut && !started && event.seats_available <= 15;
  const meterPercent = soldOut
    ? 0
    : Math.min(100, Math.max(8, Math.round((event.seats_available / 120) * 100)));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#131316]/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="turie-modal-pop no-scrollbar max-h-[92vh] w-full max-w-[760px] overflow-y-auto rounded-[28px] border border-white/15 bg-white text-[#131316] shadow-[0_32px_90px_-20px_rgba(19,19,22,0.55)]">
        {/* Cinematic District Stage Banner */}
        <div className="relative h-56 overflow-hidden bg-[#131316] sm:h-64">
          <img
            src={getEventCoverImage(event.category, event.image_url)}
            alt={event.name}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131316] via-[#131316]/45 to-black/35" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#131316]/65 via-transparent to-transparent" />

          {/* Floating Header Bar */}
          <div className="absolute inset-x-5 top-4 flex items-center justify-between gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider shadow-sm backdrop-blur-md ${
                started
                  ? 'bg-black/65 text-white/90'
                  : soldOut
                    ? 'bg-rose-600/95 text-white'
                    : fillingFast
                      ? 'bg-amber-400 text-[#131316]'
                      : 'bg-white/95 text-[#131316]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  started
                    ? 'bg-slate-400'
                    : soldOut
                      ? 'bg-white'
                      : fillingFast
                        ? 'animate-pulse bg-amber-950'
                        : 'animate-pulse bg-emerald-500'
                }`}
              />
              {started ? 'Event Started' : soldOut ? 'Sold Out' : fillingFast ? 'Filling Fast' : 'Tickets Live'}
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close event details"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition hover:border-white hover:bg-white hover:text-[#131316]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Title & Tags Over Scrim */}
          <div className="absolute inset-x-6 bottom-5 text-white">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#6445F5] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
                {event.event_code}
              </span>
              <span className="rounded-md border border-white/20 bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                {event.category}
              </span>
            </div>
            <h2
              id="event-detail-title"
              className="max-w-xl text-2xl font-extrabold leading-tight tracking-tight sm:text-[30px]"
            >
              {event.name}
            </h2>
          </div>
        </div>

        {/* Clean Two-Column Content */}
        <div className="grid gap-5 p-5 sm:grid-cols-12 sm:p-6">
          {/* Left Column: Schedule, Venue & Seat Meter */}
          <div className="flex flex-col justify-between gap-4 sm:col-span-7">
            <div className="divide-y divide-[#EFEFF5] rounded-2xl border border-[#E8E8F0] bg-[#FAFAFC]">
              <div className="flex items-start gap-3.5 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#6445F5] shadow-sm ring-1 ring-[#E8E8F0]">
                  <MapPin className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E6E77]">
                    Venue &amp; Gate
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#131316]">{event.venue}</p>
                  <p className="mt-0.5 text-xs text-[#6E6E77]">Mobile &amp; QR gate entry supported</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#6445F5] shadow-sm ring-1 ring-[#E8E8F0]">
                  <Calendar className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E6E77]">
                    Date &amp; Showtime
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#131316]">{formatDateTime(event.date_time)}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#6E6E77]">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#6445F5]" />
                    Doors open 45 mins prior to showtime
                  </p>
                </div>
              </div>
            </div>

            {/* Live Seat Inventory Card */}
            <div className="rounded-2xl border border-[#E8E8F0] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.12em] text-[#6E6E77]">
                  <Users className="h-3.5 w-3.5 text-[#6445F5]" />
                  Live Inventory
                </span>
                <span
                  className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    soldOut
                      ? 'bg-rose-50 text-rose-700'
                      : fillingFast
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {soldOut ? 'Sold Out (0 left)' : `${event.seats_available} seats available`}
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFEFF5]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    soldOut ? 'bg-rose-400' : fillingFast ? 'bg-amber-400' : 'bg-[#6445F5]'
                  }`}
                  style={{ width: `${meterPercent}%` }}
                />
              </div>

              <p className="mt-2.5 text-xs text-[#6E6E77]">
                Seats lock atomically at checkout so your passes are never double-booked.
              </p>
            </div>
          </div>

          {/* Right Column: Ticket Checkout Summary */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E4E4EE] bg-[#FAFAFC] p-5 sm:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F0FF] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6445F5]">
                  <Ticket className="h-3 w-3" />
                  Standard Entry
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6E6E77]">
                  Per Pass
                </span>
              </div>

              <div className="mt-3 border-b border-dashed border-[#DCDCE6] pb-4">
                <p className="text-3xl font-extrabold tracking-tight tabular-nums text-[#131316]">
                  {formatCurrency(event.ticket_price)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E6E77]">Instant seat lock · No hidden charges</p>
              </div>

              <ul className="mt-4 space-y-2.5 text-xs font-medium text-[#131316]">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6445F5]" />
                  <span>Instant Digital Pass after booking</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <QrCode className="h-4 w-4 shrink-0 text-[#6445F5]" />
                  <span>Scannable QR pass inside My Bookings</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Free cancellation before showtime</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                onClose();
                onBook(event);
              }}
              className="turie-btn-primary mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#131316] px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6445F5] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
            >
              <span>{started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets'}</span>
              {!disabled && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
