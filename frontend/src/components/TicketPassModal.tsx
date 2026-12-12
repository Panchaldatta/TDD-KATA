import { useEffect, useState } from 'react';
import { Check, ChevronLeft, Copy, Printer, ScanLine, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { TicketQrCode } from './TicketQrCode';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTime, getEventCoverImage } from '../utils/format';

interface TicketPassModalProps {
  booking: BookingItem;
  onClose: () => void;
}

const BAR_WIDTHS = [2, 4, 1, 3, 1, 2, 4, 2, 1, 3, 2, 1, 4, 2, 3, 1, 2, 4, 1, 3, 2, 4, 1, 2];

export function TicketPassModal({ booking, onClose }: TicketPassModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);
  const isConfirmed = booking.status === 'confirmed';
  const refCode = `EP-${String(booking.id).padStart(5, '0')}`;
  const eventCode = booking.event?.event_code ?? `EV-${booking.event_id}`;
  const qrPayload = `EVENTPULSE|${refCode}|${eventCode}|ADMIT:${booking.tickets}|${booking.status.toUpperCase()}`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard?.writeText(refCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#131316]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-pass-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="turie-modal-pop max-h-[95vh] w-full max-w-[420px] overflow-y-auto rounded-[32px] border border-[#E6E6EB] bg-white p-4 text-[#131316] shadow-2xl">
        {/* Top Modal Header */}
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close digital ticket pass"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E2E2EA] bg-[#FAFAFC] text-[#131316] transition hover:bg-[#131316] hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-sm font-extrabold tracking-tight text-[#131316]">
            EventPulse Digital Pass
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F3F0FF] text-[#6445F5]">
            <ScanLine className="h-4 w-4" />
          </span>
        </div>

        {/* Outer District Ink / Purple Frame */}
        <div
          className={`rounded-[28px] p-4 shadow-lg ${
            isConfirmed
              ? 'bg-gradient-to-br from-[#131316] via-[#1F1D2B] to-[#3B2B72]'
              : 'bg-slate-600'
          }`}
        >
          {/* Pass Brand Banner */}
          <div className="mb-3 flex items-center justify-between px-1">
            <BrandLogo variant="on-dark" size="sm" />
            <span className="rounded-full bg-white/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
              ADMIT {booking.tickets}
            </span>
          </div>

          {/* Stage Image Window */}
          <div className="relative h-24 overflow-hidden rounded-2xl border border-white/20 bg-[#131316]">
            <img
              src={getEventCoverImage(booking.event?.category ?? 'concert', booking.event?.image_url)}
              alt={booking.event?.name ?? 'Event Ticket'}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20" />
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

          {/* Perforated Pass Stub */}
          <div className="relative mt-3 rounded-3xl bg-white p-4 text-[#131316] shadow-inner">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#6445F5]">
                  Official Entry Pass
                </p>
                <h2 id="ticket-pass-title" className="mt-0.5 text-lg font-extrabold leading-snug text-[#131316]">
                  {booking.event?.name ?? `Event #${booking.event_id}`}
                </h2>
              </div>
              <span className="shrink-0 rounded-xl bg-[#F4F4F8] px-2.5 py-1.5 font-mono text-xs font-extrabold text-[#131316]">
                PASS #{booking.id}
              </span>
            </div>

            <div className="my-3.5 border-t border-dashed border-[#E2E2EA]" />

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6E6E77]">Date</p>
                <p className="mt-0.5 font-bold text-[#131316]">{dateLabel}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6E6E77]">Showtime</p>
                <p className="mt-0.5 font-bold text-[#131316]">{timeLabel}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6E6E77]">Venue</p>
                <p className="mt-0.5 truncate font-bold text-[#131316]">
                  {booking.event?.venue ?? 'Main Arena'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6E6E77]">Tickets · Total</p>
                <p className="mt-0.5 font-extrabold text-[#6445F5]">
                  {booking.tickets} × {formatCurrency(booking.total_price)}
                </p>
              </div>
            </div>

            <div className="mt-3.5 flex items-center justify-between rounded-xl bg-[#FAFAFC] px-3 py-2 text-[11px] text-[#6E6E77]">
              <span>Booked {formatDateTime(booking.booked_at)}</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified
              </span>
            </div>

            {/* Ticket Perforation Cutout */}
            <div className="relative my-3 flex items-center justify-between">
              <div
                className={`-ml-7 h-6 w-6 rounded-full ${
                  isConfirmed ? 'bg-[#1F1D2B]' : 'bg-slate-600'
                }`}
              />
              <div className="w-full border-t-2 border-dashed border-[#E2E2EA]" />
              <div
                className={`-mr-7 h-6 w-6 rounded-full ${
                  isConfirmed ? 'bg-[#3B2B72]' : 'bg-slate-600'
                }`}
              />
            </div>

            {/* Scannable Gate QR Pass */}
            <div className="flex flex-col items-center rounded-2xl border border-[#ECECF3] bg-[#FAFAFC] px-3.5 py-3">
              <div className="relative flex items-center justify-center rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#EAEAF2]">
                {/* Viewfinder corner brackets */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -left-1 -top-1 h-4 w-4 rounded-tl-lg border-l-2 border-t-2 ${
                    isConfirmed ? 'border-[#6445F5]' : 'border-slate-400'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -right-1 -top-1 h-4 w-4 rounded-tr-lg border-r-2 border-t-2 ${
                    isConfirmed ? 'border-[#6445F5]' : 'border-slate-400'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -bottom-1 -left-1 h-4 w-4 rounded-bl-lg border-b-2 border-l-2 ${
                    isConfirmed ? 'border-[#6445F5]' : 'border-slate-400'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -bottom-1 -right-1 h-4 w-4 rounded-br-lg border-b-2 border-r-2 ${
                    isConfirmed ? 'border-[#6445F5]' : 'border-slate-400'
                  }`}
                />

                <div className="relative overflow-hidden rounded-xl">
                  <TicketQrCode
                    value={qrPayload}
                    size={148}
                    accent={isConfirmed ? 'purple' : 'muted'}
                    label={`QR code for pass ${refCode}`}
                    className={isConfirmed ? '' : 'opacity-45 grayscale'}
                  />
                  {isConfirmed && (
                    <div
                      aria-hidden="true"
                      className="ticket-qr-scan pointer-events-none absolute inset-x-1 top-0 h-[2px] rounded-full bg-[#6445F5]/65 shadow-[0_0_8px_rgba(100,69,245,0.55)]"
                    />
                  )}
                </div>

                {!isConfirmed && (
                  <span className="pointer-events-none absolute rotate-[-10deg] rounded-lg border border-rose-300 bg-rose-600/95 px-3 py-1 font-mono text-[11px] font-extrabold tracking-widest text-white shadow-md">
                    PASS VOIDED
                  </span>
                )}
              </div>

              <div className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-[#EAEAF2]">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6E6E77]">
                    {isConfirmed ? 'Scan at venue gate' : 'Booking cancelled'}
                  </p>
                  <p className="font-mono text-xs font-extrabold tracking-[0.14em] text-[#131316]">
                    {refCode}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="hidden h-5 items-center gap-[1.5px] opacity-65 sm:flex" aria-hidden="true">
                    {BAR_WIDTHS.slice(0, 14).map((w, idx) => (
                      <span
                        key={idx}
                        style={{ width: `${Math.max(1, w * 0.7)}px` }}
                        className="h-full rounded-[0.5px] bg-[#131316]"
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E2E2EA] bg-[#FAFAFC] px-2 py-1 text-[10px] font-bold text-[#131316] transition hover:border-[#6445F5] hover:text-[#6445F5]"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Buttons */}
        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#E2E2EA] bg-white py-3 text-xs font-bold text-[#131316] transition hover:border-[#131316]"
          >
            <Printer className="h-4 w-4 text-[#6445F5]" />
            Print Pass
          </button>
          <button
            type="button"
            onClick={onClose}
            className="turie-btn-primary flex-1 cursor-pointer rounded-2xl bg-[#131316] py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6445F5]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
