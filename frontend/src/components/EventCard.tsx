import { Calendar, Flame, Heart, Info, MapPin } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime, getEventCoverImage, isPastDate } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
  onDetailsClick?: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick, onDetailsClick }: EventCardProps) {
  const soldOut = event.seats_available <= 0;
  const started = isPastDate(event.date_time);
  const disabled = soldOut || started;
  const fillingFast = !soldOut && !started && event.seats_available <= 20;

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-[24px] bg-white p-3.5 shadow-[0_10px_28px_rgba(17,24,39,0.07)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(17,24,39,0.11)]">
      <div>
        {/* Real Event Photography Cover (Evenro 12_Home Style) */}
        <div className="relative h-44 overflow-hidden rounded-2xl bg-slate-200">
          <img
            src={getEventCoverImage(event.category)}
            alt={event.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15" />

          <div className="absolute left-3 top-3 flex items-center gap-1.5">
            <span className="rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold capitalize text-white backdrop-blur-sm">
              {event.category}
            </span>
            <span className="rounded-full bg-white/90 px-2 py-0.5 font-mono text-[10px] font-bold text-[#1E202A]">
              {event.event_code}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onDetailsClick?.(event)}
            aria-label={`View details for ${event.name}`}
            className="absolute right-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-[#FF6B00]"
          >
            <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
          </button>

          {fillingFast && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#FF6B00] px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
              <Flame className="h-3 w-3" />
              Filling Fast
            </span>
          )}

          <span className="absolute bottom-3 right-3 rounded-xl bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#FF6B00] shadow">
            {formatCurrency(event.ticket_price)}
          </span>
        </div>

        <div className="px-1 pt-3.5">
          <h3 className="line-clamp-1 text-base font-extrabold text-[#1E202A] transition-colors group-hover:text-[#FF6B00]">
            {event.name}
          </h3>

          <dl className="mt-2 space-y-1.5 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#FF6B00]" />
              <dd className="truncate font-medium text-slate-600">
                {formatDateTime(event.date_time)}
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FF6B00]" />
              <dd className="truncate font-medium text-slate-600">{event.venue}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Bottom Row: Overlapping Seat Badges + Details + Charcoal CTA */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 px-1 pt-3">
        <div className="flex items-center gap-2">
          <div className="flex -space-x-2" aria-hidden="true">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-indigo-500 text-[10px] font-bold text-white">
              A
            </span>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-[10px] font-bold text-white">
              R
            </span>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#FF6B00] text-[9px] font-extrabold text-white">
              {soldOut ? '0' : `${event.seats_available}`}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            {soldOut ? (
              <span className="text-rose-600">Sold Out</span>
            ) : (
              `${event.seats_available} seats left`
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {onDetailsClick && (
            <button
              type="button"
              onClick={() => onDetailsClick(event)}
              aria-label={`Details for ${event.name}`}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-[11px] font-bold text-[#222531] transition hover:bg-slate-50"
            >
              <Info className="h-3.5 w-3.5" />
              Details
            </button>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={() => onBookClick(event)}
            className="cursor-pointer rounded-xl bg-[#222531] px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-sm transition hover:bg-[#14161E] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book'}
          </button>
        </div>
      </div>
    </article>
  );
}
