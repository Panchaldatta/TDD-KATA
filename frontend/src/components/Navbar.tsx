import { Calendar, LogOut, Mail, Phone, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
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
      return `inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[14px] font-semibold tracking-tight transition-all duration-200 ${
        active
          ? 'border-b-2 border-white text-white'
          : 'border-b-2 border-transparent text-white/85 hover:text-white'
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
      className={`sticky top-0 z-40 transition-colors duration-300 ${
        isHeroHeader
          ? 'bg-[#FD4621] text-white'
          : 'border-b border-white/10 bg-[#071516]/95 text-white backdrop-blur-md'
      }`}
    >
      {/* Turie White Top Utility Bar (tp-header-top-area) */}
      <div
        className={`hidden text-[13px] md:block ${
          isHeroHeader
            ? 'border-b border-black/10 bg-white text-[#5F556A]'
            : 'border-b border-white/10 bg-black/30 text-white/75'
        }`}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-12 items-center px-4 py-2 sm:px-6">
          <div className="col-span-4 flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[#FD4621]" />
              +91 (011) 4100-PULSE
            </span>
            <span className="h-3.5 w-px bg-current opacity-20" />
            <span className="inline-flex items-center gap-1.5 truncate">
              <Mail className="h-3.5 w-3.5 text-[#FD4621]" />
              concierge@eventpulse.local
            </span>
          </div>

          <div className="col-span-4 text-center">
            <p className="font-medium">
              <span className="font-bold text-[#FD4621]">Instant Digital Passes</span>{' '}
              with Zero-Fee Cancellation
            </p>
          </div>

          <div className="col-span-4 flex items-center justify-end gap-4">
            <span className="truncate font-medium">{maskEmail(user.email)}</span>
            <span className="h-3.5 w-px bg-current opacity-20" />
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                isHeroHeader
                  ? 'bg-[#FD4621]/10 text-[#FD4621]'
                  : 'bg-[#FD4621]/20 text-[#FFA33B]'
              }`}
            >
              {user.role}
            </span>
          </div>
        </div>
      </div>

      {/* Turie Main Seamless Navigation Row (tp-header-four) */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectTab('events')}
          className="flex cursor-pointer items-center gap-2.5 text-left"
        >
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
              isHeroHeader
                ? 'bg-white/15 text-white'
                : 'bg-[#FD4621] text-white shadow-md shadow-[#FD4621]/30'
            }`}
          >
            <Ticket className="h-5 w-5" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight text-white">
            EventPulse
          </span>
        </button>

        <nav className="flex flex-wrap items-center gap-4 sm:gap-7" aria-label="Main navigation">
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
          <button
            type="button"
            onClick={() => onSelectTab('bookings')}
            className={`group hidden cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold sm:inline-flex ${
              isHeroHeader
                ? 'turie-btn-white bg-white text-[#071516] hover:bg-[#071516] hover:text-white'
                : 'turie-btn-primary bg-[#FD4621] text-white hover:bg-[#E52700]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FD4621] transition-transform duration-300 group-hover:rotate-12" />
            My Passes
          </button>

          <div
            title={`${user.name} (${user.role})`}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/10 text-xs font-bold text-white sm:flex"
          >
            {initials || 'EP'}
          </div>

          <button
            type="button"
            onClick={onLogout}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all duration-200 active:scale-95 ${
              isHeroHeader
                ? 'border border-white/30 bg-white/10 text-white hover:-translate-y-0.5 hover:bg-white hover:text-[#071516]'
                : 'border border-white/20 bg-white/5 text-white hover:-translate-y-0.5 hover:border-[#FD4621] hover:bg-[#FD4621]'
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
