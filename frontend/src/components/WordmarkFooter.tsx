import * as React from 'react';
import { Plus } from 'lucide-react';

function cn(...inputs: Array<string | false | null | undefined>) {
  return inputs.filter(Boolean).join(' ');
}

const tap =
  'max-md:inline-flex max-md:min-h-[44px] max-md:items-center';

export type FooterLink = {
  label: string;
  href: string;
  onClick?: () => void;
};

export type FooterColumn = {
  title: string;
  links: FooterLink[];
};

export interface WordmarkFooterProps extends React.HTMLAttributes<HTMLElement> {
  /** Product name: wordmark top-left and monumental faded wordmark at the bottom. */
  name: string;
  /** Name displayed in the copyright line. */
  legalName?: string;
  year: number;
  description?: string;
  email?: string;
  /** Short live status line next to an emerald indicator dot. */
  status?: string;
  /** Screen-reader label for the footer navigation landmark. */
  navLabel?: string;
  columns: FooterColumn[];
  /** Optional small link at the right of the legal row. */
  credit?: { label: string; href: string; onClick?: () => void };
}

/**
 * Editorial WordmarkFooter with crisp daylight palette, responsive mobile <details>
 * folding columns, system status dot, and monumental gradient-faded product wordmark.
 */
export function WordmarkFooter({
  name,
  legalName,
  year,
  description,
  email,
  status,
  navLabel = 'Footer',
  columns,
  credit,
  className,
  ...props
}: WordmarkFooterProps) {
  function handleAnchorClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    onClick?: () => void
  ) {
    if (!onClick) return;
    e.preventDefault();
    onClick();
  }

  return (
    <footer
      className={cn(
        'relative overflow-hidden border-t border-[#E6E6EB] bg-[#F6F5F1] text-[#16171B]',
        className
      )}
      {...props}
    >
      <div className="mx-auto grid w-full max-w-[1200px] gap-12 px-6 pb-10 pt-16 max-md:gap-6 max-md:pb-6 max-md:pt-12 md:grid-cols-12 md:px-10">
        {/* Left Brand Story & System Status */}
        <div className="md:col-span-5">
          <span className="block text-[26px] font-bold leading-none tracking-[-0.03em] text-[#16171B]">
            {name}
            <span className="text-[#6445F5]">.</span>
          </span>
          {description && (
            <p className="mt-4 max-w-[320px] text-[14px] leading-[22px] text-[#63666F]">
              {description}
            </p>
          )}
          {status && (
            <p className="mt-6 inline-flex items-center gap-2 text-[13px] font-medium text-[#63666F]">
              <span
                className="inline-block h-2 w-2 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              {status}
            </p>
          )}
        </div>

        {/* Desktop Columns */}
        <nav
          aria-label={navLabel}
          className="grid grid-cols-2 gap-8 max-md:hidden md:col-span-6 md:col-start-7 lg:grid-cols-3"
        >
          {columns.map((col) => (
            <div key={col.title}>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#63666F]/80">
                {col.title}
              </p>
              <ul className="mt-4 grid gap-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      onClick={(e) => handleAnchorClick(e, l.onClick)}
                      className={cn(
                        'text-[14px] font-medium text-[#63666F] transition-colors hover:text-[#16171B]',
                        tap
                      )}
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Mobile Collapsible Accordion Columns */}
        <nav aria-label={`${navLabel} mobile`} className="-mx-4 grid gap-1 md:hidden">
          {columns.map((col) => (
            <details
              key={col.title}
              className="group rounded-2xl open:bg-[#16171B]/[0.03]"
            >
              <summary className="flex h-14 cursor-pointer list-none items-center justify-between px-4 [&::-webkit-details-marker]:hidden">
                <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-[#63666F]">
                  {col.title}
                </span>
                <Plus
                  className="h-4 w-4 text-[#63666F]/80 transition-transform duration-300 group-open:rotate-45 motion-reduce:transition-none"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </summary>
              <ul className="px-4 pb-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      onClick={(e) => handleAnchorClick(e, l.onClick)}
                      className="block py-3 text-[15px] text-[#63666F] hover:text-[#16171B]"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </nav>
      </div>

      {/* Accepted Payment Methods Strip */}
      <div className="mx-auto w-full max-w-[1200px] px-6 pb-6 md:px-10">
        <div className="flex flex-col justify-between gap-4 border-t border-[#E5E4DF] pt-6 sm:flex-row sm:items-center">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#63666F]/80">
            Accepted Payments
          </span>

          <div
            className="flex flex-wrap items-center gap-2.5"
            aria-label="Accepted payment methods"
          >
            {/* VISA with Signature Gold V Wing */}
            <span
              aria-label="Visa"
              className="inline-flex h-9 items-center justify-center rounded-xl border border-[#E4E4EA] bg-white px-3.5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-sm"
            >
              <svg viewBox="0 0 64 22" className="h-4 w-auto" aria-hidden="true">
                <polygon points="3,4 12,4 9,9 2,5.5" fill="#F7B600" />
                <text
                  x="8"
                  y="17"
                  fill="#1434CB"
                  fontFamily="Arial, Helvetica, sans-serif"
                  fontWeight="900"
                  fontStyle="italic"
                  fontSize="16"
                  letterSpacing="-0.5"
                >
                  VISA
                </text>
              </svg>
            </span>

            {/* MasterCard Overlapping Circles + Interlock Bars */}
            <span
              aria-label="MasterCard"
              className="inline-flex h-9 items-center justify-center rounded-xl border border-[#E4E4EA] bg-white px-3.5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-sm"
            >
              <svg viewBox="0 0 78 26" className="h-6 w-auto" aria-hidden="true">
                <circle cx="29" cy="13" r="10.5" fill="#EB001B" />
                <circle cx="49" cy="13" r="10.5" fill="#F79E1B" fillOpacity="0.92" />
                <path
                  d="M39 5.2a10.4 10.4 0 0 1 2.2 2.2h-4.4A10.4 10.4 0 0 1 39 5.2Zm3.3 4.2a10.6 10.6 0 0 1 .7 2.2h-8a10.6 10.6 0 0 1 .7-2.2h6.6Zm.7 4.4a10.6 10.6 0 0 1-.7 2.2h-6.6a10.6 10.6 0 0 1-.7-2.2h8Zm-1.8 4.4a10.4 10.4 0 0 1-2.2 2.2 10.4 10.4 0 0 1-2.2-2.2h4.4Z"
                  fill="#EB001B"
                />
                <text
                  x="39"
                  y="16.2"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  stroke="#16171B"
                  strokeWidth="0.45"
                  fontFamily="Arial, Helvetica, sans-serif"
                  fontWeight="800"
                  fontStyle="italic"
                  fontSize="10.5"
                  letterSpacing="-0.2"
                >
                  MasterCard
                </text>
              </svg>
            </span>

            {/* American Express Outlined Stacked Badge */}
            <span
              aria-label="American Express"
              className="inline-flex h-9 items-center justify-center rounded-xl border border-[#E4E4EA] bg-white px-3.5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-sm"
            >
              <svg viewBox="0 0 74 24" className="h-6 w-auto" aria-hidden="true">
                <text
                  x="37"
                  y="10.5"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  stroke="#016FD0"
                  strokeWidth="1.35"
                  paintOrder="stroke"
                  fontFamily="Arial, Helvetica, sans-serif"
                  fontWeight="900"
                  fontSize="9.5"
                  letterSpacing="0.25"
                >
                  AMERICAN
                </text>
                <text
                  x="37"
                  y="20.5"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  stroke="#016FD0"
                  strokeWidth="1.35"
                  paintOrder="stroke"
                  fontFamily="Arial, Helvetica, sans-serif"
                  fontWeight="900"
                  fontSize="9.5"
                  letterSpacing="0.45"
                >
                  EXPRESS
                </text>
              </svg>
            </span>

            {/* PayPal Double P + Wordmark */}
            <span
              aria-label="PayPal"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E4E4EA] bg-white px-3.5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-sm"
            >
              <svg viewBox="0 0 20 22" className="h-4 w-auto" aria-hidden="true">
                <path
                  d="M6.2 2h5.8c3 0 4.8 1.5 4.3 4.3-.5 3.1-2.7 4.7-5.8 4.7H8.8l-.9 5.5H4.3L6.2 2Z"
                  fill="#003087"
                />
                <path
                  d="M8.8 6.5h5.1c2.7 0 4.2 1.3 3.8 3.9-.5 2.7-2.4 4.1-5.1 4.1H11l-.8 5H7l1.8-13Z"
                  fill="#0079C1"
                  fillOpacity="0.92"
                />
              </svg>
              <span className="text-[13px] font-extrabold italic tracking-tight">
                <span className="text-[#003087]">Pay</span>
                <span className="text-[#0079C1]">Pal</span>
              </span>
            </span>

            {/* Apple Pay Mark */}
            <span
              aria-label="Apple Pay"
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#E4E4EA] bg-white px-3.5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-sm"
            >
              <svg viewBox="0 0 20 22" className="h-4 w-auto text-[#16171B]" fill="currentColor" aria-hidden="true">
                <path d="M13.5 3.7c.7-.9 1.2-2.1 1-3.3-1 .1-2.3.7-3 1.6-.6.7-1.2 2-1 3.1 1.2.1 2.3-.6 3-1.4ZM17 15.6c-.4.9-.8 1.7-1.4 2.5-.8 1.1-1.7 2.2-3 2.2-1.2 0-1.6-.7-3-.7s-1.9.7-3 .7c-1.3 0-2.3-1.2-3-2.3C1.8 15.3 1.4 12 2.7 9.9c.9-1.5 2.4-2.4 4.1-2.4 1.3 0 2.5.8 3.2.8.8 0 2.1-.9 3.6-.8.6 0 2.4.2 3.5 1.8-.1.1-2.1 1.2-2.1 3.7 0 2.9 2.5 3.9 2.6 3.9 0 .1-.4 1.2-.6 1.7Z" />
              </svg>
              <span className="text-[14px] font-medium tracking-tight text-[#16171B]">Pay</span>
            </span>
          </div>
        </div>
      </div>

      {/* Legal & Contact Row */}
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-2 px-6 pb-4 text-[13px] text-[#63666F]/90 sm:flex-row sm:items-center sm:gap-6 md:px-10">
        <p className="font-mono tabular-nums">
          © {year} {legalName ?? name}
        </p>
        {email && (
          <a
            href={`mailto:${email}`}
            className={cn('transition-colors hover:text-[#16171B]', tap)}
          >
            {email}
          </a>
        )}
        {credit && (
          <a
            href={credit.href}
            onClick={(e) => handleAnchorClick(e, credit.onClick)}
            className={cn('transition-colors hover:text-[#16171B] sm:ml-auto', tap)}
          >
            {credit.label}
          </a>
        )}
      </div>

      {/* Monumental Gradient-Faded Product Wordmark */}
      <p
        aria-hidden="true"
        className="pointer-events-none -mb-[0.18em] select-none text-center text-[clamp(74px,18vw,270px)] font-bold leading-[0.88] tracking-[-0.045em] text-transparent max-md:text-[19vw]"
        style={{
          backgroundImage:
            'linear-gradient(to bottom, rgba(22, 23, 27, 0.24) 0%, rgba(100, 69, 245, 0.08) 55%, transparent 90%)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
        }}
      >
        {name}
      </p>
    </footer>
  );
}

export default WordmarkFooter;
