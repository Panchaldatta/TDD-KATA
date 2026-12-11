import { useCallback, useEffect, useState } from 'react';
import { authApi } from './api/client';
import { AdminPanel } from './components/AdminPanel';
import { AuthView } from './components/AuthView';
import { EventsDashboard } from './components/EventsDashboard';
import { MyBookingsPage } from './components/MyBookingsPage';
import { ActiveTab, Navbar } from './components/Navbar';
import { ToastContainer, ToastMessage } from './components/Toast';
import { WordmarkFooter } from './components/WordmarkFooter';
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
