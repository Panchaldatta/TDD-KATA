import { useCallback, useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { authApi, bookingsApi } from './api/client';
import { AdminPanel } from './components/AdminPanel';
import { AuthView } from './components/AuthView';
import { EventsDashboard } from './components/EventsDashboard';
import { MyBookingsPage } from './components/MyBookingsPage';
import { ActiveTab, Navbar } from './components/Navbar';
import { ToastContainer, ToastMessage } from './components/Toast';
import { WordmarkFooter } from './components/WordmarkFooter';
import type { User } from './types';
import { isAdminPath, isRegisterPath, parseTabFromPath, pathForTab } from './utils/routes';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [activeTab, setActiveTab] = useState<ActiveTab>(() =>
    parseTabFromPath(window.location.pathname || '/')
  );
  const [refreshKey, setRefreshKey] = useState(0);
  const [quickSearchQuery, setQuickSearchQuery] = useState('');
  const [navCategory, setNavCategory] = useState('');
  const [navCity, setNavCity] = useState('All Cities');
  const [activePassCount, setActivePassCount] = useState(0);
  const [activeSpend, setActiveSpend] = useState(0);
  const [refundedTotal, setRefundedTotal] = useState(0);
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

  useEffect(() => {
    const onPopState = () => {
      const nextPath = window.location.pathname || '/';
      setPathname(nextPath);
      setActiveTab(parseTabFromPath(nextPath));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!user) {
      setActivePassCount(0);
      setActiveSpend(0);
      setRefundedTotal(0);
      return;
    }
    let active = true;
    bookingsApi
      .myBookings()
      .then((list) => {
        if (active) {
          const confirmed = list.filter((b) => b.status === 'confirmed');
          const cancelled = list.filter((b) => b.status === 'cancelled');
          setActivePassCount(confirmed.length);
          setActiveSpend(confirmed.reduce((sum, b) => sum + b.total_price, 0));
          setRefundedTotal(cancelled.reduce((sum, b) => sum + b.total_price, 0));
        }
      })
      .catch(() => {
        if (active) {
          setActivePassCount(0);
          setActiveSpend(0);
          setRefundedTotal(0);
        }
      });
    return () => {
      active = false;
    };
  }, [user, refreshKey]);

  function navigateToPath(nextPath: string) {
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
    setPathname(nextPath);
    setActiveTab(parseTabFromPath(nextPath));
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  function handleSelectTab(tab: ActiveTab) {
    navigateToPath(pathForTab(tab));
  }

  function handleQuickSearch(query: string) {
    setQuickSearchQuery(query);
    handleSelectTab('events');
  }

  function handleSelectCategory(category: string) {
    setNavCategory(category);
    handleSelectTab('events');
  }

  function handleSelectCity(city: string) {
    setNavCity(city);
    handleSelectTab('events');
  }

  async function handleLogout() {
    const stayInAdminPortal = isAdminPath(pathname);
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      const nextUrl = stayInAdminPortal ? '/admin' : '/';
      window.history.replaceState(null, '', nextUrl);
      setPathname(nextUrl);
      setActiveTab(parseTabFromPath(nextUrl));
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
    const adminRoute = isAdminPath(pathname);
    const registerRoute = isRegisterPath(pathname);
    return (
      <>
        <AuthView
          key={adminRoute ? 'admin' : 'user'}
          portal={adminRoute ? 'admin' : 'user'}
          initialMode={registerRoute ? 'register' : 'login'}
          onSwitchPortal={(nextPortal) =>
            navigateToPath(nextPortal === 'admin' ? '/admin' : '/')
          }
          onAuthenticated={(u) => {
            setUser(u);
            if (adminRoute && u.role === 'admin') {
              navigateToPath('/admin');
            } else if (adminRoute && u.role !== 'admin') {
              notify('error', 'Signed in, but this account does not have Admin permissions.');
            } else {
              notify('success', `Welcome, ${u.name}!`);
            }
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (activeTab === 'admin' && user.role === 'admin') {
    return (
      <>
        <AdminPanel
          adminUser={user}
          onOpenCustomerSite={() => handleSelectTab('events')}
          onLogout={() => void handleLogout()}
          onEventsChanged={() => setRefreshKey((k) => k + 1)}
          onNotify={notify}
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
        activeCategory={navCategory}
        selectedCity={navCity}
        activePassCount={activePassCount}
        activeSpend={activeSpend}
        refundedTotal={refundedTotal}
        onSelectTab={handleSelectTab}
        onSelectCategory={handleSelectCategory}
        onSelectCity={handleSelectCity}
        onLogout={() => void handleLogout()}
        onQuickSearch={handleQuickSearch}
      />

      <main className="w-full flex-1">
        {activeTab === 'events' && (
          <EventsDashboard
            externalSearchQuery={quickSearchQuery}
            externalCategory={navCategory}
            externalCity={navCity}
            onCategorySync={setNavCategory}
            onCitySync={setNavCity}
            onBooked={() => setRefreshKey((k) => k + 1)}
            onNotify={notify}
          />
        )}
        {activeTab === 'bookings' && (
          <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
            <MyBookingsPage
              key={`bookings-${refreshKey}`}
              onNotify={notify}
              onBookingsChanged={() => setRefreshKey((k) => k + 1)}
            />
          </div>
        )}
        {activeTab === 'admin' && user.role !== 'admin' && (
          <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
            <div className="mx-auto max-w-lg rounded-3xl border border-[#ECECF2] bg-[#FAFAFC] p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h1 className="mt-4 text-2xl font-extrabold text-[#131316]">
                Admin Access Required
              </h1>
              <p className="mt-2 text-sm text-[#545459]">
                The <span className="font-mono font-bold">/admin</span> portal is restricted to EventPulse administrators.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectTab('events')}
                  className="cursor-pointer rounded-2xl border border-[#E2E2EA] bg-white px-5 py-2.5 text-xs font-bold text-[#131316] transition hover:border-[#131316]"
                >
                  Back to Upcoming Events
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="cursor-pointer rounded-2xl bg-[#131316] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#7C3AED]"
                >
                  Sign in as Admin
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Editorial WordmarkFooter tailored to EventPulse */}
      <WordmarkFooter
        name="EventPulse"
        legalName="EventPulse Ticketing, Inc."
        year={2026}
        description="Discover live concerts, stadium matches, tech summits, and stage theatre — reserve seats atomically with instant digital entry passes."
        status="All box-office systems operational"
        email="concierge@eventpulse.com"
        credit={{
          label: 'Instant QR Entry Passes',
          href: '#bookings',
          onClick: () => handleSelectTab('bookings'),
        }}
        columns={[
          {
            title: 'Explore',
            links: [
              { label: 'Upcoming Events', href: '#events', onClick: () => handleSelectTab('events') },
              { label: 'Concerts & Live Music', href: '#events-grid', onClick: () => handleSelectTab('events') },
              { label: 'Stadium Sports', href: '#events-grid', onClick: () => handleSelectTab('events') },
              { label: 'Theatre & Plays', href: '#events-grid', onClick: () => handleSelectTab('events') },
            ],
          },
          {
            title: 'Ticketing',
            links: [
              { label: 'My Bookings', href: '#bookings', onClick: () => handleSelectTab('bookings') },
              { label: 'Digital Passes', href: '#bookings', onClick: () => handleSelectTab('bookings') },
              { label: 'Free Cancellation', href: '#bookings', onClick: () => handleSelectTab('bookings') },
              ...(user.role === 'admin'
                ? [{ label: 'Admin Studio', href: '#admin', onClick: () => handleSelectTab('admin') }]
                : []),
            ],
          },
          {
            title: 'Support',
            links: [
              { label: 'Concierge Desk', href: 'mailto:concierge@eventpulse.com' },
              { label: 'Venue Hub', href: '#events-grid', onClick: () => handleSelectTab('events') },
              { label: 'Terms & Privacy', href: '#events', onClick: () => handleSelectTab('events') },
            ],
          },
        ]}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
