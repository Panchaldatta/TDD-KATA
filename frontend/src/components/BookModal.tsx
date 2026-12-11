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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071516]/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="turie-modal-pop w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FD4621]/10 text-[#FD4621]">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wide text-[#FD4621]">
                {event.event_code}
              </span>
              <h2 id="book-modal-title" className="text-lg font-bold text-[#071516]">
                {event.name}
              </h2>
              <p className="mt-0.5 text-xs text-[#5F556A]">
                {event.venue} · {formatDateTime(event.date_time)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="cursor-pointer rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-[#071516]"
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
                className="block text-sm font-bold text-[#071516]"
              >
                Number of Tickets
              </label>
              <span className="text-xs font-semibold text-[#5F556A]">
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
                        ? 'bg-[#FD4621] text-white shadow-sm'
                        : 'bg-[#F7F9F9] text-[#071516] hover:bg-[#FD4621]/10 hover:text-[#FD4621]'
                    } disabled:cursor-not-allowed disabled:opacity-40`}
                  >
                    {preset} {preset === 1 ? 'Seat' : 'Seats'}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 rounded-full border border-slate-200 bg-white p-1.5">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => setTickets((t) => Math.max(1, t - 1))}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#F7F9F9] text-[#FD4621] transition-all duration-200 hover:scale-105 hover:bg-[#FD4621] hover:text-white active:scale-90"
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
                className="w-full text-center text-lg font-extrabold text-[#071516] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() => setTickets((t) => Math.min(event.seats_available, t + 1))}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#F7F9F9] text-[#FD4621] transition-all duration-200 hover:scale-105 hover:bg-[#FD4621] hover:text-white active:scale-90"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl bg-[#F7F9F9] p-4 text-sm">
            <div className="flex justify-between text-[#5F556A]">
              <span>Ticket Price × {tickets}</span>
              <span className="font-semibold text-[#071516]">
                {formatCurrency(event.ticket_price)}
              </span>
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-[#071516]">
              <span>Total Price</span>
              <span className="text-[#FD4621]">{formatCurrency(total)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-[#EBF8EB] px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            Instant digital pass · Free cancellation anytime before showtime
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-full border border-slate-200 px-5 py-3 text-xs font-bold text-[#071516] transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="turie-btn-primary flex-1 cursor-pointer rounded-full bg-[#FD4621] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#E52700] disabled:opacity-60"
            >
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
