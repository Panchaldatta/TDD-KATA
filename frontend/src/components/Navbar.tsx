import { Calendar, LogOut, ShieldCheck, Ticket } from 'lucide-react';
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
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const navBtnClass = (tab: ActiveTab) =>
    `inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
      activeTab === tab
        ? 'bg-[#FF6B00] text-white shadow-sm'
        : 'text-slate-600 hover:bg-orange-50 hover:text-[#FF6B00]'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectTab('events')}
          className="flex cursor-pointer items-center gap-2.5 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#222531] text-white shadow-sm">
            <Ticket className="h-5 w-5 text-[#FF6B00]" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-[#1E202A]">
              EventPulse
            </span>
            <p className="text-[11px] font-medium text-slate-500">
              Live Events & Passes
            </p>
          </div>
        </button>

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
          <div className="hidden items-center gap-2.5 sm:flex">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#222531] text-xs font-bold text-white">
              {initials || 'U'}
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#FF6B00]" />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold leading-tight text-[#1E202A]">
                {user.name}
              </p>
              <p className="text-xs text-slate-500">
                {maskEmail(user.email)} ·{' '}
                <span className="font-semibold uppercase text-[#FF6B00]">
                  {user.role}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#222531] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
