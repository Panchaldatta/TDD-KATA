import { FormEvent, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Minus, Plus, ShieldCheck, Sparkles, Ticket, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';

interface BookModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void>;
}

const PRESET_COUNTS = [1, 2, 4, 6];
const SEAT_ROWS = ['A', 'B', 'C'];
const SEATS_PER_ROW = 8;

export function BookModal({ event, onClose, onConfirm }: BookModalProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const safeTickets = Number.isInteger(tickets) && tickets >= 1 ? tickets : 1;
  const total = safeTickets * event.ticket_price;
  const maxVisualSeats = SEAT_ROWS.length * SEATS_PER_ROW;
  const visibleAvailableCount = Math.min(event.seats_available, maxVisualSeats);

  const allocatedLabels = Array.from(
    { length: Math.min(safeTickets, 6) },
    (_, idx) => `${SEAT_ROWS[Math.floor(idx / SEATS_PER_ROW)] ?? 'D'}${(idx % SEATS_PER_ROW) + 1}`,
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(tickets) || tickets < 1 || tickets > event.seats_available) {
      setError(`Please select a whole number between 1 and ${event.seats_available}.`);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="turie-modal-pop max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-white/15 bg-[#14131D] text-white shadow-2xl">
        {/* Top Checkout Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] bg-[#0B0A12] px-6 py-5">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-lg shadow-[#7C3AED]/35">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#7C3AED]/20 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                  {event.event_code}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                  <Sparkles className="h-3 w-3 text-[#A78BFA]" />
                  Step 1 of 2 · Seat Selection
                </span>
              </div>
              <h2 id="book-modal-title" className="mt-1 text-xl font-extrabold tracking-tight text-white">
                {event.name}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#A78BFA]" />
                  {event.venue}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#A78BFA]" />
                  {formatDateTime(event.date_time)}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="cursor-pointer rounded-full border border-white/10 bg-white/[0.05] p-2 text-slate-300 transition hover:border-[#8B5CF6] hover:bg-[#7C3AED] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-12">
            {/* Left Column: District Theatre Stage & Interactive Seat Map */}
            <div className="space-y-4 md:col-span-7">
              <div className="rounded-2xl border border-white/[0.08] bg-[#0B0A12] p-4">
                <div className="mb-3.5 flex flex-col items-center">
                  <div className="h-1.5 w-3/4 rounded-full bg-gradient-to-r from-transparent via-[#8B5CF6] to-transparent shadow-[0_4px_16px_rgba(139,92,246,0.7)]" />
                  <span className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-slate-400">
                    Stage · Main Arena
                  </span>
                </div>

                <div className="space-y-2">
                  {SEAT_ROWS.map((rowLetter, rowIdx) => (
                    <div key={rowLetter} className="flex items-center justify-center gap-1.5">
                      <span className="w-4 text-[10px] font-bold text-slate-500">{rowLetter}</span>
                      <div className="grid grid-cols-8 gap-1.5">
                        {Array.from({ length: SEATS_PER_ROW }, (_, colIdx) => {
                          const seatIndex = rowIdx * SEATS_PER_ROW + colIdx + 1;
                          const isSelected = seatIndex <= Math.min(safeTickets, event.seats_available);
                          const isUnavailable = seatIndex > visibleAvailableCount;
                          return (
                            <button
                              key={`${rowLetter}${colIdx + 1}`}
                              type="button"
                              disabled={isUnavailable}
                              onClick={() => setTickets(seatIndex)}
                              title={`Select ${seatIndex} ${seatIndex === 1 ? 'ticket' : 'tickets'} (${rowLetter}${colIdx + 1})`}
                              className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[9px] font-bold transition-all duration-150 ${
                                isUnavailable
                                  ? 'cursor-not-allowed bg-white/[0.04] text-slate-600'
                                  : isSelected
                                    ? 'scale-105 bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/50'
                                    : 'border border-white/15 bg-[#1B1927] text-slate-300 hover:border-[#8B5CF6] hover:text-white'
                              }`}
                            >
                              {colIdx + 1}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3.5 flex items-center justify-center gap-4 border-t border-white/[0.07] pt-2.5 text-[10px] font-semibold text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#7C3AED]" />
                    Selected ({Math.min(safeTickets, event.seats_available)})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-white/20 bg-[#1B1927]" />
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-white/[0.06]" />
                    Reserved
                  </span>
                </div>
              </div>

              {/* Ticket Count Presets & Stepper */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="ticket-count-input"
                    className="block text-sm font-bold text-white"
                  >
                    Number of Tickets
                  </label>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                    {event.seats_available} available
                  </span>
                </div>

                <div className="mb-3 grid grid-cols-4 gap-2">
                  {PRESET_COUNTS.map((preset) => {
                    const unavailable = preset > event.seats_available;
                    const active = tickets === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        disabled={unavailable}
                        onClick={() => setTickets(preset)}
                        className={`cursor-pointer rounded-full py-2 text-xs font-bold transition-all duration-200 active:scale-95 ${
                          active
                            ? 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/35'
                            : 'border border-white/10 bg-[#0B0A12] text-slate-200 hover:border-[#8B5CF6]/60 hover:text-white'
                        } disabled:cursor-not-allowed disabled:opacity-35`}
                      >
                        {preset} {preset === 1 ? 'Seat' : 'Seats'}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-3 rounded-full border border-white/15 bg-[#0B0A12] p-1.5">
                  <button
                    type="button"
                    aria-label="Decrease tickets"
                    onClick={() => setTickets((t) => Math.max(1, t - 1))}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#1B1927] text-[#C4B5FD] transition-all duration-200 hover:scale-105 hover:bg-[#7C3AED] hover:text-white active:scale-90"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="ticket-count-input"
                    type="number"
                    min={1}
                    max={event.seats_available}
                    step={1}
                    value={tickets}
                    onChange={(e) => setTickets(Number(e.target.value))}
                    className="w-full bg-transparent text-center text-lg font-extrabold text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase tickets"
                    onClick={() => setTickets((t) => Math.min(event.seats_available, t + 1))}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#1B1927] text-[#C4B5FD] transition-all duration-200 hover:scale-105 hover:bg-[#7C3AED] hover:text-white active:scale-90"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Checkout Summary */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#1B1927] p-5 md:col-span-5">
              <div className="space-y-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Selected Preview
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {allocatedLabels.map((label) => (
                      <span
                        key={label}
                        className="rounded-md border border-white/10 bg-[#0B0A12] px-2 py-1 font-mono text-xs font-bold text-[#C4B5FD]"
                      >
                        {label}
                      </span>
                    ))}
                    {safeTickets > 6 && (
                      <span className="rounded-md bg-[#7C3AED]/20 px-2 py-1 text-xs font-bold text-[#C4B5FD]">
                        +{safeTickets - 6} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-2 border-t border-white/[0.08] pt-3.5 text-sm">
                  <div className="flex justify-between text-slate-400">
                    <span>Ticket Price × {safeTickets}</span>
                    <span className="font-semibold text-white">
                      {formatCurrency(event.ticket_price)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Platform Fee</span>
                    <span className="font-bold text-emerald-400">FREE</span>
                  </div>
                  <div className="mt-2 flex justify-between border-t border-white/[0.08] pt-3 text-base font-extrabold text-white">
                    <span>Total Price</span>
                    <span className="text-xl text-[#C4B5FD]">{formatCurrency(total)}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-[11px] font-semibold text-emerald-200">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                    Instant digital pass · Free cancellation anytime before showtime
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#0B0A12] px-3 py-2 text-[11px] font-semibold text-slate-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#A78BFA]" />
                    Atomic seat reservation lock active
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="submit"
                  disabled={submitting}
                  className="turie-btn-primary w-full cursor-pointer rounded-full bg-[#7C3AED] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6D28D9] disabled:opacity-60"
                >
                  {submitting ? 'Confirming...' : 'Confirm Booking'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full cursor-pointer rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/10 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
