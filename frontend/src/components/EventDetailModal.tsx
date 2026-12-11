import { Calendar, CheckCircle2, ChevronLeft, Heart, MapPin, ShieldCheck, Users } from 'lucide-react';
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071516]/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="relative h-56 bg-[#071516]">
          <img
            src={getEventCoverImage(event.category)}
            alt={event.name}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="absolute left-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#071516] shadow transition hover:bg-[#FD4621] hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#FD4621] shadow">
            <Heart className="h-4 w-4 fill-current" />
          </span>
        </div>

        <div className="relative -mt-7 rounded-t-3xl bg-white p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FD4621]">
                {event.event_code} · {event.category}
              </span>
              <h2 id="event-detail-title" className="mt-1 text-2xl font-bold text-[#071516]">
                {event.name}
              </h2>
            </div>
            <span className="shrink-0 rounded-full bg-[#FD4621]/10 px-4 py-2 text-sm font-extrabold text-[#FD4621]">
              {formatCurrency(event.ticket_price)}
            </span>
          </div>

          <div className="mt-4 grid gap-2.5 rounded-2xl bg-[#F7F9F9] p-4 text-sm text-[#5F556A]">
            <div className="flex items-center gap-3">
              <MapPin className="h-4 w-4 shrink-0 text-[#FD4621]" />
              <span className="font-medium text-[#071516]">{event.venue}</span>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 shrink-0 text-[#FD4621]" />
              <span>{formatDateTime(event.date_time)}</span>
            </div>
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4 shrink-0 text-[#FD4621]" />
              <span>
                {soldOut ? (
                  <strong className="text-rose-600">Sold Out — 0 seats left</strong>
                ) : (
                  <strong className="text-[#071516]">
                    {event.seats_available} seats currently available
                  </strong>
                )}
              </span>
            </div>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-xl bg-[#FD4621]/10 px-3.5 py-2.5 text-xs font-semibold text-[#071516]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FD4621]" />
              Instant Digital Pass after booking
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-[#EBF8EB] px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              Free pre-showtime cancellation
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-full border border-slate-200 px-5 py-3 text-xs font-bold text-[#071516] transition hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                onClose();
                onBook(event);
              }}
              className="flex-1 cursor-pointer rounded-full bg-[#FD4621] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-[#FD4621]/25 transition hover:bg-[#E52700] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
            >
              {started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
