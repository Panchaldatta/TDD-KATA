import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { EventCard } from '../components/EventCard';
import { MyBookingsPage } from '../components/MyBookingsPage';
import type { EventItem } from '../types';

describe('EventPulse Frontend', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders login and registration toggle when unauthenticated', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'Not authenticated' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    expect(screen.getByLabelText('Full Name')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create Account' })).toBeInTheDocument();
  });

  it('disables Book button when event is sold out or already started', () => {
    const soldOutEvent: EventItem = {
      id: 1,
      event_code: 'SOLD-01',
      name: 'Sold Out Concert',
      venue: 'Mumbai',
      category: 'concert',
      date_time: new Date(Date.now() + 86_400_000).toISOString(),
      ticket_price: 1000,
      seats_available: 0,
      created_at: new Date().toISOString(),
    };

    const pastEvent: EventItem = {
      ...soldOutEvent,
      id: 2,
      event_code: 'PAST-01',
      name: 'Past Conference',
      seats_available: 20,
      date_time: new Date(Date.now() - 86_400_000).toISOString(),
    };

    const availableEvent: EventItem = {
      ...soldOutEvent,
      id: 3,
      event_code: 'OPEN-01',
      name: 'Open Event',
      seats_available: 12,
    };

    const onBook = vi.fn();
    render(
      <>
        <EventCard event={soldOutEvent} onBookClick={onBook} />
        <EventCard event={pastEvent} onBookClick={onBook} />
        <EventCard event={availableEvent} onBookClick={onBook} />
      </>
    );

    expect(screen.getByRole('button', { name: 'Sold Out' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Event Started' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Book' })).toBeEnabled();
  });

  it('shows Cancel button only on confirmed upcoming bookings', async () => {
    const futureDate = new Date(Date.now() + 86_400_000 * 5).toISOString();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            id: 10,
            user_id: 1,
            event_id: 2,
            tickets: 2,
            total_price: 1000,
            booked_at: new Date().toISOString(),
            status: 'confirmed',
            event: {
              id: 2,
              event_code: 'UP-01',
              name: 'Upcoming Play',
              venue: 'Prithvi',
              category: 'theatre',
              date_time: futureDate,
              ticket_price: 500,
            },
          },
          {
            id: 11,
            user_id: 1,
            event_id: 3,
            tickets: 1,
            total_price: 500,
            booked_at: new Date().toISOString(),
            status: 'cancelled',
            event: {
              id: 3,
              event_code: 'CAN-01',
              name: 'Cancelled Show',
              venue: 'Prithvi',
              category: 'theatre',
              date_time: futureDate,
              ticket_price: 500,
            },
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    render(<MyBookingsPage />);

    await waitFor(() => {
      expect(screen.getByText('Upcoming Play')).toBeInTheDocument();
    });

    const cancelButtons = screen.getAllByRole('button', { name: 'Cancel' });
    expect(cancelButtons).toHaveLength(1);
  });
});
