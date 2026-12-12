import { useState } from 'react';
import { BarChart3, PieChart, TrendingUp, Trophy } from 'lucide-react';
import type {
  AdminCategoryMetric,
  AdminDailyTrendPoint,
  AdminTopEventMetric,
} from '../types';
import { formatCurrency, getEventCoverImage } from '../utils/format';

interface AdminAnalyticsChartsProps {
  dailyTrend: AdminDailyTrendPoint[];
  categoryMetrics: AdminCategoryMetric[];
  topEvents: AdminTopEventMetric[];
  grossRevenue: number;
  sellThroughRate: number;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

const CATEGORY_COLORS: Record<string, { hex: string; label: string; dot: string }> = {
  concert: { hex: '#7C3AED', label: 'Concert', dot: 'bg-[#7C3AED]' },
  conference: { hex: '#0EA5E9', label: 'Conference', dot: 'bg-sky-500' },
  sports: { hex: '#10B981', label: 'Sports', dot: 'bg-emerald-500' },
  theatre: { hex: '#F59E0B', label: 'Theatre', dot: 'bg-amber-500' },
};

function formatShortDay(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  }).format(parsed);
}

export function AdminAnalyticsCharts({
  dailyTrend,
  categoryMetrics,
  topEvents,
  grossRevenue,
  sellThroughRate,
  selectedCategory,
  onSelectCategory,
}: AdminAnalyticsChartsProps) {
  const [hoveredDayIndex, setHoveredDayIndex] = useState<number | null>(null);

  const maxRevenue = Math.max(1000, ...dailyTrend.map((d) => d.revenue));
  const activeDay =
    hoveredDayIndex !== null
      ? dailyTrend[hoveredDayIndex]
      : dailyTrend[dailyTrend.length - 1] ?? null;

  // Donut computation: prefer revenue distribution when revenue exists, otherwise live seat allocation
  const usesRevenue = categoryMetrics.some((c) => c.revenue > 0);
  const donutTotal = categoryMetrics.reduce(
    (sum, c) => sum + (usesRevenue ? c.revenue : c.seats_available),
    0
  );
  const circumference = 2 * Math.PI * 52;
  let cumulativeOffset = 0;
  const donutSegments = categoryMetrics.map((item) => {
    const val = usesRevenue ? item.revenue : item.seats_available;
    const share = donutTotal > 0 ? val / donutTotal : 0;
    const dash = share * circumference;
    const gap = Math.max(0, circumference - dash);
    const segment = {
      ...item,
      value: val,
      sharePct: donutTotal > 0 ? Math.round(share * 100) : 0,
      dash,
      gap,
      offset: cumulativeOffset,
      meta: CATEGORY_COLORS[item.category] ?? {
        hex: '#6E6E77',
        label: item.category,
        dot: 'bg-[#6E6E77]',
      },
    };
    cumulativeOffset += dash;
    return segment;
  });

  // Smooth SVG polyline coordinates for 7-day trend
  const chartW = 560;
  const chartH = 180;
  const padX = 28;
  const padTop = 20;
  const padBottom = 18;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padTop - padBottom;

  const points = dailyTrend.map((day, idx) => {
    const x =
      dailyTrend.length <= 1
        ? chartW / 2
        : padX + (idx / (dailyTrend.length - 1)) * plotW;
    const ratio = maxRevenue > 0 ? day.revenue / maxRevenue : 0;
    const y = padTop + plotH - ratio * plotH;
    return { x, y, day, idx };
  });

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const sellingEvents = topEvents.filter((e) => e.tickets_sold > 0);

  return (
    <div className="space-y-5">
      {/* Row 1: Revenue Velocity Chart + Category Share Donut */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* 7-Day Revenue & Ticket Velocity Chart */}
        <div className="rounded-3xl border border-[#E6E6EB] bg-white p-6 xl:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                <TrendingUp className="h-4 w-4" />
                <span>7-Day Ticket Sales &amp; Revenue Velocity</span>
              </div>
              <h2 className="mt-1 text-lg font-extrabold text-[#131316]">
                Daily Box-Office Performance
              </h2>
            </div>

            {activeDay && (
              <div className="rounded-2xl border border-[#E4DAFE] bg-[#FAF8FF] px-3.5 py-2 text-right">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#6D28D9]">
                  {formatShortDay(activeDay.date)} · {activeDay.bookings_count} orders
                </p>
                <p className="text-sm font-extrabold text-[#131316]">
                  {formatCurrency(activeDay.revenue)}{' '}
                  <span className="text-xs font-semibold text-[#6E6E77]">
                    ({activeDay.tickets_sold} tickets)
                  </span>
                </p>
              </div>
            )}
          </div>

          <div className="mt-5">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="h-52 w-full overflow-visible"
              role="img"
              aria-label="7-day ticket revenue trend chart"
            >
              <defs>
                <linearGradient id="epRevenueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((step) => {
                const y = padTop + plotH - step * plotH;
                return (
                  <g key={step}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={chartW - padX}
                      y2={y}
                      stroke="#ECECF2"
                      strokeDasharray={step === 0 ? undefined : '4 4'}
                      strokeWidth="1"
                    />
                    <text
                      x={padX}
                      y={y - 5}
                      fontSize="10"
                      fontWeight="600"
                      fill="#8E8E98"
                    >
                      {step === 0 ? '₹0' : formatCurrency(Math.round(maxRevenue * step))}
                    </text>
                  </g>
                );
              })}

              {/* Vertical hover bars per day */}
              {points.map((pt) => {
                const barH = Math.max(4, (pt.day.revenue / maxRevenue) * plotH);
                const isHovered = hoveredDayIndex === pt.idx;
                return (
                  <g key={pt.day.date}>
                    <rect
                      x={pt.x - 14}
                      y={padTop + plotH - barH}
                      width={28}
                      height={barH}
                      rx={8}
                      fill={isHovered ? '#7C3AED' : '#DDD6FE'}
                      opacity={pt.day.revenue > 0 ? (isHovered ? 0.9 : 0.65) : 0.35}
                      className="transition-all duration-200"
                    />
                    <rect
                      x={pt.x - 24}
                      y={0}
                      width={48}
                      height={chartH}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredDayIndex(pt.idx)}
                      onMouseLeave={() => setHoveredDayIndex(null)}
                    />
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#epRevenueFill)" pointerEvents="none" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#7C3AED"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pointerEvents="none"
                />
              )}

              {points.map((pt) => (
                <g key={`dot-${pt.day.date}`} pointerEvents="none">
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredDayIndex === pt.idx ? 5.5 : 4}
                    fill="#FFFFFF"
                    stroke="#7C3AED"
                    strokeWidth="2.5"
                  />
                  <text
                    x={pt.x}
                    y={chartH - 2}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill={hoveredDayIndex === pt.idx ? '#6D28D9' : '#6E6E77'}
                  >
                    {formatShortDay(pt.day.date)}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Category Mix Donut Chart */}
        <div className="rounded-3xl border border-[#E6E6EB] bg-white p-6 xl:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                <PieChart className="h-4 w-4" />
                <span>{usesRevenue ? 'Revenue Split' : 'Inventory Split'}</span>
              </div>
              <h2 className="mt-1 text-lg font-extrabold text-[#131316]">
                Category Distribution
              </h2>
            </div>
            <span className="rounded-full bg-[#F4F4F8] px-3 py-1 font-mono text-[11px] font-bold text-[#131316]">
              {sellThroughRate.toFixed(1)}% sold
            </span>
          </div>

          <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative h-36 w-36 shrink-0">
              <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="52"
                  fill="none"
                  stroke="#EFEFF5"
                  strokeWidth="14"
                />
                {donutSegments.map(
                  (seg) =>
                    seg.dash > 0 && (
                      <circle
                        key={seg.category}
                        cx="64"
                        cy="64"
                        r="52"
                        fill="none"
                        stroke={seg.meta.hex}
                        strokeWidth={selectedCategory === seg.category ? '17' : '14'}
                        strokeDasharray={`${seg.dash} ${seg.gap}`}
                        strokeDashoffset={-seg.offset}
                        className="transition-all duration-300"
                      />
                    )
                )}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E6E77]">
                  {usesRevenue ? 'Revenue' : 'Seats'}
                </span>
                <span className="text-sm font-extrabold text-[#131316]">
                  {usesRevenue ? formatCurrency(grossRevenue) : donutTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="w-full space-y-2">
              {donutSegments.map((seg) => {
                const isSelected = selectedCategory === seg.category;
                return (
                  <button
                    key={seg.category}
                    type="button"
                    onClick={() => onSelectCategory(isSelected ? 'all' : seg.category)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                      isSelected
                        ? 'border-[#7C3AED] bg-[#F5F2FF] font-bold text-[#6D28D9]'
                        : 'border-[#ECECF2] bg-[#FAFAFC] text-[#131316] hover:border-[#D4D4DE]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${seg.meta.dot}`} />
                      <span>{seg.meta.label}</span>
                    </span>
                    <span className="font-mono font-bold text-[#545459]">
                      {seg.sharePct}% · {usesRevenue ? formatCurrency(seg.revenue) : `${seg.seats_available} left`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Top Events Performance Leaderboard */}
      <div className="rounded-3xl border border-[#E6E6EB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
              <Trophy className="h-4 w-4" />
              <span>Box-Office Leaderboard</span>
            </div>
            <h2 className="mt-1 text-lg font-extrabold text-[#131316]">
              Top Performing Events &amp; Sell-Through Rate
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F2FF] px-3 py-1 text-xs font-bold text-[#6D28D9]">
            <BarChart3 className="h-3.5 w-3.5" />
            Live SQLite Aggregation
          </span>
        </div>

        {sellingEvents.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#E2E2EA] bg-[#FAFAFC] px-5 py-6 text-center text-xs font-medium text-[#6E6E77]">
            Ticket sales leaderboard updates live as customers complete reservations.
          </div>
        ) : (
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {sellingEvents.slice(0, 4).map((evt, index) => (
              <div
                key={evt.event_id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#ECECF2] bg-[#FAFAFC] p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#131316] font-mono text-xs font-bold text-white">
                    #{index + 1}
                  </span>
                  <img
                    src={getEventCoverImage(evt.category)}
                    alt=""
                    aria-hidden="true"
                    className="h-10 w-10 shrink-0 rounded-xl border border-[#E6E6EB] object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#131316]">{evt.name}</p>
                    <p className="truncate text-xs text-[#6E6E77]">
                      {evt.tickets_sold} sold · {evt.seats_available} left
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-sm font-extrabold text-[#131316]">
                    {formatCurrency(evt.revenue)}
                  </p>
                  <div className="mt-1 flex items-center justify-end gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#E6E6EB]">
                      <div
                        className="h-full rounded-full bg-[#7C3AED]"
                        style={{ width: `${Math.min(100, Math.max(4, evt.sell_through_pct))}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] font-bold text-[#6D28D9]">
                      {evt.sell_through_pct.toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
