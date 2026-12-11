import { Calendar, CheckCircle2, Clock, MapPin, ShieldCheck, Tag, Ticket, Users, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime, isPastDate } from '../utils/format';

interface EventDetailModalProps {
  event: EventItem;
  onClose: () => void;
  onBook: (event: EventItem) => void;
}

const BANNER_THEMES: Record<string, string> = {
  concert: 'from-fuchsia-600 via-purple-600 to-indigo-600',
  conference: 'from-indigo-600 via-blue-600 to-cyan-600',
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
  const banner = BANNER_THEMES[event.category.toLowerCase()] ?? 'from-slate-700 to-slate-900';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className={`relative bg-gradient-to-r ${banner} p-6 text-white`}>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="absolute right-4 top-4 cursor-pointer rounded-xl bg-white/15 p-1.5 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold capitalize backdrop-blur-sm">
              <Tag className="h-3 w-3" />
              {event.category}
            </span>
            <span className="rounded-lg bg-black/25 px-2.5 py-0.5 font-mono text-xs backdrop-blur-sm">
              {event.event_code}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">
              <Clock className="h-3 w-3" />
              {getTimeUntil(event.date_time)}
            </span>
          </div>

          <h2 id="event-detail-title" className="mt-3 text-2xl font-extrabold leading-snug">
            {event.name}
          </h2>
        </div>

        <div className="space-y-5 p-6">
          <div className="grid gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-700">
            <div className="flex items-center gap-3">
              <MapPin className="h-4 w-4 shrink-0 text-indigo-600" />
              <span className="font-medium">{event.venue}</span>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>{formatDateTime(event.date_time)}</span>
            </div>
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                {soldOut ? (
                  <strong className="text-rose-600">Sold Out — 0 seats left</strong>
                ) : (
                  <strong>{event.seats_available} seats currently available</strong>
                )}
              </span>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              Instant Digital Pass after booking
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs font-medium text-indigo-900">
              <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600" />
              Cancel anytime before event starts
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Ticket Price
              </p>
              <p className="text-2xl font-extrabold text-slate-900">
                {formatCurrency(event.ticket_price)}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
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
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                <Ticket className="h-4 w-4" />
                {started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
