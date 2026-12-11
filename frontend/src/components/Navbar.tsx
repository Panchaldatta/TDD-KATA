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
    `inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold tracking-tight transition-all duration-200 ${
      activeTab === tab
        ? 'bg-[#FD4621] text-white shadow-sm shadow-[#FD4621]/30'
        : 'text-white/80 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#071516]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectTab('events')}
          className="flex cursor-pointer items-center gap-3 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FD4621] text-white shadow-md shadow-[#FD4621]/30">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">
              EventPulse
            </span>
            <p className="text-[11px] font-medium text-white/60">
              Live Events & Experiences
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
          <div className="hidden items-center gap-2.5 sm:flex">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-white ring-1 ring-white/20">
              {initials || 'EP'}
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#071516] bg-[#FD4621]" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold leading-tight text-white">
                {user.name}
              </p>
              <p className="text-[11px] text-white/60">
                {maskEmail(user.email)} ·{' '}
                <span className="font-bold uppercase text-[#FFA33B]">
                  {user.role}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:border-[#FD4621] hover:bg-[#FD4621]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
