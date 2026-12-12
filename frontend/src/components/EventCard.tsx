import { Flame, Eye } from 'lucide-react';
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
    <article className="district-card group flex flex-col justify-between overflow-hidden rounded-2xl bg-white">
      <div>
        {/* District 4:5 Portrait Poster Frame */}
        <div className="relative aspect-[4/4.3] overflow-hidden bg-[#F2F2F7]">
          <img
            src={getEventCoverImage(event.category, event.image_url)}
            alt={event.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15" />

          {/* Top-left Status / Category Tag */}
          <div className="absolute left-3 top-3">
            {soldOut ? (
              <span className="rounded-md bg-[#131316]/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                Sold Out
              </span>
            ) : fillingFast ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#131316] shadow-sm">
                <Flame className="h-3 w-3" />
                Filling Fast
              </span>
            ) : (
              <span className="rounded-md bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#131316] shadow-xs">
                {event.category}
              </span>
            )}
          </div>

          {/* Bottom Overlay: Event Code & Details Link */}
          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
            <span className="rounded bg-black/60 px-2 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">
              {event.event_code}
            </span>
            {onDetailsClick && (
              <button
                type="button"
                onClick={() => onDetailsClick(event)}
                aria-label={`View details for ${event.name}`}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#131316] shadow-sm transition hover:bg-[#131316] hover:text-white"
              >
                <Eye className="h-3 w-3" />
                Details
              </button>
            )}
          </div>
        </div>

        {/* District Clean Typography Metadata below Poster */}
        <div className="px-4 pt-3.5">
          <p className="text-[12px] font-semibold text-[#9C721A]">
            {formatDateTime(event.date_time)}
          </p>

          <h3 className="mt-1 line-clamp-2 text-[15px] font-bold leading-snug text-[#131316] transition-colors group-hover:text-[#6445F5]">
            {event.name}
          </h3>

          <p className="mt-1 truncate text-[13px] text-[#6E6E77]">{event.venue}</p>
        </div>
      </div>

      {/* Footer Price Onwards + Book Action */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F1F1F5] px-4 py-3">
        <div>
          <p className="text-[13px] font-bold text-[#131316]">
            {formatCurrency(event.ticket_price)} <span className="font-normal text-[#6E6E77]">onwards</span>
          </p>
          <p
            className={`text-[11px] font-semibold ${
              soldOut ? 'text-rose-600' : fillingFast ? 'text-amber-700' : 'text-[#6E6E77]'
            }`}
          >
            {soldOut ? 'No seats left' : `${event.seats_available} seats available`}
          </p>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBookClick(event)}
          className="turie-btn-primary shrink-0 cursor-pointer rounded-xl bg-[#131316] px-4 py-2 text-xs font-bold text-white hover:bg-[#6445F5] focus:outline-none focus:ring-2 focus:ring-[#6445F5] focus:ring-offset-1 disabled:cursor-not-allowed disabled:bg-[#EAEAEF] disabled:text-[#8E8E98] disabled:shadow-none"
        >
          {started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book'}
        </button>
      </div>
    </article>
  );
}
