import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { AdminPanel } from '../components/AdminPanel';
import { generateQrMatrix } from '../utils/qrcode';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { EventDetailModal } from '../components/EventDetailModal';
import { EventsDashboard } from '../components/EventsDashboard';
import { MyBookingsPage } from '../components/MyBookingsPage';
import { Navbar } from '../components/Navbar';
import { Pagination } from '../components/Pagination';
import { isAdminPath, parseTabFromPath, pathForTab } from '../utils/routes';
import type { EventItem } from '../types';

function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 1,
    event_code: 'EVT-01',
    name: 'Sample Event',
    venue: 'Mumbai Arena',
    category: 'concert',
    date_time: new Date(Date.now() + 86_400_000 * 5).toISOString(),
    ticket_price: 1000,
    seats_available: 50,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('EventPulse Upgraded Frontend', () => {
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

  it('disables Book button on sold-out or past events and shows Filling Fast badge', () => {
    const soldOut = makeEvent({ id: 1, name: 'Sold Out Concert', seats_available: 0 });
    const past = makeEvent({
      id: 2,
      name: 'Past Conference',
      seats_available: 25,
      date_time: new Date(Date.now() - 86_400_000).toISOString(),
    });
    const fillingFast = makeEvent({ id: 3, name: 'Intimate Show', seats_available: 12 });

    const onBook = vi.fn();
    render(
      <>
        <EventCard event={soldOut} onBookClick={onBook} />
        <EventCard event={past} onBookClick={onBook} />
        <EventCard event={fillingFast} onBookClick={onBook} />
      </>
    );

    expect(screen.getByRole('button', { name: 'Sold Out' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Event Started' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Book' })).toBeEnabled();
    expect(screen.getByText('Filling Fast')).toBeInTheDocument();
  });

  it('filters EventsDashboard when category pill is clicked', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify([makeEvent({ name: 'Tech Summit', category: 'conference' })]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([makeEvent({ name: 'Live Rock Night', category: 'concert' })]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    render(<EventsDashboard onBooked={vi.fn()} onNotify={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Tech Summit' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Concerts' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Live Rock Night' })).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/events/search?category=concert',
      expect.any(Object)
    );
  });

  it('updates live total in BookModal and confirms booking', async () => {
    const event = makeEvent({ ticket_price: 750, seats_available: 10 });
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(<BookModal event={event} onClose={onClose} onConfirm={onConfirm} />);

    fireEvent.click(screen.getByRole('button', { name: 'Increase tickets' }));
    expect(screen.getByDisplayValue('2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Booking' }));
    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith(event.id, 2);
    });
  });

  it('shows Cancel only on confirmed upcoming bookings and opens Digital Ticket Pass', async () => {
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

    expect(screen.getAllByRole('button', { name: 'Cancel' })).toHaveLength(1);

    fireEvent.click(screen.getAllByRole('button', { name: 'View Pass' })[0]);
    expect(screen.getByText('EventPulse Digital Pass')).toBeInTheDocument();
    expect(screen.getByText('EP-00010')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'QR code for pass EP-00010' })).toBeInTheDocument();
  });

  it('opens Create Event modal from AdminPanel', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([makeEvent({ name: 'Admin Event' })]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(<AdminPanel onEventsChanged={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('Admin Event')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'New Event' }));
    expect(screen.getByRole('heading', { name: 'Create New Event' })).toBeInTheDocument();
  });

  it('opens EventDetailModal and triggers Book callback', () => {
    const event = makeEvent({ name: 'Detail Concert', seats_available: 15 });
    const onBook = vi.fn();
    const onClose = vi.fn();

    render(<EventDetailModal event={event} onClose={onClose} onBook={onBook} />);

    expect(screen.getByText('Instant Digital Pass after booking')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Book Tickets' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('filters AdminPanel inventory by Sold Out Only toggle', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          makeEvent({ id: 1, name: 'Open Show', seats_available: 30 }),
          makeEvent({ id: 2, name: 'Full House Show', seats_available: 0 }),
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    render(<AdminPanel onEventsChanged={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('Open Show')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Sold Out Only/i }));
    expect(screen.queryByText('Open Show')).not.toBeInTheDocument();
    expect(screen.getByText('Full House Show')).toBeInTheDocument();
  });

  it('generates a standard QR matrix with intact finder patterns', () => {
    const qr = generateQrMatrix('EVENTPULSE|EP-00010|CONFIRMED');
    expect(qr.size).toBeGreaterThanOrEqual(21);
    expect(qr.modules).toHaveLength(qr.size);
    // Top-left 7x7 finder outer corners & center must be active
    expect(qr.modules[0][0]).toBe(true);
    expect(qr.modules[3][3]).toBe(true);
    expect(qr.modules[1][1]).toBe(false);
  });

  it('paginates EventsDashboard across pages and updates page size', async () => {
    const sampleEvents = Array.from({ length: 5 }, (_, idx) =>
      makeEvent({
        id: idx + 1,
        event_code: `PG-0${idx + 1}`,
        name: `Paginated Event ${idx + 1}`,
        date_time: new Date(Date.now() + 86_400_000 * (idx + 2)).toISOString(),
      })
    );
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(sampleEvents), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(<EventsDashboard onBooked={vi.fn()} onNotify={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Paginated Event 1' })).toBeInTheDocument();
    });
    expect(screen.queryByRole('heading', { name: 'Paginated Event 5' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(screen.getByRole('heading', { name: 'Paginated Event 5' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Paginated Event 1' })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Items per page for events'), { target: { value: '8' } });
    expect(screen.getByRole('heading', { name: 'Paginated Event 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Paginated Event 5' })).toBeInTheDocument();
  });

  it('renders windowed ellipses in Pagination for large datasets', () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        currentPage={5}
        totalItems={60}
        pageSize={4}
        itemLabel="events"
        onPageChange={onPageChange}
      />
    );

    expect(screen.getByRole('button', { name: 'Page 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 5' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Page 15' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(6);
  });

  it('renders redesigned Navbar with city selector, category pills, Ctrl+K focus, and account logout', () => {
    const onSelectCategory = vi.fn();
    const onSelectCity = vi.fn();
    const onLogout = vi.fn();
    render(
      <Navbar
        user={{
          id: 1,
          name: 'Alex Rivera',
          email: 'alex@eventpulse.com',
          role: 'user',
          created_at: new Date().toISOString(),
        }}
        activeTab="events"
        activeCategory=""
        selectedCity="All Cities"
        activePassCount={2}
        onSelectTab={vi.fn()}
        onSelectCategory={onSelectCategory}
        onSelectCity={onSelectCity}
        onLogout={onLogout}
        onQuickSearch={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Select city' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Mumbai' }));
    expect(onSelectCity).toHaveBeenCalledWith('Mumbai');

    fireEvent.click(screen.getByRole('button', { name: 'Music' }));
    expect(onSelectCategory).toHaveBeenCalledWith('concert');

    fireEvent.click(screen.getByRole('button', { name: 'Account menu' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Logout' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it('routes /admin to dedicated Admin Portal when unauthenticated and blocks non-admin access', async () => {
    expect(isAdminPath('/admin')).toBe(true);
    expect(parseTabFromPath('/bookings')).toBe('bookings');
    expect(pathForTab('admin')).toBe('/admin');

    window.history.replaceState(null, '', '/admin');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'Not authenticated' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Admin Studio · /admin')).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: 'Register' })).not.toBeInTheDocument();

    window.history.replaceState(null, '', '/');
  });

  it('renders Admin Console analytics, category filtering, and restock queue from live events', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            id: 101,
            event_code: 'CNC-101',
            name: 'Synthwave Live',
            venue: 'Bengaluru Arena',
            category: 'concert',
            date_time: new Date(Date.now() + 86_400_000 * 4).toISOString(),
            ticket_price: 1500,
            seats_available: 100,
            created_at: new Date().toISOString(),
          },
          {
            id: 102,
            event_code: 'SPT-102',
            name: 'Derby Cup Final',
            venue: 'Chinnaswamy',
            category: 'sports',
            date_time: new Date(Date.now() + 86_400_000 * 6).toISOString(),
            ticket_price: 2000,
            seats_available: 12,
            created_at: new Date().toISOString(),
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    render(
      <AdminPanel
        onEventsChanged={vi.fn()}
        adminUser={{
          id: 1,
          name: 'Studio Admin',
          email: 'admin@eventpulse.com',
          role: 'admin',
          created_at: new Date().toISOString(),
        }}
        onOpenCustomerSite={vi.fn()}
        onLogout={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Synthwave Live')).toBeInTheDocument();
      expect(screen.getAllByText('Derby Cup Final').length).toBeGreaterThanOrEqual(1);
    });

    // Category telemetry & Capacity Watchlist reflect live event state
    expect(screen.getByText('Inventory Allocation by Format')).toBeInTheDocument();
    expect(screen.getByText('Quick Seat Replenishment')).toBeInTheDocument();
    expect(screen.getByText('Studio Admin')).toBeInTheDocument();

    // Filter inventory to Sports only via category pill
    fireEvent.click(screen.getByRole('button', { name: 'Sports (1)' }));
    await waitFor(() => {
      expect(screen.queryByText('Synthwave Live')).not.toBeInTheDocument();
    });
    expect(screen.getAllByText('Derby Cup Final').length).toBeGreaterThanOrEqual(1);
  });

  it('blocks non-admin user on /admin with Admin Access Required guard', async () => {
    window.history.replaceState(null, '', '/admin');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            id: 9,
            name: 'Regular Fan',
            email: 'fan@eventpulse.com',
            role: 'user',
            created_at: new Date().toISOString(),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Admin Access Required')).toBeInTheDocument();
    });

    window.history.replaceState(null, '', '/');
  });

  it('displays live revenue KPIs, 7-day trend chart, and Bookings Ledger from /api/admin/analytics', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/events')) {
        return new Response(
          JSON.stringify([
            makeEvent({ id: 201, event_code: 'LIVE-01', name: 'Live Tour Arena', seats_available: 40, ticket_price: 2000 }),
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/api/admin/analytics')) {
        return new Response(
          JSON.stringify({
            total_events: 1,
            upcoming_events: 1,
            total_seats_available: 40,
            sold_out_events: 0,
            gross_revenue: 12000,
            refunded_amount: 2000,
            confirmed_bookings: 3,
            cancelled_bookings: 1,
            tickets_sold: 6,
            registered_users: 14,
            sell_through_rate: 13.0,
            category_breakdown: [
              { category: 'concert', event_count: 1, seats_available: 40, tickets_sold: 6, revenue: 12000 },
              { category: 'conference', event_count: 0, seats_available: 0, tickets_sold: 0, revenue: 0 },
              { category: 'sports', event_count: 0, seats_available: 0, tickets_sold: 0, revenue: 0 },
              { category: 'theatre', event_count: 0, seats_available: 0, tickets_sold: 0, revenue: 0 },
            ],
            top_events: [
              {
                event_id: 201,
                event_code: 'LIVE-01',
                name: 'Live Tour Arena',
                venue: 'Mumbai Arena',
                category: 'concert',
                ticket_price: 2000,
                seats_available: 40,
                tickets_sold: 6,
                revenue: 12000,
                sell_through_pct: 13.0,
              },
            ],
            daily_trend: [
              { date: '2026-12-06', tickets_sold: 0, revenue: 0, bookings_count: 0 },
              { date: '2026-12-07', tickets_sold: 0, revenue: 0, bookings_count: 0 },
              { date: '2026-12-08', tickets_sold: 0, revenue: 0, bookings_count: 0 },
              { date: '2026-12-09', tickets_sold: 0, revenue: 0, bookings_count: 0 },
              { date: '2026-12-10', tickets_sold: 2, revenue: 4000, bookings_count: 1 },
              { date: '2026-12-11', tickets_sold: 4, revenue: 8000, bookings_count: 2 },
              { date: '2026-12-12', tickets_sold: 0, revenue: 0, bookings_count: 0 },
            ],
            recent_bookings: [
              {
                id: 88,
                customer_name: 'Alex Rivera',
                customer_email: 'al***@eventpulse.com',
                event_id: 201,
                event_code: 'LIVE-01',
                event_name: 'Live Tour Arena',
                tickets: 4,
                total_price: 8000,
                status: 'confirmed',
                booked_at: new Date().toISOString(),
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });

    render(<AdminPanel onEventsChanged={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('Daily Revenue & Ticket Telemetry')).toBeInTheDocument();
      expect(screen.getByText('Box-Office Fulfilment')).toBeInTheDocument();
      expect(screen.getByLabelText('7-day ticket revenue trend chart')).toBeInTheDocument();
    });

    expect(screen.getByText('Gross Revenue')).toBeInTheDocument();
    expect(screen.getByText('Top Performing Events & Sell-Through Rate')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Bookings Ledger/i }));
    await waitFor(() => {
      expect(screen.getByText('Platform Bookings Ledger')).toBeInTheDocument();
      expect(screen.getByText('Alex Rivera')).toBeInTheDocument();
      expect(screen.getByText('EP-00088')).toBeInTheDocument();
    });
  });

  it('supports custom poster upload/URL in AdminPanel modal and falls back safely on EventCard', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(<AdminPanel onEventsChanged={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /New Event/i }));
    const urlInput = screen.getByLabelText('Event poster image URL');
    expect(screen.getByAltText('Event poster preview')).toHaveAttribute('src', '/images/conference.jpg');

    fireEvent.change(urlInput, { target: { value: 'https://cdn.example.com/poster.jpg' } });
    expect(screen.getByAltText('Event poster preview')).toHaveAttribute(
      'src',
      'https://cdn.example.com/poster.jpg'
    );
    expect(screen.getByText('Custom')).toBeInTheDocument();

    render(
      <EventCard
        event={makeEvent({
          name: 'XSS Guarded Show',
          category: 'concert',
          image_url: 'javascript:alert(1)',
        })}
        onBookClick={vi.fn()}
      />
    );
    expect(screen.getByAltText('XSS Guarded Show')).toHaveAttribute('src', '/images/concert.jpg');
  });
});
