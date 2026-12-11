import { ChevronLeft, Printer, ScanLine } from 'lucide-react';
import type { BookingItem } from '../types';
import { formatCurrency, getEventCoverImage } from '../utils/format';

interface TicketPassModalProps {
  booking: BookingItem;
  onClose: () => void;
}

const BAR_WIDTHS = [2, 4, 1, 3, 1, 2, 4, 2, 1, 3, 2, 1, 4, 2, 3, 1, 2, 4, 1, 3, 2, 4, 1, 2];

export function TicketPassModal({ booking, onClose }: TicketPassModalProps) {
  const isConfirmed = booking.status === 'confirmed';
  const refCode = `EP-${String(booking.id).padStart(5, '0')}`;

  const eventDateObj = booking.event ? new Date(booking.event.date_time) : null;
  const dateLabel = eventDateObj
    ? eventDateObj.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Scheduled';
  const timeLabel = eventDateObj
    ? eventDateObj.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '--:--';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-pass-title"
    >
      <div className="w-full max-w-[400px] rounded-[32px] bg-[#F8F9FB] p-5 shadow-2xl">
        {/* Evenro 45_Ticket Top Bar */}
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close digital ticket pass"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#1E202A] shadow-sm transition hover:bg-slate-100"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-base font-extrabold text-[#1E202A]">
            EventPulse Digital Pass
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF1E6] text-[#FF6B00]">
            <ScanLine className="h-4 w-4" />
          </span>
        </div>

        {/* Evenro 45_Ticket Iconic Vibrant Orange Card */}
        <div
          className={`rounded-[28px] p-4 shadow-lg ${
            isConfirmed ? 'bg-[#FF6B00]' : 'bg-slate-600'
          }`}
        >
          {/* Real Event Photograph Inside Orange Frame */}
          <div className="relative h-36 overflow-hidden rounded-2xl border-2 border-white/85 bg-slate-900">
            <img
              src={getEventCoverImage(booking.event?.category ?? 'concert')}
              alt={booking.event?.name ?? 'Event Ticket'}
              className="h-full w-full object-cover"
            />
            <span
              className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white backdrop-blur-sm ${
                isConfirmed ? 'bg-emerald-500/85' : 'bg-rose-500/85'
              }`}
            >
              {booking.status}
            </span>
            {booking.event && (
              <span className="absolute right-2.5 top-2.5 rounded-lg bg-black/55 px-2 py-0.5 font-mono text-[10px] font-bold text-white backdrop-blur-sm">
                {booking.event.event_code}
              </span>
            )}
          </div>

          {/* White Inner Ticket Slip */}
          <div className="relative mt-3.5 rounded-3xl bg-white p-5 text-[#1E202A]">
            <h2 id="ticket-pass-title" className="text-base font-extrabold leading-snug">
              {booking.event?.name ?? `Event #${booking.event_id}`}
            </h2>

            <div className="my-3.5 border-t border-dashed border-slate-200" />

            {/* Evenro 2x2 Grid */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div>
                <p className="font-medium text-slate-400">Date</p>
                <p className="mt-0.5 font-bold text-[#1E202A]">{dateLabel}</p>
              </div>
              <div>
                <p className="font-medium text-slate-400">Time</p>
                <p className="mt-0.5 font-bold text-[#1E202A]">{timeLabel}</p>
              </div>
              <div>
                <p className="font-medium text-slate-400">Venue</p>
                <p className="mt-0.5 truncate font-bold text-[#1E202A]">
                  {booking.event?.venue ?? 'Main Arena'}
                </p>
              </div>
              <div>
                <p className="font-medium text-slate-400">Tickets · Total</p>
                <p className="mt-0.5 font-bold text-[#FF6B00]">
                  {booking.tickets} × {formatCurrency(booking.total_price)}
                </p>
              </div>
            </div>

            {/* Perforated Cutout Notches */}
            <div className="relative my-4 flex items-center justify-between">
              <div
                className={`-ml-8 h-6 w-6 rounded-full ${
                  isConfirmed ? 'bg-[#FF6B00]' : 'bg-slate-600'
                }`}
              />
              <div className="w-full border-t-2 border-dashed border-slate-200" />
              <div
                className={`-mr-8 h-6 w-6 rounded-full ${
                  isConfirmed ? 'bg-[#FF6B00]' : 'bg-slate-600'
                }`}
              />
            </div>

            {/* Tall Barcode Strip */}
            <div className="flex flex-col items-center">
              <div className="flex h-12 items-center gap-[2.5px]" aria-hidden="true">
                {BAR_WIDTHS.map((w, idx) => (
                  <span
                    key={idx}
                    style={{ width: `${w * 2}px` }}
                    className="h-full rounded-[1px] bg-[#1E202A]"
                  />
                ))}
              </div>
              <span className="mt-1.5 font-mono text-[11px] font-semibold tracking-widest text-slate-400">
                {refCode}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Charcoal CTA */}
        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white py-3 text-xs font-extrabold uppercase tracking-wide text-[#222531] transition hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-[#FF6B00]" />
            Print Pass
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 cursor-pointer rounded-2xl bg-[#222531] py-3 text-xs font-extrabold uppercase tracking-wide text-white shadow-sm transition hover:bg-[#14161E]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
