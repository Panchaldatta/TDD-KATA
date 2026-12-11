import { useCallback, useEffect, useState } from 'react';
import { QrCode } from 'lucide-react';
import { authApi } from './api/client';
import { AdminPanel } from './components/AdminPanel';
import { AuthView } from './components/AuthView';
import { BrandLogo } from './components/BrandLogo';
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
  const [quickSearchQuery, setQuickSearchQuery] = useState('');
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

  function handleSelectTab(tab: ActiveTab) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  function handleQuickSearch(query: string) {
    setQuickSearchQuery(query);
    setActiveTab('events');
  }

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
      <div className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-sm font-semibold text-[#6E6E77]">Loading EventPulse...</p>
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
    <div className="flex min-h-screen flex-col bg-white text-[#131316]">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onLogout={() => void handleLogout()}
        onQuickSearch={handleQuickSearch}
      />

      <main className="w-full flex-1">
        {activeTab === 'events' && (
          <EventsDashboard
            externalSearchQuery={quickSearchQuery}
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

      {/* District Exact Dark Footer (#19191E) matching district.in/events/ */}
      <footer className="bg-[#19191E] text-white">
        <div className="mx-auto max-w-7xl px-4 pb-12 pt-14 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
            {/* Col 1: White District-style Wordmark + Social Icons */}
            <div className="space-y-5 lg:col-span-3">
              <button
                type="button"
                onClick={() => handleSelectTab('events')}
                className="flex cursor-pointer items-center text-left"
              >
                <BrandLogo variant="on-dark" />
              </button>

              <p className="text-xs leading-relaxed text-[#9A9AA3]">
                Your destination for live concerts, stadium matches, conferences, and digital entry passes.
              </p>

              <div className="flex items-center gap-3.5 text-[#D1D1D6]">
                <a href="#events-grid" aria-label="Facebook" className="transition hover:text-white">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12Z" />
                  </svg>
                </a>
                <a href="#events-grid" aria-label="Instagram" className="transition hover:text-white">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="2" width="20" height="20" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                  </svg>
                </a>
                <a href="#events-grid" aria-label="X" className="transition hover:text-white">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
                  </svg>
                </a>
                <a href="#events-grid" aria-label="YouTube" className="transition hover:text-white">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Col 2: Our Products */}
            <div className="space-y-3 lg:col-span-2">
              <h3 className="text-sm font-bold text-white">Our Products</h3>
              <ul className="space-y-2.5 text-xs text-[#A1A1AA]">
                {['Concerts', 'Conferences', 'Sports', 'Theatre', 'Digital Passes'].map((label) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('events')}
                      className="cursor-pointer transition hover:text-white"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Col 3: Help */}
            <div className="space-y-3 lg:col-span-2">
              <h3 className="text-sm font-bold text-white">Help</h3>
              <ul className="space-y-2.5 text-xs text-[#A1A1AA]">
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('bookings')}
                    className="cursor-pointer transition hover:text-white"
                  >
                    Manage Bookings
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('bookings')}
                    className="cursor-pointer transition hover:text-white"
                  >
                    Cancellation Policy
                  </button>
                </li>
                <li>
                  <a href="mailto:concierge@eventpulse.com" className="transition hover:text-white">
                    Contact Us
                  </a>
                </li>
              </ul>
            </div>

            {/* Col 4: Quick Links */}
            <div className="space-y-3 lg:col-span-2">
              <h3 className="text-sm font-bold text-white">Quick Links</h3>
              <ul className="space-y-2.5 text-xs text-[#A1A1AA]">
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('events')}
                    className="cursor-pointer transition hover:text-white"
                  >
                    Upcoming Events
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectTab(user.role === 'admin' ? 'admin' : 'events')}
                    className="cursor-pointer transition hover:text-white"
                  >
                    {user.role === 'admin' ? 'Admin Studio' : 'List your events'}
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 5: Download App QR Box (matching district.in footer card) */}
            <div className="space-y-3 lg:col-span-3">
              <h3 className="text-sm font-bold text-white">Instant Digital Pass</h3>
              <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#232329] p-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white text-[#131316]">
                  <QrCode className="h-11 w-11" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Scan at Venue Gate</p>
                  <p className="mt-1 text-[11px] leading-snug text-[#A1A1AA]">
                    Instant barcode &amp; QR entry pass after booking
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright + Legal Row */}
        <div className="border-t border-white/10 py-5">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-[#8E8E98] sm:flex-row sm:px-6">
            <p>© 2026 EventPulse. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <span>Terms &amp; Conditions</span>
              <span>Privacy Policy</span>
            </div>
          </div>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
