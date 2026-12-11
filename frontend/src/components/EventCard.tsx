import { ArrowRight, Calendar, Eye, Flame, Heart, MapPin, Star, Users } from 'lucide-react';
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
  const seatPercent = soldOut
    ? 0
    : Math.min(100, Math.max(10, Math.round((event.seats_available / 120) * 100)));

  return (
    <article className="district-card group flex flex-col justify-between overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1.5">
      <div>
        {/* District Poster Frame */}
        <div className="relative h-52 overflow-hidden bg-[#0B0A12]">
          <img
            src={getEventCoverImage(event.category)}
            alt={event.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14131D] via-[#14131D]/20 to-black/30" />

          {/* Top-left Status / Category Chip */}
          <div className="absolute left-3 top-3">
            {soldOut ? (
              <span className="rounded-full border border-rose-500/40 bg-[#09090D]/85 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-rose-300 backdrop-blur-md">
                Sold Out
              </span>
            ) : fillingFast ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-black shadow-lg">
                <Flame className="h-3 w-3" />
                Filling Fast
              </span>
            ) : (
              <span className="rounded-full bg-[#7C3AED]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
                {event.category}
              </span>
            )}
          </div>

          {/* Top-right Quick Details Heart */}
          <button
            type="button"
            onClick={() => onDetailsClick?.(event)}
            aria-label={`View details for ${event.name}`}
            className="absolute right-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/50 text-white backdrop-blur-md transition-all duration-200 hover:scale-110 hover:border-[#8B5CF6] hover:bg-[#7C3AED] active:scale-90"
          >
            <Heart className="h-3.5 w-3.5" />
          </button>

          {/* Bottom-left Code + Quick View Details */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
            <span className="rounded-lg border border-white/10 bg-black/65 px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-slate-200 backdrop-blur-md">
              {event.event_code}
            </span>
            {onDetailsClick && (
              <button
                type="button"
                onClick={() => onDetailsClick(event)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-black/65 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md transition hover:border-[#8B5CF6] hover:bg-[#7C3AED]"
              >
                <Eye className="h-3 w-3" />
                Details
              </button>
            )}
          </div>
        </div>

        {/* District Card Metadata */}
        <div className="px-4 pt-3.5">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 text-amber-400" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className="h-3 w-3 fill-current" />
              ))}
              <span className="ml-1 text-[11px] font-medium text-slate-400">
                ({started ? 'Past' : 'Verified'})
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#C4B5FD]">
              Zero Fee
            </span>
          </div>

          <h3 className="line-clamp-2 text-[17px] font-extrabold leading-snug text-white transition-colors group-hover:text-[#C4B5FD]">
            {event.name}
          </h3>

          <dl className="mt-3 space-y-2 border-b border-white/[0.07] pb-3.5 text-[12px] text-slate-400">
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#A78BFA]" />
              <dd className="truncate text-slate-300">{event.venue}</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#A78BFA]" />
                <dd>{formatDateTime(event.date_time)}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <dd
                  className={
                    soldOut
                      ? 'font-bold text-rose-400'
                      : fillingFast
                        ? 'font-bold text-amber-400'
                        : 'font-semibold text-emerald-400'
                  }
                >
                  {soldOut ? 'Sold Out' : `${event.seats_available} seats`}
                </dd>
              </div>
            </div>
            <div className="pt-0.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    soldOut ? 'bg-rose-500' : fillingFast ? 'bg-amber-400' : 'bg-[#8B5CF6]'
                  }`}
                  style={{ width: `${seatPercent}%` }}
                />
              </div>
            </div>
          </dl>
        </div>
      </div>

      {/* District Card Footer */}
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Starts from
          </span>
          <span className="text-lg font-extrabold tracking-tight text-white">
            {formatCurrency(event.ticket_price)}
          </span>
          <span className="ml-1 text-[11px] text-slate-400">/seat</span>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBookClick(event)}
          className="turie-btn-primary group/btn inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#7C3AED] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] focus:ring-offset-1 focus:ring-offset-[#14131D] disabled:cursor-not-allowed disabled:bg-white/[0.08] disabled:text-slate-500 disabled:shadow-none"
        >
          <span>{started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book'}</span>
          {!disabled && (
            <ArrowRight
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover/btn:translate-x-0.5"
            />
          )}
        </button>
      </div>
    </article>
  );
}
