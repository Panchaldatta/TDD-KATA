import { Bookmark, Calendar, CheckCircle2, ChevronLeft, Heart, MapPin, ShieldCheck, Users } from 'lucide-react';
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-[32px] bg-white shadow-2xl">
        {/* Evenro 14_Event Details Full-Bleed Top Photograph */}
        <div className="relative h-56 bg-slate-900">
          <img
            src={getEventCoverImage(event.category)}
            alt={event.name}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="absolute left-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 backdrop-blur-sm">
            <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
          </span>
        </div>

        {/* Evenro Overlapping Rounded Bottom Sheet */}
        <div className="relative -mt-7 rounded-t-[28px] bg-white p-6">
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" aria-hidden="true" />

          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF6B00]">
                {event.event_code} · {event.category}
              </span>
              <h2 id="event-detail-title" className="mt-0.5 text-xl font-extrabold text-[#1E202A]">
                {event.name}
              </h2>
            </div>
            <span className="shrink-0 rounded-xl bg-[#FFF1E6] px-3.5 py-2 text-sm font-extrabold text-[#FF6B00]">
              {formatCurrency(event.ticket_price)}
            </span>
          </div>

          <div className="mt-3.5 space-y-2 text-xs font-medium text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-[#FF6B00]" />
              <span>{event.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-[#FF6B00]" />
              <span>{formatDateTime(event.date_time)}</span>
            </div>
          </div>

          {/* Seat Availability Row (Evenro Attendee Stack Pattern) */}
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#F8F9FB] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-[#FF6B00]" />
              <span className="text-xs font-bold text-[#1E202A]">
                {soldOut ? 'Sold Out (0 seats)' : `${event.seats_available} seats available`}
              </span>
            </div>
            <div className="flex -space-x-2" aria-hidden="true">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-indigo-500 text-[10px] font-bold text-white">
                A
              </span>
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-[10px] font-bold text-white">
                M
              </span>
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#FF6B00] text-[9px] font-extrabold text-white">
                +
              </span>
            </div>
          </div>

          {/* Organiser + Description */}
          <div className="mt-4 flex items-center gap-3 border-y border-slate-100 py-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#222531] text-xs font-extrabold text-white">
              EP
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E202A]">EventPulse Official</p>
              <p className="text-xs text-slate-400">Verified Event Organiser</p>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[#1E202A]">
              Highlights
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-xl bg-[#FFF1E6]/70 px-3 py-2 text-[11px] font-semibold text-[#9A3412]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#FF6B00]" />
                Instant Digital Pass after booking
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                Free pre-showtime cancellation
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl border border-slate-200 text-slate-600 transition hover:bg-slate-50"
            >
              <Bookmark className="h-5 w-5" />
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                onClose();
                onBook(event);
              }}
              className="flex-1 cursor-pointer rounded-2xl bg-[#222531] py-3.5 text-sm font-extrabold uppercase tracking-wider text-white shadow-md transition hover:bg-[#14161E] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
