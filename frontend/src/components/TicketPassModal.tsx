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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071516]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-pass-title"
    >
      <div className="turie-modal-pop max-h-[94vh] w-full max-w-[430px] overflow-y-auto rounded-[32px] bg-[#F7F9F9] p-5 shadow-2xl">
        {/* Top Modal Header */}
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close digital ticket pass"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#071516] shadow-sm transition hover:bg-[#FD4621] hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-sm font-extrabold tracking-tight text-[#071516]">
            EventPulse Digital Pass
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FD4621]/10 text-[#FD4621]">
            <ScanLine className="h-4 w-4" />
          </span>
        </div>

        {/* Outer Coral / Slate Pass Frame */}
        <div
          className={`rounded-[28px] p-4 shadow-xl ${
            isConfirmed ? 'bg-[#FD4621]' : 'bg-slate-600'
          }`}
        >
          {/* Pass Brand Banner */}
          <div className="mb-3 flex items-center justify-between px-1">
            <BrandLogo variant="on-coral" size="sm" />
            <span className="rounded-full bg-[#071516]/25 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
              ADMIT {booking.tickets}
            </span>
          </div>

          {/* Stage Image Window */}
          <div className="relative h-32 overflow-hidden rounded-2xl border-2 border-white/85 bg-[#071516]">
            <img
              src={getEventCoverImage(booking.event?.category ?? 'concert')}
              alt={booking.event?.name ?? 'Event Ticket'}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20" />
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

          {/* White Perforated Ticket Stub */}
          <div className="relative mt-3.5 rounded-3xl bg-white p-5 text-[#071516] shadow-inner">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#FD4621]">
                  Official Entry Pass
                </p>
                <h2 id="ticket-pass-title" className="mt-0.5 text-lg font-extrabold leading-snug text-[#071516]">
                  {booking.event?.name ?? `Event #${booking.event_id}`}
                </h2>
              </div>
              <span className="shrink-0 rounded-xl bg-[#F7F9F9] px-2.5 py-1.5 font-mono text-xs font-extrabold text-[#071516]">
                PASS #{booking.id}
              </span>
            </div>

            <div className="my-3.5 border-t border-dashed border-slate-200" />

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#5F556A]">Date</p>
                <p className="mt-0.5 font-bold text-[#071516]">{dateLabel}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#5F556A]">Showtime</p>
                <p className="mt-0.5 font-bold text-[#071516]">{timeLabel}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#5F556A]">Venue</p>
                <p className="mt-0.5 truncate font-bold text-[#071516]">
                  {booking.event?.venue ?? 'Main Arena'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#5F556A]">Tickets · Total</p>
                <p className="mt-0.5 font-extrabold text-[#FD4621]">
                  {booking.tickets} × {formatCurrency(booking.total_price)}
                </p>
              </div>
            </div>

            <div className="mt-3.5 flex items-center justify-between rounded-xl bg-[#F7F9F9] px-3 py-2 text-[11px] text-[#5F556A]">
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
                  isConfirmed ? 'bg-[#FD4621]' : 'bg-slate-600'
                }`}
              />
              <div className="w-full border-t-2 border-dashed border-slate-200" />
              <div
                className={`-mr-8 h-6 w-6 rounded-full ${
                  isConfirmed ? 'bg-[#FD4621]' : 'bg-slate-600'
                }`}
              />
            </div>

            {/* Scannable Gate Strip */}
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#F7F9F9] p-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#071516] text-white">
                <QrCode className="h-6 w-6" />
              </div>
              <div className="flex flex-1 flex-col items-center">
                <div className="flex h-10 items-center gap-[2px]" aria-hidden="true">
                  {BAR_WIDTHS.map((w, idx) => (
                    <span
                      key={idx}
                      style={{ width: `${w * 1.8}px` }}
                      className="h-full rounded-[1px] bg-[#071516]"
                    />
                  ))}
                </div>
                <span className="mt-1 font-mono text-[10px] font-bold tracking-[0.2em] text-[#5F556A]">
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
            className="turie-btn-outline inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white py-3 text-xs font-bold text-[#071516]"
          >
            <Printer className="h-4 w-4 text-[#FD4621]" />
            Print Pass
          </button>
          <button
            type="button"
            onClick={onClose}
            className="turie-btn-primary flex-1 cursor-pointer rounded-full bg-[#071516] py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FD4621]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
