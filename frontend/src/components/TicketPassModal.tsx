import { CheckCircle2, Printer, Ticket, X, XCircle } from 'lucide-react';
import type { BookingItem } from '../types';
import { formatCurrency } from '../utils/format';

interface TicketPassModalProps {
  booking: BookingItem;
  onClose: () => void;
}

const BAR_WIDTHS = [2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 4, 2, 1, 3, 2, 4, 1, 2, 3];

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
      <div className="w-full max-w-md space-y-4">
        {/* Evenro 45_Ticket Iconic Vibrant Orange Outer Frame */}
        <div
          className={`relative rounded-[28px] p-4 shadow-2xl ${
            isConfirmed ? 'bg-[#FF6B00]' : 'bg-slate-600'
          }`}
        >
          <div className="mb-3 flex items-center justify-between px-1 text-white">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
              <Ticket className="h-4 w-4" />
              EventPulse Digital Pass
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close digital ticket pass"
              className="cursor-pointer rounded-full bg-white/20 p-1.5 text-white transition hover:bg-white/30"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Top Visual Event Cover Inside Orange Frame */}
          <div className="relative mb-3.5 overflow-hidden rounded-2xl border-2 border-white/80 bg-gradient-to-br from-[#222531] via-indigo-900 to-rose-700 p-4 text-white">
            <svg
              aria-hidden="true"
              viewBox="0 0 200 80"
              className="pointer-events-none absolute right-0 top-0 h-full w-40 opacity-20"
            >
              <circle cx="150" cy="20" r="40" fill="white" />
              <circle cx="120" cy="70" r="30" fill="white" />
            </svg>
            <div className="relative flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                  isConfirmed
                    ? 'bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/40'
                    : 'bg-rose-400/20 text-rose-100 ring-1 ring-rose-300/40'
                }`}
              >
                {isConfirmed ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <XCircle className="h-3 w-3" />
                )}
                {booking.status}
              </span>
              {booking.event && (
                <span className="rounded-lg bg-black/30 px-2 py-0.5 font-mono text-[11px]">
                  {booking.event.event_code}
                </span>
              )}
            </div>
            <p className="relative mt-3 font-mono text-xs text-white/75">
              REF: {refCode}
            </p>
          </div>

          {/* Inner White Perforated Ticket Slip */}
          <div className="relative rounded-3xl bg-white p-5 text-[#1E202A] shadow-inner">
            <h2 id="ticket-pass-title" className="text-lg font-extrabold leading-snug">
              {booking.event?.name ?? `Event #${booking.event_id}`}
            </h2>

            <div className="my-3.5 border-t border-dashed border-slate-200" />

            {/* Evenro 2x2 Grid */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <p className="text-xs font-medium text-slate-400">Date</p>
                <p className="mt-0.5 font-bold text-[#1E202A]">{dateLabel}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Time</p>
                <p className="mt-0.5 font-bold text-[#1E202A]">{timeLabel}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Venue</p>
                <p className="mt-0.5 truncate font-bold text-[#1E202A]">
                  {booking.event?.venue ?? 'Main Arena'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Tickets & Paid</p>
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

            {/* Barcode Strip */}
            <div className="flex flex-col items-center">
              <div className="flex h-11 items-center gap-[3px]" aria-hidden="true">
                {BAR_WIDTHS.map((w, idx) => (
                  <span
                    key={idx}
                    style={{ width: `${w * 2}px` }}
                    className="h-full rounded-sm bg-[#1E202A]"
                  />
                ))}
              </div>
              <span className="mt-1.5 font-mono text-[11px] tracking-widest text-slate-400">
                {refCode}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Action Buttons (Evenro Charcoal CTA) */}
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-bold text-[#222531] shadow-lg transition hover:bg-slate-100"
          >
            <Printer className="h-4 w-4 text-[#FF6B00]" />
            Print Pass
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 cursor-pointer rounded-2xl bg-[#222531] py-3 text-sm font-bold uppercase tracking-wide text-white shadow-lg transition hover:bg-[#14161E]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
