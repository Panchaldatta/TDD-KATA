import { useState } from 'react';
import {
  Activity,
  BarChart3,
  PieChart,
  ShieldCheck,
  TrendingUp,
  Trophy,
} from 'lucide-react';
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
  refundedAmount: number;
  confirmedBookings: number;
  cancelledBookings: number;
  ticketsSold: number;
  sellThroughRate: number;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

type ChartMetric = 'revenue' | 'tickets' | 'orders';
type ChartStyle = 'columns' | 'spline';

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

function formatCompactInr(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}k`;
  return `₹${Math.round(amount)}`;
}

/** Build a smooth monotonic-like cubic Bezier SVG path through points cleanly inside plot bounds. */
function buildSmoothSpline(
  pts: Array<{ x: number; y: number }>,
  minY: number,
  maxY: number
): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  const clampY = (y: number) => Math.max(minY, Math.min(maxY, y));
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clampY(p1.y + (p2.y - p0.y) / 6);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clampY(p2.y - (p3.y - p1.y) / 6);
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function AdminAnalyticsCharts({
  dailyTrend,
  categoryMetrics,
  topEvents,
  grossRevenue,
  refundedAmount,
  confirmedBookings,
  cancelledBookings,
  ticketsSold,
  sellThroughRate,
  selectedCategory,
  onSelectCategory,
}: AdminAnalyticsChartsProps) {
  const [hoveredDayIndex, setHoveredDayIndex] = useState<number | null>(null);
  const [chartMetric, setChartMetric] = useState<ChartMetric>('revenue');
  const [chartStyle, setChartStyle] = useState<ChartStyle>('columns');

  const getMetricValue = (d: AdminDailyTrendPoint) => {
    if (chartMetric === 'tickets') return d.tickets_sold;
    if (chartMetric === 'orders') return d.bookings_count;
    return d.revenue;
  };

  const rawMax = Math.max(0, ...dailyTrend.map(getMetricValue));
  const yMax =
    rawMax > 0
      ? rawMax * 1.15
      : chartMetric === 'revenue'
        ? 1000
        : 10;

  const activeIndex =
    hoveredDayIndex !== null
      ? hoveredDayIndex
      : dailyTrend.reduce(
          (bestIdx, cur, idx, arr) =>
            getMetricValue(cur) >= getMetricValue(arr[bestIdx] ?? cur) ? idx : bestIdx,
          Math.max(0, dailyTrend.length - 1)
        );
  const activeDay = dailyTrend[activeIndex] ?? null;

  // Donut computation
  const usesRevenue = categoryMetrics.some((c) => c.revenue > 0);
  const donutTotal = categoryMetrics.reduce(
    (sum, c) => sum + (usesRevenue ? c.revenue : c.seats_available),
    0
  );
  const circumference = 2 * Math.PI * 50;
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

  // Order health telemetry
  const totalOrders = confirmedBookings + cancelledBookings;
  const netCompletionPct = totalOrders > 0 ? Math.round((confirmedBookings / totalOrders) * 100) : 100;
  const avgOrderValue = confirmedBookings > 0 ? grossRevenue / confirmedBookings : 0;
  const sellingEvents = topEvents.filter((e) => e.tickets_sold > 0);

  // Precision SVG plot layout (dedicated 68px left Y-axis gutter so labels NEVER overlap bars or dots)
  const chartW = 640;
  const chartH = 228;
  const padLeft = 68;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 34;
  const plotW = chartW - padLeft - padRight;
  const plotH = chartH - padTop - padBottom;
  const baseBottom = padTop + plotH;

  const colStep = dailyTrend.length > 0 ? plotW / dailyTrend.length : plotW;
  const points = dailyTrend.map((day, idx) => {
    const cx =
      chartStyle === 'columns'
        ? padLeft + colStep * idx + colStep / 2
        : dailyTrend.length <= 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (dailyTrend.length - 1)) * plotW;
    const val = getMetricValue(day);
    const ratio = yMax > 0 ? val / yMax : 0;
    const y = baseBottom - ratio * plotH;
    const barH = val > 0 ? Math.max(10, ratio * plotH) : 4;
    return { x: cx, y, barH, val, day, idx };
  });

  const splinePath = buildSmoothSpline(
    points.map(({ x, y }) => ({ x, y })),
    padTop,
    baseBottom
  );
  const splineAreaPath =
    points.length > 0
      ? `${splinePath} L ${points[points.length - 1].x.toFixed(1)} ${baseBottom.toFixed(1)} L ${points[0].x.toFixed(1)} ${baseBottom.toFixed(1)} Z`
      : '';

  const formatYAxisTick = (val: number) => {
    if (chartMetric === 'revenue') return val === 0 ? '₹0' : formatCompactInr(val);
    return `${Math.round(val)}`;
  };

  return (
    <div className="space-y-5">
      {/* Row 1: 7-Day Telemetry Chart + Category Share Ring */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Main Interactive Telemetry Chart */}
        <div className="rounded-3xl border border-[#E6E6EB] bg-white p-6 shadow-sm xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                <TrendingUp className="h-4 w-4" />
                <span>7-Day Box-Office Velocity</span>
              </div>
              <h2 className="mt-1 text-lg font-extrabold text-[#131316]">
                Daily Revenue &amp; Ticket Telemetry
              </h2>
            </div>

            {/* Interactive Controls: Metric + Chart Style */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-[#E6E6EB] bg-[#F6F6FA] p-1">
                {([
                  { id: 'revenue', label: 'Revenue' },
                  { id: 'tickets', label: 'Tickets' },
                  { id: 'orders', label: 'Orders' },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setChartMetric(m.id)}
                    className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition ${
                      chartMetric === m.id
                        ? 'bg-white text-[#131316] shadow-sm'
                        : 'text-[#6E6E77] hover:text-[#131316]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-xl border border-[#E6E6EB] bg-[#F6F6FA] p-1">
                {([
                  { id: 'columns', label: 'Bars' },
                  { id: 'spline', label: 'Curve' },
                ] as const).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setChartStyle(s.id)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      chartStyle === s.id
                        ? 'bg-[#7C3AED] text-white'
                        : 'text-[#6E6E77] hover:text-[#131316]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Focused Active Day Callout Strip */}
          {activeDay && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EFEFF5] bg-[#FAFAFC] px-4 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#7C3AED]" />
                <span className="text-xs font-bold text-[#131316]">
                  {formatShortDay(activeDay.date)} Snapshot
                </span>
                <span className="rounded-md bg-[#F3F0FF] px-2 py-0.5 font-mono text-[11px] font-bold text-[#6D28D9]">
                  {activeDay.bookings_count} paid orders
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="font-semibold text-[#545459]">
                  Tickets: <strong className="text-[#131316]">{activeDay.tickets_sold}</strong>
                </span>
                <span className="font-semibold text-[#545459]">
                  Revenue:{' '}
                  <strong className="font-extrabold text-[#6D28D9]">
                    {formatCurrency(activeDay.revenue)}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {/* Crisp SVG Chart Canvas */}
          <div className="mt-4">
            <svg
              key={`${chartMetric}-${chartStyle}`}
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="h-60 w-full select-none"
              role="img"
              aria-label="7-day ticket revenue trend chart"
            >
              <defs>
                <linearGradient id="epColGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7C3AED" />
                  <stop offset="100%" stopColor="#A78BFA" />
                </linearGradient>
                <linearGradient id="epSplineFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.26" />
                  <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines & Left Y-Axis Labels */}
              {[0, 0.33, 0.66, 1].map((step) => {
                const y = baseBottom - step * plotH;
                const tickVal = yMax * step;
                return (
                  <g key={step}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartW - padRight}
                      y2={y}
                      stroke={step === 0 ? '#DFDFE8' : '#EFEFF5'}
                      strokeDasharray={step === 0 ? undefined : '4 4'}
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 12}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fontWeight="600"
                      fill="#7A7A85"
                    >
                      {formatYAxisTick(tickVal)}
                    </text>
                  </g>
                );
              })}

              {/* Columns View */}
              {chartStyle === 'columns' &&
                points.map((pt) => {
                  const isActive = activeIndex === pt.idx;
                  const barW = Math.min(38, colStep * 0.46);
                  const bx = pt.x - barW / 2;
                  const by = baseBottom - pt.barH;
                  return (
                    <g key={pt.day.date}>
                      {/* Full-height subtle backdrop track */}
                      <rect
                        x={bx}
                        y={padTop}
                        width={barW}
                        height={plotH}
                        rx={10}
                        fill="#F4F4F9"
                      />
                      {/* Real Data Bar */}
                      <rect
                        x={bx}
                        y={by}
                        width={barW}
                        height={pt.barH}
                        rx={pt.val > 0 ? 10 : 2}
                        fill={
                          pt.val > 0
                            ? isActive
                              ? 'url(#epColGrad)'
                              : '#8B5CF6'
                            : '#DCDCE6'
                        }
                        opacity={pt.val > 0 ? (isActive ? 1 : 0.78) : 0.7}
                        className="ep-bar-grow transition-opacity duration-200"
                        style={{ animationDelay: `${pt.idx * 55}ms` }}
                      />
                      {/* Floating value badge on active or non-zero bar */}
                      {pt.val > 0 && (
                        <text
                          x={pt.x}
                          y={Math.max(14, by - 8)}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="700"
                          fill="#6D28D9"
                        >
                          {chartMetric === 'revenue'
                            ? formatCompactInr(pt.val)
                            : pt.val}
                        </text>
                      )}
                      {/* Hover Target */}
                      <rect
                        x={pt.x - colStep / 2}
                        y={padTop}
                        width={colStep}
                        height={plotH + padBottom}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredDayIndex(pt.idx)}
                        onMouseLeave={() => setHoveredDayIndex(null)}
                      />
                    </g>
                  );
                })}

              {/* Smooth Spline Area View */}
              {chartStyle === 'spline' && (
                <>
                  {splineAreaPath && (
                    <path
                      d={splineAreaPath}
                      fill="url(#epSplineFill)"
                      className="ep-area-fade"
                      pointerEvents="none"
                    />
                  )}
                  {splinePath && (
                    <path
                      d={splinePath}
                      fill="none"
                      stroke="#7C3AED"
                      strokeWidth="3"
                      strokeLinecap="round"
                      pathLength={1000}
                      className="ep-spline-draw"
                      pointerEvents="none"
                    />
                  )}
                  {points.map((pt) => {
                    const isActive = activeIndex === pt.idx;
                    return (
                      <g key={`sp-${pt.day.date}`}>
                        {isActive && (
                          <line
                            x1={pt.x}
                            y1={padTop}
                            x2={pt.x}
                            y2={baseBottom}
                            stroke="#C4B5FD"
                            strokeDasharray="4 4"
                            strokeWidth="1.5"
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isActive ? 6 : 4}
                          fill={isActive ? '#7C3AED' : '#FFFFFF'}
                          stroke="#7C3AED"
                          strokeWidth="2.5"
                        />
                        {pt.val > 0 && (
                          <text
                            x={pt.x}
                            y={Math.max(14, pt.y - 11)}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="700"
                            fill="#6D28D9"
                          >
                            {chartMetric === 'revenue' ? formatCompactInr(pt.val) : pt.val}
                          </text>
                        )}
                        <rect
                          x={pt.x - colStep / 2}
                          y={padTop}
                          width={colStep}
                          height={plotH + padBottom}
                          fill="transparent"
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredDayIndex(pt.idx)}
                          onMouseLeave={() => setHoveredDayIndex(null)}
                        />
                      </g>
                    );
                  })}
                </>
              )}

              {/* X-Axis Day Labels */}
              {points.map((pt) => (
                <text
                  key={`xl-${pt.day.date}`}
                  x={pt.x}
                  y={chartH - 8}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={activeIndex === pt.idx ? '700' : '600'}
                  fill={activeIndex === pt.idx ? '#6D28D9' : '#6E6E77'}
                  pointerEvents="none"
                >
                  {formatShortDay(pt.day.date)}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* Category Mix Donut Ring */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E6E6EB] bg-white p-6 shadow-sm xl:col-span-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                <PieChart className="h-4 w-4" />
                <span>{usesRevenue ? 'Revenue Share' : 'Inventory Share'}</span>
              </div>
              <h2 className="mt-1 text-lg font-extrabold text-[#131316]">
                Category Distribution
              </h2>
            </div>
            <span className="rounded-full bg-[#F5F2FF] px-3 py-1 font-mono text-[11px] font-bold text-[#6D28D9]">
              {sellThroughRate.toFixed(1)}% sold
            </span>
          </div>

          <div className="my-4 flex items-center justify-center">
            <div className="relative h-40 w-40">
              <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="50"
                  fill="none"
                  stroke="#EFEFF5"
                  strokeWidth="12"
                />
                {donutSegments.map(
                  (seg) =>
                    seg.dash > 0 && (
                      <circle
                        key={seg.category}
                        cx="64"
                        cy="64"
                        r="50"
                        fill="none"
                        stroke={seg.meta.hex}
                        strokeWidth={selectedCategory === seg.category ? '16' : '12'}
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
                <span className="text-base font-extrabold text-[#131316]">
                  {usesRevenue ? formatCurrency(grossRevenue) : donutTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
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

      {/* Row 2: Order Health & Conversion Bento + Box-Office Leaderboard */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Booking Health & Conversion Telemetry */}
        <div className="rounded-3xl border border-[#E6E6EB] bg-white p-6 shadow-sm xl:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <Activity className="h-4 w-4" />
                <span>Conversion &amp; Order Health</span>
              </div>
              <h2 className="mt-1 text-lg font-extrabold text-[#131316]">
                Box-Office Fulfilment
              </h2>
            </div>
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#ECECF2] bg-[#FAFAFC] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                Avg Order Value
              </p>
              <p className="mt-1.5 text-xl font-extrabold text-[#131316]">
                {formatCurrency(avgOrderValue)}
              </p>
              <p className="mt-1 text-[11px] text-[#6E6E77]">Per confirmed checkout</p>
            </div>

            <div className="rounded-2xl border border-[#ECECF2] bg-[#FAFAFC] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E6E77]">
                Sell-Through Rate
              </p>
              <p className="mt-1.5 text-xl font-extrabold text-[#7C3AED]">
                {sellThroughRate.toFixed(1)}%
              </p>
              <p className="mt-1 text-[11px] text-[#6E6E77]">{ticketsSold} tickets claimed</p>
            </div>
          </div>

          {/* Confirmed vs Cancelled Meter */}
          <div className="mt-4 rounded-2xl border border-[#ECECF2] bg-[#FAFAFC] p-4">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#131316]">Order Retention Rate</span>
              <span className="font-mono text-emerald-700">{netCompletionPct}% kept</span>
            </div>
            <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-rose-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${netCompletionPct}%` }}
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold text-[#6E6E77]">
              <span>Confirmed: {confirmedBookings} ({formatCurrency(grossRevenue)})</span>
              <span>Cancelled: {cancelledBookings} ({formatCurrency(refundedAmount)})</span>
            </div>
          </div>
        </div>

        {/* Top Performing Events Leaderboard */}
        <div className="rounded-3xl border border-[#E6E6EB] bg-white p-6 shadow-sm xl:col-span-7">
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
              Live SQLite Telemetry
            </span>
          </div>

          {sellingEvents.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-[#E2E2EA] bg-[#FAFAFC] px-5 py-8 text-center text-xs font-medium text-[#6E6E77]">
              Ticket sales leaderboard updates live as customers complete reservations.
            </div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {sellingEvents.slice(0, 4).map((evt, index) => (
                <div
                  key={evt.event_id}
                  style={{ animationDelay: `${index * 70}ms` }}
                  className="ep-fade-up ep-hover-lift flex items-center justify-between gap-3 rounded-2xl border border-[#ECECF2] bg-[#FAFAFC] p-3.5 hover:border-[#D4D4E0] hover:bg-white"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                        index === 0
                          ? 'bg-[#7C3AED] text-white'
                          : 'bg-[#131316] text-white'
                      }`}
                    >
                      #{index + 1}
                    </span>
                    <img
                      src={getEventCoverImage(evt.category, evt.image_url)}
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
                    <div className="mt-1 flex items-center justify-end gap-1.5">
                      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#E6E6EB]">
                        <div
                          className="h-full rounded-full bg-[#7C3AED]"
                          style={{ width: `${Math.min(100, Math.max(6, evt.sell_through_pct))}%` }}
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
    </div>
  );
}
