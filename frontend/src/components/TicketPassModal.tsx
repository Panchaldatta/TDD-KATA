import { Calendar, CheckCircle2, MapPin, Printer, Ticket, X, XCircle } from 'lucide-react';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';

interface TicketPassModalProps {
  booking: BookingItem;
  onClose: () => void;
}

const BAR_WIDTHS = [2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 4, 2, 1, 3, 2, 4, 1, 2, 3];

export function TicketPassModal({ booking, onClose }: TicketPassModalProps) {
  const isConfirmed = booking.status === 'confirmed';
  const refCode = `EP-${String(booking.id).padStart(5, '0')}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-pass-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Top Pass Header */}
        <div
          className={`relative p-6 text-white ${
            isConfirmed
              ? 'bg-gradient-to-br from-indigo-600 via-blue-600 to-violet-600'
              : 'bg-gradient-to-br from-slate-600 to-slate-800'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close digital ticket pass"
            className="absolute right-4 top-4 cursor-pointer rounded-xl bg-white/15 p-1.5 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/80">
            <Ticket className="h-4 w-4" />
            EventPulse Digital Pass
          </div>

          <h2 id="ticket-pass-title" className="mt-2 text-xl font-bold leading-snug">
            {booking.event?.name ?? `Event #${booking.event_id}`}
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                isConfirmed
                  ? 'bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/40'
                  : 'bg-rose-400/20 text-rose-100 ring-1 ring-rose-300/40'
              }`}
            >
              {isConfirmed ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <XCircle className="h-3.5 w-3.5" />
              )}
              {booking.status}
            </span>
            {booking.event && (
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-xs text-white">
                {booking.event.event_code}
              </span>
            )}
          </div>
        </div>

        {/* Perforated Divider */}
        <div className="relative flex items-center justify-between bg-white px-2">
          <div className="-ml-5 h-6 w-6 rounded-full bg-slate-950/65" />
          <div className="w-full border-t-2 border-dashed border-slate-200" />
          <div className="-mr-5 h-6 w-6 rounded-full bg-slate-950/65" />
        </div>

        {/* Pass Body */}
        <div className="space-y-4 p-6 pt-3">
          {booking.event && (
            <div className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-indigo-600" />
                <span className="font-medium">{booking.event.venue}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 shrink-0 text-indigo-600" />
                <span>{formatDateTime(booking.event.date_time)}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <p className="text-[11px] font-medium uppercase text-slate-500">Ref ID</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">{refCode}</p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <p className="text-[11px] font-medium uppercase text-slate-500">Tickets</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">{booking.tickets}</p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <p className="text-[11px] font-medium uppercase text-slate-500">Total Paid</p>
              <p className="mt-0.5 text-sm font-bold text-indigo-700">
                {formatCurrency(booking.total_price)}
              </p>
            </div>
          </div>

          {/* Decorative Deterministic Pass Barcode */}
          <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-slate-50 py-3">
            <div className="flex h-10 items-center gap-[3px]" aria-hidden="true">
              {BAR_WIDTHS.map((w, idx) => (
                <span
                  key={idx}
                  style={{ width: `${w * 2}px` }}
                  className="h-full rounded-sm bg-slate-800"
                />
              ))}
            </div>
            <span className="mt-1.5 font-mono text-[11px] tracking-widest text-slate-500">
              {refCode} · {formatDateTime(booking.booked_at)}
            </span>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              Print Pass
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 cursor-pointer rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
