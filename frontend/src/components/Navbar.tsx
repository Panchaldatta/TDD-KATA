import { Calendar, LogOut, MapPin, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import type { User } from '../types';
import { maskEmail } from '../utils/format';
import { BrandLogo } from './BrandLogo';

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

  const navBtnClass = (tab: ActiveTab) => {
    const active = activeTab === tab;
    return `inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold tracking-tight transition-all duration-200 ${
      active
        ? 'bg-[#7C3AED] text-white shadow-lg shadow-[#7C3AED]/30'
        : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
    }`;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0A11]/90 text-white backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className="flex cursor-pointer items-center text-left"
          >
            <BrandLogo variant="on-dark" />
          </button>

          <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-slate-300 2xl:inline-flex">
            <MapPin className="h-3.5 w-3.5 text-[#A78BFA]" />
            All Cities · Live District
          </span>
        </div>

        <nav
          className="flex flex-wrap items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#14131D] p-1"
          aria-label="Main navigation"
        >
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

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-[11px] lg:flex">
            <span className="text-slate-300">{maskEmail(user.email)}</span>
            <span className="rounded-full bg-[#7C3AED]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C4B5FD]">
              {user.role}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('bookings')}
            className="turie-btn-primary hidden cursor-pointer items-center gap-1.5 rounded-full bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white hover:bg-[#6D28D9] sm:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FDE68A]" />
            My Passes
          </button>

          <div
            title={`${user.name} (${user.role})`}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#1B1927] text-xs font-bold text-white sm:flex"
          >
            {initials || 'EP'}
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-rose-500/60 hover:bg-rose-500/20 hover:text-white active:scale-95"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
