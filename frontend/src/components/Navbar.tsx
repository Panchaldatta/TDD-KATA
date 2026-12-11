import { FormEvent, useState } from 'react';
import { Calendar, ChevronDown, LogOut, MapPin, Search, ShieldCheck, Ticket, User as UserIcon } from 'lucide-react';
import type { User } from '../types';
import { maskEmail } from '../utils/format';
import { BrandLogo } from './BrandLogo';

export type ActiveTab = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
  onQuickSearch?: (query: string) => void;
}

export function Navbar({ user, activeTab, onSelectTab, onLogout, onQuickSearch }: NavbarProps) {
  const [navSearch, setNavSearch] = useState('');

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  function handleNavSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (onQuickSearch) {
      onQuickSearch(navSearch);
    } else {
      onSelectTab('events');
    }
  }

  const subNavClass = (tab: ActiveTab) => {
    const active = activeTab === tab;
    return `inline-flex cursor-pointer items-center gap-1.5 border-b-2 pb-2.5 pt-2 text-[14px] font-semibold transition-colors ${
      active
        ? 'border-[#6445F5] text-[#6445F5]'
        : 'border-transparent text-[#545459] hover:text-[#131316]'
    }`;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#EFEFF4] bg-white text-[#131316]">
      {/* Top District Row: Logo + Location Picker | Dual-Pill Search + Profile/Logout */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className="flex cursor-pointer items-center text-left"
          >
            <BrandLogo variant="on-light" />
          </button>

          <span className="hidden h-6 w-px bg-[#E6E6EB] sm:inline-block" />

          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className="hidden cursor-pointer items-center gap-1.5 text-left sm:inline-flex"
          >
            <MapPin className="h-4 w-4 shrink-0 text-[#6445F5]" />
            <span className="leading-tight">
              <span className="block text-[13px] font-bold text-[#131316]">All Cities</span>
              <span className="block text-[11px] text-[#6E6E77]">India Live</span>
            </span>
            <ChevronDown className="ml-0.5 h-3.5 w-3.5 text-[#6E6E77]" />
          </button>
        </div>

        {/* Right Side: District Events Dual-Segment Search Pill + User Chip + Logout */}
        <div className="flex flex-1 items-center justify-end gap-3">
          <form
            onSubmit={handleNavSearchSubmit}
            className="hidden max-w-md flex-1 items-center overflow-hidden rounded-full border border-[#E2E2EA] bg-white focus-within:border-[#6445F5] md:flex"
          >
            <span className="inline-flex shrink-0 items-center gap-1 border-r border-[#E2E2EA] bg-[#F3F0FF] px-3.5 py-2 text-xs font-bold text-[#6445F5]">
              Events
              <ChevronDown className="h-3 w-3" />
            </span>
            <Search className="ml-3 h-3.5 w-3.5 shrink-0 text-[#6445F5]" />
            <input
              type="text"
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              placeholder="Search for events, venues or categories..."
              aria-label="Global event search"
              className="w-full bg-transparent px-2.5 py-2 text-xs text-[#131316] placeholder-[#6E6E77] focus:outline-none"
            />
          </form>

          <div
            title={`${user.name} (${user.role})`}
            className="hidden items-center gap-2 rounded-full border border-[#E2E2EA] bg-[#F8F8FA] px-3 py-1.5 text-xs lg:flex"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#131316] text-[10px] font-bold text-white">
              {initials || <UserIcon className="h-3 w-3" />}
            </span>
            <span className="font-medium text-[#131316]">{maskEmail(user.email)}</span>
            <span className="rounded-full bg-[#F3F0FF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#6445F5]">
              {user.role}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E2E2EA] bg-white px-4 py-2 text-xs font-semibold text-[#131316] transition hover:border-[#131316] hover:bg-[#131316] hover:text-white active:scale-95"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>

      {/* Bottom District Sub-Navigation Row with Purple Active Underline */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <nav className="flex items-center gap-7 overflow-x-auto" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className={subNavClass('events')}
          >
            <Calendar className="h-4 w-4" />
            Upcoming Events
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('bookings')}
            className={subNavClass('bookings')}
          >
            <Ticket className="h-4 w-4" />
            My Bookings
          </button>
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onSelectTab('admin')}
              className={subNavClass('admin')}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Studio
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
