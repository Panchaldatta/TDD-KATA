import { ChevronLeft, Printer, QrCode, ScanLine, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTime, getEventCoverImage } from '../utils/format';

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
        month: 'short',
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-pass-title"
    >
      <div className="turie-modal-pop max-h-[94vh] w-full max-w-[430px] overflow-y-auto rounded-[32px] border border-white/15 bg-[#14131D] p-5 text-white shadow-2xl">
        {/* Top Modal Header */}
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close digital ticket pass"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#1B1927] text-white transition hover:border-[#8B5CF6] hover:bg-[#7C3AED]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-sm font-extrabold tracking-tight text-white">
            EventPulse Digital Pass
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#7C3AED]/20 text-[#C4B5FD]">
            <ScanLine className="h-4 w-4" />
          </span>
        </div>

        {/* District Velvet Violet Outer Pass Frame */}
        <div
          className={`rounded-[28px] p-4 shadow-xl ${
            isConfirmed
              ? 'bg-gradient-to-br from-[#7C3AED] via-[#6D28D9] to-[#4C1D95]'
              : 'bg-slate-700'
          }`}
        >
          {/* Pass Brand Banner */}
          <div className="mb-3 flex items-center justify-between px-1">
            <BrandLogo variant="on-coral" size="sm" />
            <span className="rounded-full bg-black/30 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
              ADMIT {booking.tickets}
            </span>
          </div>

          {/* Stage Image Window */}
          <div className="relative h-32 overflow-hidden rounded-2xl border border-white/25 bg-[#09090D]">
            <img
              src={getEventCoverImage(booking.event?.category ?? 'concert')}
              alt={booking.event?.name ?? 'Event Ticket'}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25" />
            <span
              className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm ${
                isConfirmed ? 'bg-emerald-500/95' : 'bg-rose-500/95'
              }`}
            >
              {booking.status}
            </span>
            {booking.event && (
              <span className="absolute right-2.5 top-2.5 rounded-lg bg-black/65 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white backdrop-blur-sm">
                {booking.event.event_code}
              </span>
            )}
            <span className="absolute bottom-2.5 left-3 font-mono text-[10px] font-bold uppercase tracking-widest text-white/90">
              {booking.event?.category ?? 'live event'}
            </span>
          </div>

          {/* High-Contrast Perforated Pass Stub */}
          <div className="relative mt-3.5 rounded-3xl bg-white p-5 text-[#0F0E15] shadow-inner">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#7C3AED]">
                  Official Entry Pass
                </p>
                <h2 id="ticket-pass-title" className="mt-0.5 text-lg font-extrabold leading-snug text-[#0F0E15]">
                  {booking.event?.name ?? `Event #${booking.event_id}`}
                </h2>
              </div>
              <span className="shrink-0 rounded-xl bg-slate-100 px-2.5 py-1.5 font-mono text-xs font-extrabold text-[#0F0E15]">
                PASS #{booking.id}
              </span>
            </div>

            <div className="my-3.5 border-t border-dashed border-slate-200" />

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Date</p>
                <p className="mt-0.5 font-bold text-[#0F0E15]">{dateLabel}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Showtime</p>
                <p className="mt-0.5 font-bold text-[#0F0E15]">{timeLabel}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Venue</p>
                <p className="mt-0.5 truncate font-bold text-[#0F0E15]">
                  {booking.event?.venue ?? 'Main Arena'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tickets · Total</p>
                <p className="mt-0.5 font-extrabold text-[#7C3AED]">
                  {booking.tickets} × {formatCurrency(booking.total_price)}
                </p>
              </div>
            </div>

            <div className="mt-3.5 flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2 text-[11px] text-slate-600">
              <span>Booked {formatDateTime(booking.booked_at)}</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified
              </span>
            </div>

            {/* Ticket Perforation Cutout */}
            <div className="relative my-4 flex items-center justify-between">
              <div
                className={`-ml-8 h-6 w-6 rounded-full ${
                  isConfirmed ? 'bg-[#6D28D9]' : 'bg-slate-700'
                }`}
              />
              <div className="w-full border-t-2 border-dashed border-slate-200" />
              <div
                className={`-mr-8 h-6 w-6 rounded-full ${
                  isConfirmed ? 'bg-[#5B21B6]' : 'bg-slate-700'
                }`}
              />
            </div>

            {/* Scannable Gate Strip */}
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-slate-100 p-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F0E15] text-white">
                <QrCode className="h-6 w-6" />
              </div>
              <div className="flex flex-1 flex-col items-center">
                <div className="flex h-10 items-center gap-[2px]" aria-hidden="true">
                  {BAR_WIDTHS.map((w, idx) => (
                    <span
                      key={idx}
                      style={{ width: `${w * 1.8}px` }}
                      className="h-full rounded-[1px] bg-[#0F0E15]"
                    />
                  ))}
                </div>
                <span className="mt-1 font-mono text-[10px] font-bold tracking-[0.2em] text-slate-600">
                  {refCode}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Buttons */}
        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/15 bg-[#1B1927] py-3 text-xs font-bold text-white transition hover:border-[#8B5CF6] hover:bg-white/10"
          >
            <Printer className="h-4 w-4 text-[#A78BFA]" />
            Print Pass
          </button>
          <button
            type="button"
            onClick={onClose}
            className="turie-btn-primary flex-1 cursor-pointer rounded-full bg-[#7C3AED] py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6D28D9]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
