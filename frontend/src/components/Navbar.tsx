import { Calendar, ShieldCheck, Ticket, LogOut } from 'lucide-react';
import type { User } from '../types';
import { maskEmail } from '../utils/format';

export type ActiveTab = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function Navbar({ user, activeTab, onSelectTab, onLogout }: NavbarProps) {
  const navBtnClass = (tab: ActiveTab) =>
    `inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
      activeTab === tab
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              EventPulse
            </span>
            <p className="text-xs text-slate-500">Live Ticketing Platform</p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className={navBtnClass('events')}
          >
            <Calendar className="h-4 w-4" />
            Upcoming Events
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('bookings')}
            className={navBtnClass('bookings')}
          >
            <Ticket className="h-4 w-4" />
            My Bookings
          </button>
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onSelectTab('admin')}
              className={navBtnClass('admin')}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Studio
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-slate-800">{user.name}</p>
            <p className="text-xs text-slate-500">
              {maskEmail(user.email)} ·{' '}
              <span className="font-semibold uppercase text-indigo-600">
                {user.role}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
