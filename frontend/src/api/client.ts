import type {
  AdminAnalytics,
  AuthResponse,
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchFilters,
  User,
} from '../types';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Read Double-Submit CSRF token from browser cookies (never stored in localStorage). */
function getCsrfToken(): string {
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith('csrf_token='));
  return match ? decodeURIComponent(match.split('=')[1]) : '';
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (STATE_CHANGING_METHODS.has(method)) {
    const csrf = getCsrfToken();
    if (csrf) {
      headers.set('X-CSRF-Token', csrf);
    }
  }

  const response = await fetch(path, {
    ...init,
    method,
    headers,
    credentials: 'include',
  });

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const detail =
      data && typeof data.detail === 'string'
        ? data.detail
        : 'Request failed. Please check your input and try again.';
    throw new ApiError(detail, response.status);
  }

  return data as T;
}

export const authApi = {
  register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  logout(): Promise<{ message: string }> {
    return apiRequest<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    });
  },
  me(): Promise<User> {
    return apiRequest<User>('/api/auth/me');
  },
};

export const eventsApi = {
  listUpcoming(): Promise<EventItem[]> {
    return apiRequest<EventItem[]>('/api/events');
  },
  search(filters: EventSearchFilters): Promise<EventItem[]> {
    const params = new URLSearchParams();
    if (filters.name?.trim()) params.set('name', filters.name.trim());
    if (filters.venue?.trim()) params.set('venue', filters.venue.trim());
    if (filters.category?.trim()) params.set('category', filters.category.trim());
    if (filters.start_date) params.set('start_date', new Date(filters.start_date).toISOString());
    if (filters.end_date) params.set('end_date', new Date(filters.end_date).toISOString());
    if (filters.min_price) params.set('min_price', filters.min_price);
    if (filters.max_price) params.set('max_price', filters.max_price);

    const query = params.toString();
    return apiRequest<EventItem[]>(query ? `/api/events/search?${query}` : '/api/events');
  },
  create(payload: EventPayload): Promise<EventItem> {
    return apiRequest<EventItem>('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(eventId: number, payload: EventPayload): Promise<EventItem> {
    return apiRequest<EventItem>(`/api/events/${eventId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  remove(eventId: number): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(`/api/events/${eventId}`, {
      method: 'DELETE',
    });
  },
  addSeats(eventId: number, seats: number): Promise<EventItem> {
    return apiRequest<EventItem>(`/api/events/${eventId}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    });
  },
};

export const bookingsApi = {
  book(eventId: number, tickets: number): Promise<BookingItem> {
    return apiRequest<BookingItem>(`/api/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    });
  },
  myBookings(): Promise<BookingItem[]> {
    return apiRequest<BookingItem[]>('/api/bookings/me');
  },
  cancel(bookingId: number): Promise<BookingItem> {
    return apiRequest<BookingItem>(`/api/bookings/${bookingId}/cancel`, {
      method: 'POST',
    });
  },
};

export const adminApi = {
  analytics(): Promise<AdminAnalytics> {
    return apiRequest<AdminAnalytics>('/api/admin/analytics');
  },
};
