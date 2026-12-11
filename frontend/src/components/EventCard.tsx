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
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#071516]/8 bg-white turie-card-shadow transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl">
      <div>
        {/* Turie tp-tour-item Thumbnail with Zoom + Scrim + Hover Meta Toolbar */}
        <div className="relative h-56 overflow-hidden bg-slate-200">
          <img
            src={getEventCoverImage(event.category)}
            alt={event.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071516]/60 via-[#071516]/10 to-black/15 opacity-85 transition-opacity group-hover:opacity-100" />

          {/* Top-left Status / Category Pill */}
          <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5">
            {soldOut ? (
              <span className="rounded-full bg-[#071516] px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                Sold Out
              </span>
            ) : fillingFast ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FD4621] px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                <Flame className="h-3 w-3" />
                Filling Fast
              </span>
            ) : (
              <span className="rounded-full bg-[#FD4621] px-3 py-1 text-[11px] font-bold capitalize text-white shadow-sm">
                {event.category}
              </span>
            )}
          </div>

          {/* Top-right Circular Wishlist / Details Button */}
          <button
            type="button"
            onClick={() => onDetailsClick?.(event)}
            aria-label={`View details for ${event.name}`}
            className="absolute right-3.5 top-3.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#071516] shadow-sm backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:bg-[#FD4621] hover:text-white active:scale-90"
          >
            <Heart className="h-4 w-4" />
          </button>

          {/* Bottom-left Code + Turie Hover Media Meta Bar */}
          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2">
            <span className="rounded-lg bg-black/60 px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-white backdrop-blur-sm">
              {event.event_code}
            </span>

            {onDetailsClick && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onDetailsClick(event)}
                  className="inline-flex translate-y-1 cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#071516] opacity-95 shadow-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 hover:bg-[#FD4621] hover:text-white"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Details
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Turie Card Content */}
        <div className="p-5 pb-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-0.5 text-[#FFA33B]" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className="h-3.5 w-3.5 fill-current" />
              ))}
            </div>
            <span className="rounded-full bg-[#EBF8EB] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
              {started ? 'Completed' : 'Verified Live'}
            </span>
          </div>

          <h3 className="line-clamp-2 text-lg font-extrabold leading-snug text-[#071516] transition-colors group-hover:text-[#FD4621]">
            {event.name}
          </h3>

          <dl className="mt-3.5 space-y-2 border-b border-[#071516]/10 pb-4 text-xs text-[#5F556A]">
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FD4621]" />
              <dd className="truncate font-medium">{event.venue}</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#FD4621]" />
                <dd>{formatDateTime(event.date_time)}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 shrink-0 text-[#FD4621]" />
                <dd className={soldOut ? 'font-bold text-rose-600' : 'font-bold text-[#071516]'}>
                  {soldOut ? 'Sold Out' : `${event.seats_available} seats`}
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </div>

      {/* Turie Footer: From ₹... /seat + Signature Pill Button */}
      <div className="flex items-center justify-between gap-3 px-5 pb-5">
        <div>
          <span className="block text-[11px] font-medium text-[#5F556A]">From:</span>
          <span className="text-xl font-extrabold tracking-tight text-[#071516]">
            {formatCurrency(event.ticket_price)}
          </span>
          <span className="ml-0.5 text-xs text-[#5F556A]">/seat</span>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBookClick(event)}
          className="turie-btn-outline group/btn inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#FD4621]/35 bg-white px-5 py-2.5 text-xs font-bold text-[#FD4621] focus:outline-none focus:ring-2 focus:ring-[#FD4621] focus:ring-offset-1 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
        >
          <span>{started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book'}</span>
          {!disabled && (
            <ArrowRight
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover/btn:translate-x-1"
            />
          )}
        </button>
      </div>
    </article>
  );
}
