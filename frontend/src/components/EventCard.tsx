import { Calendar, Clock, Flame, Info, MapPin, Tag, Users } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime, isPastDate } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
  onDetailsClick?: (event: EventItem) => void;
}

const CATEGORY_THEMES: Record<string, { banner: string }> = {
  concert: { banner: 'from-[#FF6B00] via-rose-500 to-purple-600' },
  conference: { banner: 'from-[#222531] via-indigo-700 to-blue-600' },
  sports: { banner: 'from-emerald-600 via-teal-600 to-cyan-600' },
  theatre: { banner: 'from-amber-500 via-orange-500 to-rose-500' },
};

function getCountdownLabel(isoString: string): string {
  const diffMs = new Date(isoString).getTime() - Date.now();
  if (diffMs <= 0) return 'Started';
  const days = Math.ceil(diffMs / 86_400_000);
  if (days <= 1) return 'Within 24h';
  return `In ${days}d`;
}

export function EventCard({ event, onBookClick, onDetailsClick }: EventCardProps) {
  const soldOut = event.seats_available <= 0;
  const started = isPastDate(event.date_time);
  const disabled = soldOut || started;
  const fillingFast = !soldOut && !started && event.seats_available <= 20;

  const theme = CATEGORY_THEMES[event.category.toLowerCase()] ?? {
    banner: 'from-[#222531] to-slate-800',
  };

  const eventDate = new Date(event.date_time);
  const monthLabel = eventDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  const dayLabel = eventDate.getDate();
  const capacityPct = Math.min(100, Math.round((event.seats_available / 120) * 100));

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/75 bg-white p-3.5 shadow-[0_8px_24px_rgba(17,24,39,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(17,24,39,0.09)]">
      <div>
        {/* Evenro Inset Cover Artwork */}
        <div className={`relative h-32 overflow-hidden rounded-2xl bg-gradient-to-br ${theme.banner} p-3.5 text-white`}>
          <svg
            aria-hidden="true"
            viewBox="0 0 200 100"
            className="pointer-events-none absolute right-0 top-0 h-full w-44 opacity-20"
          >
            <circle cx="155" cy="25" r="45" fill="white" />
            <circle cx="115" cy="85" r="35" fill="white" />
          </svg>

          <div className="relative flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold capitalize backdrop-blur-sm">
              <Tag className="h-3 w-3" />
              {event.category}
            </span>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-black/30 px-2 py-0.5 text-[11px] font-medium backdrop-blur-sm">
                <Clock className="h-3 w-3" />
                {getCountdownLabel(event.date_time)}
              </span>
              <span className="rounded-lg bg-black/30 px-2 py-0.5 font-mono text-[11px] font-medium backdrop-blur-sm">
                {event.event_code}
              </span>
            </div>
          </div>

          <div className="absolute bottom-3 left-3.5 flex h-11 w-11 flex-col items-center justify-center rounded-xl bg-white text-[#1E202A] shadow">
            <span className="text-[10px] font-extrabold leading-none text-[#FF6B00]">
              {monthLabel}
            </span>
            <span className="text-sm font-extrabold leading-tight">{dayLabel}</span>
          </div>

          {fillingFast && (
            <span className="absolute bottom-3 right-3.5 inline-flex items-center gap-1 rounded-full bg-[#FFF1E6] px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B00] shadow-sm">
              <Flame className="h-3 w-3" />
              Filling Fast
            </span>
          )}
        </div>

        <div className="px-1.5 pt-4">
          <h3 className="line-clamp-2 text-lg font-extrabold text-[#1E202A] transition-colors group-hover:text-[#FF6B00]">
            {event.name}
          </h3>

          <dl className="mt-2.5 space-y-1.5 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-[#FF6B00]" />
              <dd>{formatDateTime(event.date_time)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-[#FF6B00]" />
              <dd className="truncate">{event.venue}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-slate-400" />
              <dd>
                {soldOut ? (
                  <span className="font-semibold text-rose-600">Sold Out</span>
                ) : (
                  <span className={fillingFast ? 'font-semibold text-[#FF6B00]' : ''}>
                    {event.seats_available} seats available
                  </span>
                )}
              </dd>
            </div>
          </dl>

          <div className="mt-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${soldOut ? 0 : Math.max(8, capacityPct)}%` }}
                className={`h-full rounded-full transition-all ${
                  soldOut
                    ? 'bg-rose-400'
                    : fillingFast
                      ? 'bg-[#FF6B00]'
                      : 'bg-emerald-500'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 px-1.5 pt-3.5">
        <span className="rounded-xl bg-[#FFF1E6] px-3 py-1.5 text-sm font-extrabold text-[#FF6B00]">
          {formatCurrency(event.ticket_price)}
        </span>

        <div className="flex items-center gap-2">
          {onDetailsClick && (
            <button
              type="button"
              onClick={() => onDetailsClick(event)}
              aria-label={`View details for ${event.name}`}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#222531] transition hover:bg-slate-50"
            >
              <Info className="h-3.5 w-3.5" />
              Details
            </button>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={() => onBookClick(event)}
            className="cursor-pointer rounded-xl bg-[#222531] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white shadow-sm transition hover:bg-[#14161E] focus:outline-none focus:ring-2 focus:ring-[#FF6B00] focus:ring-offset-1 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book'}
          </button>
        </div>
      </div>
    </article>
  );
}
