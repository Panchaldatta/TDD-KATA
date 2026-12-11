import { FormEvent, useState } from 'react';
import { Minus, Plus, ShieldCheck, Ticket, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';

interface BookModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void>;
}

const PRESET_COUNTS = [1, 2, 4, 6];

export function BookModal({ event, onClose, onConfirm }: BookModalProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const total = tickets * event.ticket_price;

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FFF1E6] text-[#FF6B00]">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wide text-[#FF6B00]">
                {event.event_code}
              </span>
              <h2 id="book-modal-title" className="text-lg font-extrabold text-[#1E202A]">
                {event.name}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {event.venue} · {formatDateTime(event.date_time)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <label
                htmlFor="ticket-count-input"
                className="block text-sm font-bold text-[#1E202A]"
              >
                Seat
              </label>
              <span className="text-xs font-semibold text-slate-500">
                {event.seats_available} available
              </span>
            </div>

            {/* Evenro Orange Preset Chips */}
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
                    className={`cursor-pointer rounded-xl py-2 text-xs font-bold transition ${
                      active
                        ? 'bg-[#FF6B00] text-white shadow-sm'
                        : 'bg-[#FFF1E6] text-[#FF6B00] hover:bg-orange-100'
                    } disabled:cursor-not-allowed disabled:opacity-40`}
                  >
                    {preset} {preset === 1 ? 'Seat' : 'Seats'}
                  </button>
                );
              })}
            </div>

            {/* Evenro Stepper Control */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-1.5">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => setTickets((t) => Math.max(1, t - 1))}
                className="flex h-10 w-11 cursor-pointer items-center justify-center rounded-xl bg-[#F3F4F6] text-[#FF6B00] transition hover:bg-orange-50"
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
                className="w-full text-center text-lg font-extrabold text-[#1E202A] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() => setTickets((t) => Math.min(event.seats_available, t + 1))}
                className="flex h-10 w-11 cursor-pointer items-center justify-center rounded-xl bg-[#F3F4F6] text-[#FF6B00] transition hover:bg-orange-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-100 bg-[#F8F9FB] p-4 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Ticket Price</span>
              <span className="font-semibold text-[#1E202A]">
                {formatCurrency(event.ticket_price)}
              </span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Quantity</span>
              <span className="font-semibold text-[#1E202A]">
                {tickets} × {formatCurrency(event.ticket_price)}
              </span>
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-[#1E202A]">
              <span>Total Price</span>
              <span className="text-[#FF6B00]">{formatCurrency(total)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            Instant digital pass · Free cancellation anytime before showtime
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 cursor-pointer rounded-2xl bg-[#222531] px-5 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition hover:bg-[#14161E] disabled:opacity-60"
            >
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
