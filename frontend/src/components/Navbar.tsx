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
    `inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wide transition ${
      activeTab === tab
        ? 'bg-[#FF6B00] text-white shadow-sm'
        : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#222531]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectTab('events')}
          className="flex cursor-pointer items-center gap-3 text-left"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-sm font-extrabold text-white ring-2 ring-white/20">
            {initials || 'EP'}
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#222531] bg-[#FF6B00]" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-300">Hi Welcome</p>
            <p className="text-sm font-extrabold tracking-tight text-white">
              {user.name}
            </p>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className={navBtnClass('events')}
          >
            <Calendar className="h-3.5 w-3.5" />
            Upcoming Events
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('bookings')}
            className={navBtnClass('bookings')}
          >
            <Ticket className="h-3.5 w-3.5" />
            My Bookings
          </button>
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onSelectTab('admin')}
              className={navBtnClass('admin')}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Studio
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-[11px] text-slate-400">Account</p>
            <p className="text-xs font-semibold text-white">
              {maskEmail(user.email)} ·{' '}
              <span className="font-bold uppercase text-[#FF6B00]">
                {user.role}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:border-rose-400/40 hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
