import { Calendar, LogOut, Mail, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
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
  const isHeroHeader = activeTab === 'events';
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const navBtnClass = (tab: ActiveTab) => {
    const active = activeTab === tab;
    if (isHeroHeader) {
      return `inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold tracking-tight transition-all duration-200 ${
        active
          ? 'bg-white text-[#FD4621] shadow-sm'
          : 'text-white/90 hover:bg-white/15 hover:text-white'
      }`;
    }
    return `inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold tracking-tight transition-all duration-200 ${
      active
        ? 'bg-[#FD4621] text-white shadow-sm shadow-[#FD4621]/30'
        : 'text-white/80 hover:bg-white/10 hover:text-white'
    }`;
  };

  return (
    <header
      className={`sticky top-0 z-30 text-white transition-colors duration-300 ${
        isHeroHeader
          ? 'border-b border-white/20 bg-[#FD4621]/95 backdrop-blur-md'
          : 'border-b border-white/10 bg-[#071516]/95 backdrop-blur-md'
      }`}
    >
      {/* Turie Top Announcement Bar (tp-header-top-area) */}
      <div
        className={`hidden border-b text-[11px] sm:block ${
          isHeroHeader
            ? 'border-white/15 bg-[#E52700]/75 text-white/95'
            : 'border-white/10 bg-black/30 text-white/75'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 sm:px-6">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3 w-3 text-[#FFA33B]" />
              Atomic Seat Locking · Instant Digital Passes
            </span>
            <span className="hidden text-white/40 md:inline">|</span>
            <span className="hidden md:inline">Free cancellation before event start</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3 w-3 opacity-80" />
              {maskEmail(user.email)}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                isHeroHeader ? 'bg-white/20 text-white' : 'bg-[#FD4621]/20 text-[#FFA33B]'
              }`}
            >
              {user.role}
            </span>
          </div>
        </div>
      </div>

      {/* Turie Main Translucent Header (tp-header-4 tp-header-blur) */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectTab('events')}
          className="flex cursor-pointer items-center gap-3 text-left"
        >
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-full shadow-md ${
              isHeroHeader
                ? 'bg-white text-[#FD4621]'
                : 'bg-[#FD4621] text-white shadow-[#FD4621]/30'
            }`}
          >
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-white">
              EventPulse
            </span>
            <p className="text-[11px] font-medium text-white/75">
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
            <div
              className={`relative flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ring-1 ${
                isHeroHeader
                  ? 'bg-white/20 text-white ring-white/35'
                  : 'bg-white/10 text-white ring-white/20'
              }`}
            >
              {initials || 'EP'}
              <span
                className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 ${
                  isHeroHeader
                    ? 'border-[#FD4621] bg-[#FFA33B]'
                    : 'border-[#071516] bg-[#FD4621]'
                }`}
              />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold leading-tight text-white">
                {user.name}
              </p>
              <p className="text-[11px] text-white/75">
                {user.role === 'admin' ? 'Box Office Admin' : 'Verified Member'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
              isHeroHeader
                ? 'bg-[#071516] text-white hover:bg-white hover:text-[#071516]'
                : 'border border-white/20 bg-white/5 text-white hover:border-[#FD4621] hover:bg-[#FD4621]'
            }`}
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
