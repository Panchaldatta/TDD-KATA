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
  const meterPercent = soldOut
    ? 0
    : Math.min(100, Math.max(8, Math.round((event.seats_available / 120) * 100)));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
    >
      <div className="turie-modal-pop max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-white/15 bg-[#14131D] text-white shadow-2xl">
        {/* Stage Header */}
        <div className="relative h-64 bg-[#09090D]">
          <img
            src={getEventCoverImage(event.category)}
            alt={event.name}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14131D] via-[#14131D]/45 to-black/30" />

          <div className="absolute inset-x-5 top-5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close event details"
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-3.5 text-xs font-bold text-white backdrop-blur-md transition hover:border-[#8B5CF6] hover:bg-[#7C3AED]"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider shadow-md ${
                started
                  ? 'border border-white/15 bg-black/70 text-slate-300'
                  : soldOut
                    ? 'border border-rose-500/40 bg-rose-600/90 text-white'
                    : fillingFast
                      ? 'bg-amber-400 text-black'
                      : 'border border-emerald-500/30 bg-emerald-500/20 text-emerald-300 backdrop-blur-md'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {started ? 'Event Started' : soldOut ? 'Sold Out' : fillingFast ? 'Filling Fast' : 'Tickets Live'}
            </span>
          </div>

          <div className="absolute inset-x-6 bottom-5">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#7C3AED] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                {event.event_code}
              </span>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-200 backdrop-blur-sm">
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
            <div className="space-y-3.5 rounded-2xl border border-white/[0.08] bg-[#0B0A12] p-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7C3AED]/20 text-[#A78BFA]">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Venue &amp; Gate</p>
                  <p className="text-sm font-bold text-white">{event.venue}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-white/[0.07] pt-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7C3AED]/20 text-[#A78BFA]">
                  <Calendar className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Date &amp; Showtime</p>
                  <p className="text-sm font-bold text-white">{formatDateTime(event.date_time)}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="h-3 w-3 text-[#A78BFA]" />
                    Doors open 45 mins prior to showtime
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#0B0A12] p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <Users className="h-4 w-4 text-[#A78BFA]" />
                  Live Seat Inventory
                </span>
                <span
                  className={`text-xs font-extrabold ${
                    soldOut ? 'text-rose-400' : fillingFast ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {soldOut ? 'Sold Out — 0 seats left' : `${event.seats_available} seats currently available`}
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    soldOut ? 'bg-rose-500' : fillingFast ? 'bg-amber-400' : 'bg-[#8B5CF6]'
                  }`}
                  style={{ width: `${meterPercent}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Seats lock atomically at checkout so your passes are guaranteed.
              </p>
            </div>
          </div>

          {/* Right: Pass Box & Actions */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#1B1927] p-5 sm:col-span-5">
            <div>
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pass Tier</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-white">
                    <Ticket className="h-4 w-4 text-[#A78BFA]" />
                    Standard Entry
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Price</p>
                  <p className="text-2xl font-extrabold text-[#C4B5FD]">
                    {formatCurrency(event.ticket_price)}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center gap-2 rounded-xl border border-[#8B5CF6]/25 bg-[#7C3AED]/15 px-3 py-2.5 text-xs font-semibold text-violet-100">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#A78BFA]" />
                  Instant Digital Pass after booking
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-xs font-semibold text-emerald-200">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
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
                className="turie-btn-primary w-full cursor-pointer rounded-full bg-[#7C3AED] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6D28D9] disabled:cursor-not-allowed disabled:bg-white/[0.08] disabled:text-slate-500 disabled:shadow-none"
              >
                {started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full cursor-pointer rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/10 hover:text-white"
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
