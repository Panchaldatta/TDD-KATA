import type { ActiveTab } from '../components/Navbar';

export function normalizePath(pathname: string): string {
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned || '/';
}

export function isAdminPath(pathname: string): boolean {
  const path = normalizePath(pathname).toLowerCase();
  return path === '/admin' || path.startsWith('/admin/');
}

export function isRegisterPath(pathname: string): boolean {
  return normalizePath(pathname).toLowerCase() === '/register';
}

export function parseTabFromPath(pathname: string): ActiveTab {
  const path = normalizePath(pathname).toLowerCase();
  if (path === '/admin' || path.startsWith('/admin/')) return 'admin';
  if (path === '/bookings' || path.startsWith('/bookings/')) return 'bookings';
  return 'events';
}

export function pathForTab(tab: ActiveTab): string {
  if (tab === 'admin') return '/admin';
  if (tab === 'bookings') return '/bookings';
  return '/';
}
