import { Calendar, Flame, MapPin, Tag, Users } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime, isPastDate } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

const CATEGORY_THEMES: Record<string, { banner: string; badge: string }> = {
  concert: {
    banner: 'from-fuchsia-600 via-purple-600 to-indigo-600',
    badge: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
  },
  conference: {
    banner: 'from-indigo-600 via-blue-600 to-cyan-600',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  sports: {
    banner: 'from-emerald-600 via-teal-600 to-cyan-600',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  theatre: {
    banner: 'from-amber-500 via-orange-500 to-rose-500',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

export function EventCard({ event, onBookClick }: EventCardProps) {
  const soldOut = event.seats_available <= 0;
  const started = isPastDate(event.date_time);
  const disabled = soldOut || started;
  const fillingFast = !soldOut && !started && event.seats_available <= 20;

  const theme = CATEGORY_THEMES[event.category.toLowerCase()] ?? {
    banner: 'from-slate-700 to-slate-900',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const eventDate = new Date(event.date_time);
  const monthLabel = eventDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  const dayLabel = eventDate.getDate();

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      {/* Category Cover Header */}
      <div>
        <div className={`relative h-24 bg-gradient-to-r ${theme.banner} p-4 text-white`}>
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold capitalize backdrop-blur-sm">
              <Tag className="h-3 w-3" />
              {event.category}
            </span>
            <span className="rounded-lg bg-black/25 px-2 py-0.5 font-mono text-[11px] font-medium backdrop-blur-sm">
              {event.event_code}
            </span>
          </div>

          {/* Date Tile Overlay */}
          <div className="absolute -bottom-5 left-4 flex h-12 w-12 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-900 shadow-sm">
            <span className="text-[10px] font-bold leading-none text-indigo-600">
              {monthLabel}
            </span>
            <span className="text-base font-extrabold leading-tight">{dayLabel}</span>
          </div>

          {fillingFast && (
            <span className="absolute -bottom-3 right-4 inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 shadow-sm">
              <Flame className="h-3 w-3 text-amber-600" />
              Filling Fast
            </span>
          )}
        </div>

        <div className="p-5 pt-7">
          <h3 className="line-clamp-2 text-lg font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
            {event.name}
          </h3>

          <dl className="mt-3 space-y-1.5 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
              <dd className="truncate">{event.venue}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
              <dd>{formatDateTime(event.date_time)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-slate-400" />
              <dd>
                {soldOut ? (
                  <span className="font-semibold text-rose-600">Sold Out</span>
                ) : (
                  <span className={fillingFast ? 'font-semibold text-amber-700' : ''}>
                    {event.seats_available} seats available
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3.5">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Per Ticket
          </p>
          <p className="text-lg font-extrabold text-slate-900">
            {formatCurrency(event.ticket_price)}
          </p>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBookClick(event)}
          className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          {started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book'}
        </button>
      </div>
    </article>
  );
}
