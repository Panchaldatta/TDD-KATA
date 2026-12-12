export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface EventItem {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  image_url?: string | null;
  created_at: string;
}

export interface EventPayload {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  image_url?: string | null;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  start_date?: string;
  end_date?: string;
  min_price?: string;
  max_price?: string;
}

export interface EventSummary {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  image_url?: string | null;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingItem {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
  event: EventSummary | null;
}

export interface AdminCategoryMetric {
  category: string;
  event_count: number;
  seats_available: number;
  tickets_sold: number;
  revenue: number;
}

export interface AdminTopEventMetric {
  event_id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  image_url?: string | null;
  ticket_price: number;
  seats_available: number;
  tickets_sold: number;
  revenue: number;
  sell_through_pct: number;
}

export interface AdminDailyTrendPoint {
  date: string;
  tickets_sold: number;
  revenue: number;
  bookings_count: number;
}

export interface AdminRecentBooking {
  id: number;
  customer_name: string;
  customer_email: string;
  event_id: number;
  event_code: string;
  event_name: string;
  tickets: number;
  total_price: number;
  status: BookingStatus;
  booked_at: string;
}

export interface AdminAnalytics {
  total_events: number;
  upcoming_events: number;
  total_seats_available: number;
  sold_out_events: number;
  gross_revenue: number;
  refunded_amount: number;
  confirmed_bookings: number;
  cancelled_bookings: number;
  tickets_sold: number;
  registered_users: number;
  sell_through_rate: number;
  category_breakdown: AdminCategoryMetric[];
  top_events: AdminTopEventMetric[];
  daily_trend: AdminDailyTrendPoint[];
  recent_bookings: AdminRecentBooking[];
}
