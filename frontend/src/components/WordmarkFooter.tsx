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
