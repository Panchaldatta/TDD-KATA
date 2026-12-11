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

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-[#071516]/[0.07] bg-white p-3.5 turie-card-shadow transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl">
      <div>
        {/* Turie Inset Rounded Photo Frame */}
        <div className="relative h-44 overflow-hidden rounded-xl bg-slate-200">
          <img
            src={getEventCoverImage(event.category)}
            alt={event.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071516]/45 via-transparent to-black/10 opacity-75 transition-opacity group-hover:opacity-100" />

          {/* Top-left Turie Pill Badge */}
          <div className="absolute left-2.5 top-2.5">
            {soldOut ? (
              <span className="rounded-md bg-[#071516] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
                Sold Out
              </span>
            ) : fillingFast ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FD4621] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
                <Flame className="h-3 w-3" />
                Filling Fast
              </span>
            ) : (
              <span className="rounded-md bg-[#FD4621] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
                {event.category}
              </span>
            )}
          </div>

          {/* Top-right Circular Wishlist / Details Heart */}
          <button
            type="button"
            onClick={() => onDetailsClick?.(event)}
            aria-label={`View details for ${event.name}`}
            className="absolute right-2.5 top-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-[#071516] shadow-sm transition-all duration-300 hover:scale-110 hover:bg-[#FD4621] hover:text-white active:scale-90"
          >
            <Heart className="h-3.5 w-3.5" />
          </button>

          {/* Bottom-left Code + Hover Quick-View Pill */}
          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
            <span className="rounded-md bg-black/55 px-2 py-0.5 font-mono text-[10px] font-bold text-white backdrop-blur-sm">
              {event.event_code}
            </span>
            {onDetailsClick && (
              <button
                type="button"
                onClick={() => onDetailsClick(event)}
                className="inline-flex translate-y-1 cursor-pointer items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#071516] opacity-90 shadow transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 hover:bg-[#FD4621] hover:text-white"
              >
                <Eye className="h-3 w-3" />
                Details
              </button>
            )}
          </div>
        </div>

        {/* Turie Card Content */}
        <div className="px-1.5 pt-3.5">
          <div className="mb-1.5 flex items-center gap-1.5">
            <div className="flex items-center gap-0.5 text-[#FFA33B]" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className="h-3 w-3 fill-current" />
              ))}
            </div>
            <span className="text-[11px] text-[#5F556A]">
              ({started ? 'Past' : 'Verified'})
            </span>
          </div>

          <h3 className="line-clamp-2 text-[16px] font-bold leading-snug text-[#071516] transition-colors group-hover:text-[#FD4621]">
            {event.name}
          </h3>

          <dl className="mt-2.5 space-y-1.5 border-b border-[#071516]/10 pb-3 text-[12px] text-[#5F556A]">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5F556A]" />
              <dd className="truncate">{event.venue}</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#5F556A]" />
                <dd>{formatDateTime(event.date_time)}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 shrink-0 text-[#5F556A]" />
                <dd className={soldOut ? 'font-bold text-rose-600' : 'font-semibold text-[#071516]'}>
                  {soldOut ? 'Sold Out' : `${event.seats_available} seats`}
                </dd>
              </div>
            </div>
            <div className="pt-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    soldOut ? 'bg-rose-400' : fillingFast ? 'bg-[#FD4621]' : 'bg-emerald-500'
                  }`}
                  style={{
                    width: `${soldOut ? 0 : Math.min(100, Math.max(10, Math.round((event.seats_available / 120) * 100)))}%`,
                  }}
                />
              </div>
            </div>
          </dl>
        </div>
      </div>

      {/* Turie Footer: Coral Price + Thin Coral Border Book Pill */}
      <div className="flex items-center justify-between gap-2 px-1.5 pb-1 pt-3">
        <div>
          <span className="block text-[11px] font-medium text-[#5F556A]">From:</span>
          <span className="text-lg font-extrabold tracking-tight text-[#FD4621]">
            {formatCurrency(event.ticket_price)}
          </span>
          <span className="ml-0.5 text-[11px] text-[#5F556A]">/seat</span>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBookClick(event)}
          className="turie-btn-outline group/btn inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#FD4621]/30 bg-white px-4 py-2 text-xs font-semibold text-[#FD4621] focus:outline-none focus:ring-2 focus:ring-[#FD4621] focus:ring-offset-1 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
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
