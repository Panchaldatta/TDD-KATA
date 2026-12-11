import { useCallback, useEffect, useState } from 'react';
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

      {/* Turie 5-Column Editorial Footer (tp-footer-two + contained skyline shape + Payment Channels) */}
      <footer className="bg-white text-[#071516]">
        {/* Contained Turie City/Venue Skyline Shape (.tp-footer-two-shape) */}
        {activeTab === 'events' && (
          <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
            <svg
              aria-hidden="true"
              viewBox="0 0 1280 210"
              preserveAspectRatio="xMidYMax meet"
              className="block h-32 w-full text-[#0B0B0D] sm:h-48"
              fill="currentColor"
            >
              <path d="M16,204 Q8,204 8,194 L8,176 C34,158 58,154 88,162 L88,136 L114,136 L114,158 L128,158 L128,108 L144,122 L152,122 L152,134 L178,134 L184,116 L202,116 L202,148 L224,148 L224,120 L256,120 L256,154 L276,154 L276,118 L292,102 L304,102 L304,76 L312,56 L305,40 L316,22 L322,40 L328,26 L334,42 L336,64 L344,78 L344,108 L360,126 L360,148 L384,148 L384,112 L416,112 L416,96 L434,82 L452,96 L452,134 L468,134 L468,86 L498,86 L498,128 L516,128 L516,66 L542,66 L542,108 L568,108 L568,54 L596,54 L604,24 L612,54 L636,54 L636,114 L658,114 L658,76 L690,76 L690,122 L714,122 L714,68 L748,68 L748,118 L774,118 L774,84 C774,64 804,56 824,56 C844,56 874,64 874,84 L874,118 L904,118 L904,72 L932,52 L960,72 L960,124 L986,124 L986,58 L1018,40 L1018,118 L1042,118 L1042,88 L1082,88 L1082,128 L1110,128 L1110,96 L1144,96 L1144,132 L1168,132 L1168,108 L1206,108 L1206,142 C1232,136 1254,148 1272,172 L1272,194 Q1272,204 1262,204 Z" />
            </svg>
          </div>
        )}

        <div className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:pt-20">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
            {/* Col 1: Brand, Bio & Minimal Social Icons */}
            <div className="space-y-5 lg:col-span-3">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('events');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex cursor-pointer items-center text-left"
              >
                <BrandLogo variant="on-light" />
              </button>

              <p className="text-[14px] leading-relaxed text-[#5F556A]">
                This ticketing platform takes live events to a whole new level. Fast discovery, atomic locking, and instant passes.
              </p>

              {/* Turie Monochrome Social Icons (hover -> #FD4621) */}
              <div className="flex items-center gap-4 pt-1 text-[#5F556A]">
                <a
                  href="#events-grid"
                  aria-label="Facebook"
                  className="transition-colors duration-200 hover:text-[#FD4621]"
                >
                  <svg width="11" height="16" viewBox="0 0 12 18" fill="none">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M1.628 7.777C.911 7.777.762 7.918.762 8.592v1.222c0 .674.15.815.866.815h1.734v4.889c0 .674.15.815.866.815h1.734c.717 0 .866-.141.866-.815v-4.889h1.947c.543 0 .684-.1.833-.591l.371-1.222c.256-.842.099-1.039-.833-1.039H6.828V5.74c0-.45.388-.815.867-.815h2.467c.717 0 .866-.14.866-.815V2.481c0-.674-.15-.815-.866-.815H7.695c-2.393 0-4.333 1.824-4.333 4.074v2.037H1.628Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
                <a
                  href="#events-grid"
                  aria-label="X"
                  className="transition-colors duration-200 hover:text-[#FD4621]"
                >
                  <svg width="15" height="13" viewBox="0 0 16 14" fill="none">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M5.289.715H.667l5.48 7.2L1.018 13.956h2.37l3.88-4.569 3.444 4.527h4.622L9.695 6.504l.01.013L14.56.799H12.19L8.584 5.045 5.289.715Zm-2.07 1.26h1.438l8.125 10.677h-1.439L3.218 1.976Z"
                      fill="currentColor"
                    />
                  </svg>
                </a>
                <a
                  href="#events-grid"
                  aria-label="Global Showcase"
                  className="transition-colors duration-200 hover:text-[#FD4621]"
                >
                  <svg width="17" height="17" viewBox="0 0 20 20" fill="none">
                    <circle cx="10" cy="10" r="8.38" stroke="currentColor" strokeWidth="1.5" />
                    <path
                      d="M18.38 11.06c-.78-.15-1.58-.22-2.39-.22-4.49 0-8.48 2.3-11.02 5.87M15.87 4.13C13.24 7.21 9.3 9.16 4.9 9.16c-1.13 0-2.23-.13-3.28-.37M12.19 18.38c.21-1.02.32-2.07.32-3.15 0-5.29-2.65-9.97-6.7-12.77"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
                <a
                  href="#events-grid"
                  aria-label="Instagram"
                  className="transition-colors duration-200 hover:text-[#FD4621]"
                >
                  <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
                    <path
                      d="M1.666 9c0-3.457 0-5.186 1.074-6.26C3.814 1.666 5.542 1.666 9 1.666s5.185 0 6.259 1.074c1.074 1.074 1.074 2.803 1.074 6.26s0 5.185-1.074 6.259c-1.074 1.074-2.803 1.074-6.26 1.074s-5.185 0-6.259-1.074C1.666 14.185 1.666 12.456 1.666 9Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M12.475 9a3.474 3.474 0 1 1-6.948 0 3.474 3.474 0 0 1 6.948 0Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M13.251 4.754h-.009"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </a>
              </div>
            </div>

            {/* Col 2: Company */}
            <div className="space-y-4 lg:col-span-2 lg:pl-6">
              <h3 className="text-[18px] font-semibold text-[#071516]">Company</h3>
              <ul className="space-y-3.5 text-[15px] text-[#071516]/80">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('events');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="cursor-pointer transition-colors hover:text-[#FD4621]"
                  >
                    About us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('events');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="cursor-pointer transition-colors hover:text-[#FD4621]"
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
                    className="cursor-pointer transition-colors hover:text-[#FD4621]"
                  >
                    My Bookings
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab(user.role === 'admin' ? 'admin' : 'events');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="cursor-pointer transition-colors hover:text-[#FD4621]"
                  >
                    {user.role === 'admin' ? 'Admin Studio' : 'Partner Venues'}
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 3: Useful Links */}
            <div className="space-y-4 lg:col-span-2 lg:pl-4">
              <h3 className="text-[18px] font-semibold text-[#071516]">Useful Links</h3>
              <ul className="space-y-3.5 text-[15px] text-[#071516]/80">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('events');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="cursor-pointer transition-colors hover:text-[#FD4621]"
                  >
                    Ticket Guarantees
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('bookings');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="cursor-pointer transition-colors hover:text-[#FD4621]"
                  >
                    Cancellation Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('bookings');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="cursor-pointer transition-colors hover:text-[#FD4621]"
                  >
                    Digital Passes
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('events');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="cursor-pointer transition-colors hover:text-[#FD4621]"
                  >
                    Venue Guides
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 4: Services */}
            <div className="space-y-4 lg:col-span-2 lg:pl-4">
              <h3 className="text-[18px] font-semibold text-[#071516]">Services</h3>
              <ul className="space-y-3.5 text-[15px] text-[#071516]/80">
                {['Live Concerts', 'Tech Summits', 'Stadium Sports', 'Stage Theatre'].map((label) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('events');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="cursor-pointer transition-colors hover:text-[#FD4621]"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Col 5: Contact */}
            <div className="space-y-3 lg:col-span-3 lg:pl-4">
              <h3 className="text-[18px] font-semibold text-[#071516]">Contact</h3>
              <p className="text-[17px] font-medium leading-snug text-[#071516]">
                4100 Connaught Place, Box Office Hub, New Delhi 110001
              </p>
              <div className="pt-2">
                <span className="block text-[15px] text-[#071516]/75">Supporter :</span>
                <a
                  href="tel:+911141007857"
                  className="mt-1 inline-block text-[20px] font-semibold tracking-tight text-[#FD4621] transition-colors hover:text-[#071516]"
                >
                  +91 (011) 4100-7857
                </a>
                <p className="mt-1 text-xs text-[#5F556A]">concierge@eventpulse.com</p>
              </div>
            </div>
          </div>
        </div>

        {/* Turie Bottom Copyright + Payment Channels Bar */}
        <div className="border-t border-[#071516]/10 bg-white py-5">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm text-[#5F556A] sm:flex-row sm:px-6">
            <p>
              2026 <span className="font-semibold text-[#FD4621]">EventPulse</span> © All rights reserved
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-semibold text-[#071516]">Payment Channels :</span>

              {/* VISA SVG Badge */}
              <span
                aria-label="Visa"
                className="inline-flex h-8 items-center rounded border border-[#071516]/12 bg-white px-2.5 shadow-2xs"
              >
                <svg viewBox="0 0 48 16" className="h-3.5 w-auto" aria-hidden="true">
                  <text
                    x="2"
                    y="13"
                    fill="#1A1F71"
                    fontFamily="Arial, sans-serif"
                    fontWeight="900"
                    fontStyle="italic"
                    fontSize="14"
                    letterSpacing="-0.5"
                  >
                    VISA
                  </text>
                </svg>
              </span>

              {/* UPI Tricolour SVG Badge */}
              <span
                aria-label="UPI"
                className="inline-flex h-8 items-center gap-1 rounded border border-[#071516]/12 bg-white px-2.5 shadow-2xs"
              >
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d="M2 2l6 6-6 6V2Z" fill="#097939" />
                  <path d="M7 2l6 6-6 6V2Z" fill="#ED752E" />
                </svg>
                <span className="text-[11px] font-extrabold tracking-tight text-[#071516]">UPI</span>
              </span>

              {/* Discover Orange Arc SVG Badge */}
              <span
                aria-label="Discover"
                className="inline-flex h-8 items-center gap-0.5 rounded border border-[#071516]/12 bg-white px-2.5 shadow-2xs"
              >
                <span className="text-[10px] font-extrabold tracking-tight text-[#071516]">
                  DISC
                </span>
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#FF6000]" />
                <span className="text-[10px] font-extrabold tracking-tight text-[#071516]">
                  VER
                </span>
              </span>

              {/* Mastercard Overlapping Circles SVG Badge */}
              <span
                aria-label="Mastercard"
                className="inline-flex h-8 items-center rounded border border-[#071516]/12 bg-white px-2.5 shadow-2xs"
              >
                <svg viewBox="0 0 36 22" className="h-4 w-auto" aria-hidden="true">
                  <circle cx="13" cy="11" r="8" fill="#EB001B" />
                  <circle cx="23" cy="11" r="8" fill="#F79E1B" fillOpacity="0.9" />
                </svg>
              </span>

              {/* Google Pay 4-Color G SVG Badge */}
              <span
                aria-label="Google Pay"
                className="inline-flex h-8 items-center gap-1 rounded border border-[#071516]/12 bg-white px-2.5 shadow-2xs"
              >
                <svg viewBox="0 0 18 18" className="h-3.5 w-3.5" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M16.9 9.2c0-.6-.1-1.2-.2-1.7H9v3.3h4.4a3.8 3.8 0 0 1-1.6 2.5v2.1h2.6c1.5-1.4 2.5-3.5 2.5-6.2Z"
                  />
                  <path
                    fill="#34A853"
                    d="M9 17.2c2.2 0 4.1-.7 5.4-2l-2.6-2.1a4.8 4.8 0 0 1-7.2-2.5H1.9v2.2A8.1 8.1 0 0 0 9 17.2Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M4.6 10.6a4.8 4.8 0 0 1 0-3.2V5.2H1.9a8.1 8.1 0 0 0 0 7.6l2.7-2.2Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M9 4.2c1.2 0 2.3.4 3.1 1.2l2.3-2.3A8 8 0 0 0 1.9 5.2l2.7 2.2A4.8 4.8 0 0 1 9 4.2Z"
                  />
                </svg>
                <span className="text-[11px] font-bold text-[#5F556A]">Pay</span>
              </span>
            </div>
          </div>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
