import { Calendar, CheckCircle2, ChevronLeft, Clock, MapPin, ShieldCheck, Sparkles, Ticket, Users } from 'lucide-react';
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
  const meterPercent = soldOut ? 0 : Math.min(100, Math.max(8, Math.round((event.seats_available / 120) * 100)));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071516]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
    >
      <div className="turie-modal-pop max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-white shadow-2xl">
        {/* Stage / Cover Header */}
        <div className="relative h-64 bg-[#071516]">
          <img
            src={getEventCoverImage(event.category)}
            alt={event.name}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071516] via-[#071516]/45 to-black/30" />

          <div className="absolute inset-x-5 top-5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close event details"
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-3.5 text-xs font-bold text-[#071516] shadow-md transition hover:bg-[#FD4621] hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider shadow-md ${
                started
                  ? 'bg-slate-800/90 text-slate-200'
                  : soldOut
                  ? 'bg-rose-600 text-white'
                  : fillingFast
                  ? 'bg-[#FD4621] text-white'
                  : 'bg-[#EBF8EB] text-emerald-900'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {started ? 'Event Started' : soldOut ? 'Sold Out' : fillingFast ? 'Filling Fast' : 'Tickets Live'}
            </span>
          </div>

          <div className="absolute inset-x-6 bottom-5">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FD4621] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                {event.event_code}
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                {event.category}
              </span>
            </div>
            <h2
              id="event-detail-title"
              className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
            >
              {event.name}
            </h2>
          </div>
        </div>

        {/* Detail Split Layout */}
        <div className="grid gap-6 p-6 sm:grid-cols-12 sm:p-7">
          {/* Left: Venue, Schedule & Live Seat Inventory */}
          <div className="space-y-4 sm:col-span-7">
            <div className="rounded-2xl border border-slate-100 bg-[#F7F9F9] p-4 space-y-3.5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FD4621]/10 text-[#FD4621]">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5F556A]">Venue & Gate</p>
                  <p className="text-sm font-bold text-[#071516]">{event.venue}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-slate-200/70 pt-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FD4621]/10 text-[#FD4621]">
                  <Calendar className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5F556A]">Date & Showtime</p>
                  <p className="text-sm font-bold text-[#071516]">{formatDateTime(event.date_time)}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-[#5F556A]">
                    <Clock className="h-3 w-3 text-[#FD4621]" />
                    Doors open 45 mins prior to showtime
                  </p>
                </div>
              </div>
            </div>

            {/* Live Seat Capacity Gauge */}
            <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F556A]">
                  <Users className="h-4 w-4 text-[#FD4621]" />
                  Live Seat Inventory
                </span>
                <span
                  className={`text-xs font-extrabold ${
                    soldOut ? 'text-rose-600' : fillingFast ? 'text-[#FD4621]' : 'text-emerald-700'
                  }`}
                >
                  {soldOut ? 'Sold Out — 0 seats left' : `${event.seats_available} seats currently available`}
                </span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    soldOut ? 'bg-rose-400' : fillingFast ? 'bg-[#FD4621]' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${meterPercent}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-[#5F556A]">
                Seats lock atomically at checkout so your passes are guaranteed.
              </p>
            </div>
          </div>

          {/* Right: Pass Box & Actions */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#071516]/10 bg-[#F7F9F9] p-5 sm:col-span-5">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5F556A]">Pass Tier</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-[#071516]">
                    <Ticket className="h-4 w-4 text-[#FD4621]" />
                    Standard Entry
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5F556A]">Price</p>
                  <p className="text-2xl font-extrabold text-[#FD4621]">
                    {formatCurrency(event.ticket_price)}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center gap-2 rounded-xl bg-[#FD4621]/10 px-3 py-2.5 text-xs font-semibold text-[#071516]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FD4621]" />
                  Instant Digital Pass after booking
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-[#EBF8EB] px-3 py-2.5 text-xs font-semibold text-emerald-900">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  Free pre-showtime cancellation
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  onClose();
                  onBook(event);
                }}
                className="turie-btn-primary w-full cursor-pointer rounded-full bg-[#FD4621] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#E52700] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
              >
                {started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="turie-btn-outline w-full cursor-pointer rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-[#071516] hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
