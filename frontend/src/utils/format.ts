/** Mask email addresses before rendering in UI labels (PII protection). */
export function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  if (!localPart || !domain) return '***';
  const visible = localPart.slice(0, Math.min(2, localPart.length));
  return `${visible}***@${domain}`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function isPastDate(isoString: string): boolean {
  return new Date(isoString).getTime() <= Date.now();
}

export function toLocalDateTimeInputValue(isoString: string): string {
  const date = new Date(isoString);
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

const CATEGORY_COVERS: Record<string, string> = {
  concert: '/images/concert.jpg',
  conference: '/images/conference.jpg',
  sports: '/images/sports.jpg',
  theatre: '/images/theatre.jpg',
};

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function getEventCoverImage(category: string, imageUrl?: string | null): string {
  const custom = imageUrl?.trim();
  if (custom) {
    const lower = custom.toLowerCase();
    const isSafeRemote = lower.startsWith('https://') || lower.startsWith('http://');
    const isSafeRelative = lower.startsWith('/') && !lower.startsWith('//');
    if (isSafeRemote || isSafeRelative || SAFE_DATA_IMAGE_RE.test(custom)) {
      return custom;
    }
  }
  return CATEGORY_COVERS[category.toLowerCase()] ?? '/images/concert.jpg';
}
