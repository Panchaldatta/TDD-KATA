import { Calendar, CheckCircle2, Clock, MapPin, ShieldCheck, Tag, Ticket, Users, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime, isPastDate } from '../utils/format';

interface EventDetailModalProps {
  event: EventItem;
  onClose: () => void;
  onBook: (event: EventItem) => void;
}

const BANNER_THEMES: Record<string, string> = {
  concert: 'from-[#FF6B00] via-rose-500 to-purple-600',
  conference: 'from-[#222531] via-indigo-700 to-blue-600',
  sports: 'from-emerald-600 via-teal-600 to-cyan-600',
  theatre: 'from-amber-500 via-orange-500 to-rose-500',
};

function getTimeUntil(isoString: string): string {
  const diffMs = new Date(isoString).getTime() - Date.now();
  if (diffMs <= 0) return 'Already started';
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 24) return `Starts in ${Math.max(1, hours)} hr`;
  const days = Math.ceil(hours / 24);
  return `In ${days} ${days === 1 ? 'day' : 'days'}`;
}

export function EventDetailModal({ event, onClose, onBook }: EventDetailModalProps) {
  const soldOut = event.seats_available <= 0;
  const started = isPastDate(event.date_time);
  const disabled = soldOut || started;
  const banner = BANNER_THEMES[event.category.toLowerCase()] ?? 'from-[#222531] to-slate-800';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Evenro Top Hero Banner */}
        <div className={`relative h-44 bg-gradient-to-br ${banner} p-6 text-white`}>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="absolute right-4 top-4 cursor-pointer rounded-full bg-black/30 p-2 text-white backdrop-blur-sm transition hover:bg-black/45"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold capitalize backdrop-blur-sm">
              <Tag className="h-3 w-3" />
              {event.category}
            </span>
            <span className="rounded-lg bg-black/30 px-2.5 py-1 font-mono text-xs backdrop-blur-sm">
              {event.event_code}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold">
              <Clock className="h-3 w-3" />
              {getTimeUntil(event.date_time)}
            </span>
          </div>
        </div>

        {/* Evenro Overlapping Rounded White Sheet */}
        <div className="-mt-6 rounded-t-3xl bg-white p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id="event-detail-title" className="text-2xl font-extrabold leading-snug text-[#1E202A]">
              {event.name}
            </h2>
            <span className="shrink-0 rounded-xl bg-[#FFF1E6] px-3.5 py-2 text-sm font-extrabold text-[#FF6B00]">
              {formatCurrency(event.ticket_price)}
            </span>
          </div>

          <div className="mt-4 grid gap-2.5 rounded-2xl border border-slate-100 bg-[#F8F9FB] p-4 text-sm text-slate-700">
            <div className="flex items-center gap-3">
              <MapPin className="h-4 w-4 shrink-0 text-[#FF6B00]" />
              <span className="font-medium">{event.venue}</span>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 shrink-0 text-[#FF6B00]" />
              <span>{formatDateTime(event.date_time)}</span>
            </div>
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4 shrink-0 text-[#FF6B00]" />
              <span>
                {soldOut ? (
                  <strong className="text-rose-600">Sold Out — 0 seats left</strong>
                ) : (
                  <strong>{event.seats_available} seats currently available</strong>
                )}
              </span>
            </div>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-xl bg-[#FFF1E6]/70 px-3.5 py-2.5 text-xs font-semibold text-[#9A3412]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF6B00]" />
              Instant Digital Pass after booking
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              Cancel anytime before event starts
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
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
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#222531] px-5 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition hover:bg-[#14161E] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              <Ticket className="h-4 w-4 text-[#FF6B00]" />
              {started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
