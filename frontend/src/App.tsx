import { useCallback, useEffect, useState } from 'react';
import { Clock, Globe, Mail, MapPin, Phone, ShieldCheck, Ticket } from 'lucide-react';
import { authApi } from './api/client';
import { AdminPanel } from './components/AdminPanel';
import { AuthView } from './components/AuthView';
import { EventsDashboard } from './components/EventsDashboard';
import { MyBookingsPage } from './components/MyBookingsPage';
import { ActiveTab, Navbar } from './components/Navbar';
import { ToastContainer, ToastMessage } from './components/Toast';
import type { User } from './types';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [refreshKey, setRefreshKey] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], text: string) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, type, text }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  useEffect(() => {
    let active = true;
    authApi
      .me()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setActiveTab('events');
      window.history.replaceState(null, '', '/');
    }
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F9F9]">
        <p className="text-sm font-semibold text-[#5F556A]">Loading EventPulse...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthView
          onAuthenticated={(u) => {
            setUser(u);
            notify('success', `Welcome, ${u.name}!`);
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9F9]">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={() => void handleLogout()}
      />

      <main className="w-full flex-1">
        {activeTab === 'events' && (
          <EventsDashboard
            key={`events-${refreshKey}`}
            onBooked={() => setRefreshKey((k) => k + 1)}
            onNotify={notify}
          />
        )}
        {activeTab === 'bookings' && (
          <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
            <MyBookingsPage key={`bookings-${refreshKey}`} onNotify={notify} />
          </div>
        )}
        {activeTab === 'admin' && user.role === 'admin' && (
          <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
            <AdminPanel
              onEventsChanged={() => setRefreshKey((k) => k + 1)}
              onNotify={notify}
            />
          </div>
        )}
      </main>

      {/* Turie 5-Column Light Editorial Footer (tp-footer-two) */}
      <footer className="border-t border-[#071516]/10 bg-[#F2F5F5] text-[#071516]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
            {/* Col 1: Brand & Bio */}
            <div className="space-y-4 lg:col-span-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FD4621] text-white shadow-md shadow-[#FD4621]/25">
                  <Ticket className="h-5 w-5" />
                </span>
                <div>
                  <span className="text-xl font-extrabold tracking-tight text-[#071516]">
                    EventPulse
                  </span>
                  <p className="text-xs font-medium text-[#5F556A]">
                    Live Events & Experiences
                  </p>
                </div>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-[#5F556A]">
                Your trusted destination for live concerts, conferences, sports arenas, and stage
                theatre — with atomic seat protection and instant digital passes.
              </p>
              <div className="flex items-center gap-2.5 pt-1">
                {['Concerts', 'Summits', 'Sports', 'Theatre'].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      setActiveTab('events');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="cursor-pointer rounded-full border border-[#071516]/10 bg-white px-3 py-1 text-[11px] font-semibold text-[#5F556A] transition hover:border-[#FD4621] hover:bg-[#FD4621] hover:text-white"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Col 2: Explore */}
            <div className="space-y-3 lg:col-span-2">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#071516]">
                Explore
              </h3>
              <ul className="space-y-2.5 text-sm text-[#5F556A]">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('events');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="cursor-pointer transition hover:text-[#FD4621]"
                  >
                    Upcoming Events
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('bookings');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="cursor-pointer transition hover:text-[#FD4621]"
                  >
                    My Bookings
                  </button>
                </li>
                {user.role === 'admin' && (
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('admin');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="cursor-pointer transition hover:text-[#FD4621]"
                    >
                      Admin Studio
                    </button>
                  </li>
                )}
              </ul>
            </div>

            {/* Col 3: Guarantees */}
            <div className="space-y-3 lg:col-span-3">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#071516]">
                Ticket Guarantees
              </h3>
              <ul className="space-y-2.5 text-sm text-[#5F556A]">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#FD4621]" />
                  Atomic DB Seat Locking
                </li>
                <li className="flex items-center gap-2">
                  <Ticket className="h-4 w-4 shrink-0 text-[#FD4621]" />
                  Instant Digital Ticket Pass
                </li>
                <li className="flex items-center gap-2">
                  <Globe className="h-4 w-4 shrink-0 text-[#FD4621]" />
                  Pre-Showtime Cancellation
                </li>
              </ul>
            </div>

            {/* Col 4: Concierge Contact */}
            <div className="space-y-3 lg:col-span-3">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#071516]">
                Box Office Support
              </h3>
              <ul className="space-y-2.5 text-sm text-[#5F556A]">
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-[#FD4621]" />
                  <span>+91 (011) 4100-PULSE</span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-[#FD4621]" />
                  <span>concierge@eventpulse.local</span>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-[#FD4621]" />
                  <span>New Delhi · Mumbai · Bengaluru</span>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0 text-[#FD4621]" />
                  <span>24/7 Digital Pass Verification</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Turie Footer Bottom Strip */}
        <div className="border-t border-[#071516]/10 bg-white/60 py-4">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-[#5F556A] sm:flex-row sm:px-6">
            <p>© 2026 EventPulse Ticketing. All rights reserved.</p>
            <p className="font-medium text-[#071516]">
              Atomic Seat Reservations · Instant Digital Passes · Verified Organisers
            </p>
          </div>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
