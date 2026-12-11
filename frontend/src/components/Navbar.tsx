import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  Drama,
  LogOut,
  MapPin,
  Music,
  Search,
  ShieldCheck,
  Ticket,
  Trophy,
  User as UserIcon,
  Wallet,
  X,
} from 'lucide-react';
import type { User } from '../types';
import { formatCurrency, maskEmail } from '../utils/format';
import { BrandLogo } from './BrandLogo';

export type ActiveTab = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  activeCategory?: string;
  selectedCity?: string;
  activePassCount?: number;
  activeSpend?: number;
  refundedTotal?: number;
  onSelectTab: (tab: ActiveTab) => void;
  onSelectCategory?: (category: string) => void;
  onSelectCity?: (city: string) => void;
  onLogout: () => void;
  onQuickSearch?: (query: string) => void;
}

const CITY_OPTIONS = ['All Cities', 'Mumbai', 'Bengaluru', 'New Delhi', 'Hyderabad'];

const TOP_CATEGORIES = [
  { id: '', label: 'All Events', icon: Calendar },
  { id: 'concert', label: 'Music', icon: Music },
  { id: 'sports', label: 'Sports', icon: Trophy },
  { id: 'theatre', label: 'Theatre', icon: Drama },
];

function formatShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Account';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

export function Navbar({
  user,
  activeTab,
  activeCategory = '',
  selectedCity = 'All Cities',
  activePassCount = 0,
  activeSpend = 0,
  refundedTotal = 0,
  onSelectTab,
  onSelectCategory,
  onSelectCity,
  onLogout,
  onQuickSearch,
}: NavbarProps) {
  const [navSearch, setNavSearch] = useState('');
  const [cityOpen, setCityOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setCityOpen(false);
        setWalletOpen(false);
        setProfileOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setCityOpen(false);
        setWalletOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  function handleNavSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (onQuickSearch) {
      onQuickSearch(navSearch);
    } else {
      onSelectTab('events');
    }
  }

  function handleClearSearch() {
    setNavSearch('');
    onQuickSearch?.('');
    searchInputRef.current?.focus();
  }

  function handleCategoryClick(categoryId: string) {
    if (onSelectCategory) {
      onSelectCategory(categoryId);
    } else {
      onSelectTab('events');
    }
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-[#ECECF4] bg-white/95 text-[#131316] backdrop-blur-md"
    >
      {/* Primary Single-Row Bar: Brand + City | Two-Segment Search | Bookings + Wallet + Profile */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Left: Wordmark + Clean City Selector */}
        <div className="flex shrink-0 items-center gap-3.5">
          <button
            type="button"
            onClick={() => {
              onSelectTab('events');
              onSelectCategory?.('');
            }}
            className="flex cursor-pointer items-center text-left"
          >
            <BrandLogo variant="on-light" />
          </button>

          <span className="hidden h-5 w-px bg-[#E6E6EB] sm:inline-block" aria-hidden="true" />

          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setCityOpen((prev) => !prev);
                setWalletOpen(false);
                setProfileOpen(false);
              }}
              aria-expanded={cityOpen}
              aria-label="Select city"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-[#F5F5F9]"
            >
              <MapPin className="h-4 w-4 shrink-0 text-[#7C3AED]" />
              <span className="text-[13px] font-bold text-[#131316]">{selectedCity}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#6E6E77] transition-transform ${
                  cityOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {cityOpen && (
              <div
                role="menu"
                className="turie-modal-pop absolute left-0 mt-2 w-48 overflow-hidden rounded-2xl border border-[#E6E6EB] bg-white p-1.5 shadow-xl"
              >
                {CITY_OPTIONS.map((city) => {
                  const active = selectedCity === city;
                  return (
                    <button
                      key={city}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectCity?.(city);
                        setCityOpen(false);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                        active
                          ? 'bg-[#131316] text-white'
                          : 'text-[#131316] hover:bg-[#F5F5F9]'
                      }`}
                    >
                      <span>{city}</span>
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-[#A78BFA]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Center: Classic Two-Segment District Searchbar */}
        <form
          onSubmit={handleNavSearchSubmit}
          className="hidden max-w-md flex-1 items-center overflow-hidden rounded-full border border-[#E2E2EA] bg-[#FAFAFC] transition focus-within:border-[#131316] focus-within:bg-white md:flex"
        >
          <button
            type="button"
            onClick={() => {
              onSelectTab('events');
              onSelectCategory?.('');
            }}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 border-r border-[#E2E2EA] bg-[#F3F0FF] px-3.5 py-2 text-xs font-bold text-[#6D28D9] transition hover:bg-[#EAE3FF]"
          >
            <span>Events</span>
            <ChevronDown className="h-3 w-3" />
          </button>
          <Search className="ml-3 h-3.5 w-3.5 shrink-0 text-[#7C3AED]" />
          <input
            ref={searchInputRef}
            type="text"
            value={navSearch}
            onChange={(e) => setNavSearch(e.target.value)}
            placeholder="Search for events, venues or categories..."
            aria-label="Global event search"
            className="w-full bg-transparent px-2.5 py-2 text-xs font-medium text-[#131316] placeholder-[#767682] focus:outline-none"
          />
          {navSearch ? (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Clear search"
              className="mr-3 cursor-pointer rounded-full p-0.5 text-[#6E6E77] hover:text-[#131316]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="mr-3 hidden shrink-0 items-center gap-1 lg:inline-flex" aria-hidden="true">
              <kbd className="rounded border border-[#E2E2EA] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#6E6E77]">
                Ctrl K
              </kbd>
            </span>
          )}
        </form>

        {/* Right: Clean Utility Actions (My Bookings, Admin, Wallet, User Menu) */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => onSelectTab('bookings')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
              activeTab === 'bookings'
                ? 'bg-[#131316] text-white'
                : 'text-[#131316] hover:bg-[#F4F4F8]'
            }`}
          >
            <Ticket className={`h-3.5 w-3.5 ${activeTab === 'bookings' ? 'text-[#A78BFA]' : 'text-[#7C3AED]'}`} />
            <span className="hidden sm:inline">My Bookings</span>
            {activePassCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                  activeTab === 'bookings'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#F3EFFE] text-[#6D28D9]'
                }`}
              >
                {activePassCount}
              </span>
            )}
          </button>

          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onSelectTab('admin')}
              className={`hidden cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition sm:inline-flex ${
                activeTab === 'admin'
                  ? 'bg-[#131316] text-white'
                  : 'text-[#131316] hover:bg-[#F4F4F8]'
              }`}
            >
              <ShieldCheck className={`h-3.5 w-3.5 ${activeTab === 'admin' ? 'text-[#A78BFA]' : 'text-[#7C3AED]'}`} />
              <span>Admin Studio</span>
            </button>
          )}

          {/* Wallet Pill + Summary Popover */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => {
                setWalletOpen((prev) => !prev);
                setCityOpen(false);
                setProfileOpen(false);
              }}
              aria-expanded={walletOpen}
              aria-label="EventPulse Wallet"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E0FC] bg-[#F6F3FF] px-3.5 py-1.5 text-xs font-bold text-[#131316] transition hover:border-[#7C3AED]/50 hover:bg-[#EEE8FE]"
            >
              <Wallet className="h-3.5 w-3.5 text-[#7C3AED]" />
              <span>Wallet</span>
              <span className="font-extrabold tabular-nums text-[#6D28D9]">
                {formatCurrency(activeSpend)}
              </span>
            </button>

            {walletOpen && (
              <div className="turie-modal-pop absolute right-0 mt-2 w-72 rounded-2xl border border-[#E6E6EB] bg-white p-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                    Pass Wallet Summary
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {activePassCount} Active
                  </span>
                </div>

                <div className="mt-3 space-y-2 rounded-xl border border-[#ECECF2] bg-[#FAFAFC] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#6E6E77]">Confirmed Passes</span>
                    <span className="font-extrabold tabular-nums text-[#131316]">
                      {formatCurrency(activeSpend)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#ECECF2] pt-2">
                    <span className="text-[#6E6E77]">Returned / Cancelled</span>
                    <span className="font-bold tabular-nums text-[#545459]">
                      {formatCurrency(refundedTotal)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setWalletOpen(false);
                    onSelectTab('bookings');
                  }}
                  className="mt-3 w-full cursor-pointer rounded-xl bg-[#131316] py-2 text-xs font-bold text-white transition hover:bg-[#7C3AED]"
                >
                  Open My Bookings &amp; Passes
                </button>
              </div>
            )}
          </div>

          {/* Account Menu Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setCityOpen(false);
                setWalletOpen(false);
              }}
              aria-expanded={profileOpen}
              aria-label="Account menu"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E2E2EA] bg-white py-1 pl-1 pr-2.5 text-xs font-bold text-[#131316] transition hover:border-[#131316]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#131316] text-[10px] font-extrabold text-white">
                {initials || <UserIcon className="h-3.5 w-3.5" />}
              </span>
              <span className="hidden lg:inline">{formatShortName(user.name)}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#6E6E77] transition-transform ${
                  profileOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {profileOpen && (
              <div
                role="menu"
                className="turie-modal-pop absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[#E6E6EB] bg-white p-2 shadow-xl"
              >
                <div className="border-b border-[#ECECF2] px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-extrabold text-[#131316]">{user.name}</p>
                    <span className="rounded-full bg-[#F3EFFE] px-2 py-0.5 text-[10px] font-bold uppercase text-[#6D28D9]">
                      {user.role}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[#6E6E77]">
                    {maskEmail(user.email)}
                  </p>
                </div>

                <div className="mt-1.5 space-y-0.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      onSelectTab('bookings');
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[#131316] hover:bg-[#FAFAFC]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Ticket className="h-3.5 w-3.5 text-[#7C3AED]" />
                      My Bookings
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#6E6E77]">
                      {activePassCount}
                    </span>
                  </button>
                  {user.role === 'admin' && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        onSelectTab('admin');
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#131316] hover:bg-[#FAFAFC]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[#7C3AED]" />
                      Admin Studio
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Clean Pure-White Centered Category Strip with Minimal Bottom Accent */}
      <div className="border-t border-[#F1F1F6] bg-white">
        <div className="no-scrollbar mx-auto flex max-w-7xl justify-start overflow-x-auto px-4 sm:px-6 md:justify-center">
          <nav
            className="no-scrollbar inline-flex items-center gap-6 sm:gap-9"
            aria-label="Main navigation"
          >
            {TOP_CATEGORIES.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === 'events' && activeCategory === id;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleCategoryClick(id)}
                  className={`relative inline-flex shrink-0 cursor-pointer items-center gap-2 py-2.5 text-[13px] font-bold transition-colors ${
                    isActive
                      ? 'text-[#6D28D9]'
                      : 'text-[#545459] hover:text-[#131316]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 transition-colors ${
                      isActive ? 'text-[#7C3AED]' : 'text-[#8E8E99]'
                    }`}
                  />
                  <span>{label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-[#7C3AED]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
