import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  pageSizeOptions?: number[];
  itemLabel?: string;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

type PageToken = number | 'ellipsis-left' | 'ellipsis-right';

/**
 * Builds windowed page numbers with ellipses so large result sets stay compact.
 */
function buildPageTokens(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const tokens: PageToken[] = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) tokens.push('ellipsis-left');
  for (let p = left; p <= right; p++) tokens.push(p);
  if (right < totalPages - 1) tokens.push('ellipsis-right');
  tokens.push(totalPages);
  return tokens;
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  pageSizeOptions = [4, 8, 12],
  itemLabel = 'items',
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);
  const tokens = buildPageTokens(safePage, totalPages);

  return (
    <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#ECECF2] bg-[#FAFAFC] px-4 py-3 sm:flex-row sm:px-5">
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#545459]">
        <span className="tabular-nums">
          Showing{' '}
          <strong className="font-bold text-[#131316]">
            {startItem}–{endItem}
          </strong>{' '}
          of <strong className="font-bold text-[#131316]">{totalItems}</strong> {itemLabel}
        </span>

        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E6E77]">
            <span>Per page</span>
            <select
              aria-label={`Items per page for ${itemLabel}`}
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="cursor-pointer rounded-xl border border-[#E2E2EA] bg-white px-2.5 py-1 text-xs font-bold text-[#131316] focus:border-[#6445F5] focus:outline-none"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <nav aria-label={`Pagination for ${itemLabel}`} className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-[#E2E2EA] bg-white px-3 text-xs font-bold text-[#131316] transition hover:border-[#131316] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {tokens.map((token) =>
          typeof token !== 'number' ? (
            <span
              key={token}
              aria-hidden="true"
              className="px-1.5 font-mono text-xs font-bold text-[#6E6E77]"
            >
              …
            </span>
          ) : (
            <button
              key={token}
              type="button"
              onClick={() => onPageChange(token)}
              aria-label={`Page ${token}`}
              aria-current={token === safePage ? 'page' : undefined}
              className={`inline-flex h-9 min-w-[36px] cursor-pointer items-center justify-center rounded-xl px-2.5 text-xs font-bold tabular-nums transition ${
                token === safePage
                  ? 'bg-[#131316] text-white shadow-sm'
                  : 'border border-[#E2E2EA] bg-white text-[#545459] hover:border-[#6445F5] hover:text-[#6445F5]'
              }`}
            >
              {token}
            </button>
          )
        )}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-[#E2E2EA] bg-white px-3 text-xs font-bold text-[#131316] transition hover:border-[#131316] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </nav>
    </div>
  );
}
