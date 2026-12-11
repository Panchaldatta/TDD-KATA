import { useMemo } from 'react';
import { generateQrMatrix } from '../utils/qrcode';

interface TicketQrCodeProps {
  /** Data encoded inside the scannable QR code */
  value: string;
  /** Render pixel size of the QR graphic */
  size?: number;
  /** Highlight finder cores with District purple when active */
  accent?: 'purple' | 'muted';
  /** Accessible label for screen readers */
  label?: string;
  className?: string;
}

function isInFinder(r: number, c: number, n: number): boolean {
  const topLeft = r < 7 && c < 7;
  const topRight = r < 7 && c >= n - 7;
  const bottomLeft = r >= n - 7 && c < 7;
  return topLeft || topRight || bottomLeft;
}

function roundedModulePath(r: number, c: number, rad: number): string {
  const x = c - 0.01;
  const y = r - 0.01;
  const w = 1.02;
  const rr = Math.min(rad, 0.25);
  return (
    `M${(x + rr).toFixed(2)},${y.toFixed(2)}` +
    `h${(w - 2 * rr).toFixed(2)}` +
    `a${rr},${rr} 0 0 1 ${rr},${rr}` +
    `v${(w - 2 * rr).toFixed(2)}` +
    `a${rr},${rr} 0 0 1 -${rr},${rr}` +
    `h-${(w - 2 * rr).toFixed(2)}` +
    `a${rr},${rr} 0 0 1 -${rr},-${rr}` +
    `v-${(w - 2 * rr).toFixed(2)}` +
    `a${rr},${rr} 0 0 1 ${rr},-${rr}z`
  );
}

export function TicketQrCode({
  value,
  size = 156,
  accent = 'purple',
  label = 'Scannable entry pass QR code',
  className = '',
}: TicketQrCodeProps) {
  const { n, modulePath } = useMemo(() => {
    const matrix = generateQrMatrix(value);
    const parts: string[] = [];
    for (let r = 0; r < matrix.size; r++) {
      for (let c = 0; c < matrix.size; c++) {
        if (isInFinder(r, c, matrix.size)) continue;
        if (matrix.modules[r][c]) {
          parts.push(roundedModulePath(r, c, 0.14));
        }
      }
    }
    return { n: matrix.size, modulePath: parts.join('') };
  }, [value]);

  const inkColor = accent === 'purple' ? '#131316' : '#64748B';
  const irisColor = accent === 'purple' ? '#4F32E3' : '#64748B';
  const quiet = 3;
  const vb = `-${quiet} -${quiet} ${n + quiet * 2} ${n + quiet * 2}`;

  const finders: [number, number][] = [
    [0, 0],
    [0, n - 7],
    [n - 7, 0],
  ];

  return (
    <svg
      width={size}
      height={size}
      viewBox={vb}
      role="img"
      aria-label={label}
      className={className}
      shapeRendering="geometricPrecision"
    >
      <rect x={-quiet} y={-quiet} width={n + quiet * 2} height={n + quiet * 2} fill="#FFFFFF" />
      <path d={modulePath} fill={inkColor} />
      {finders.map(([fr, fc], idx) => (
        <g key={idx}>
          <rect
            x={fc + 0.5}
            y={fr + 0.5}
            width={6}
            height={6}
            rx={0.95}
            fill="none"
            stroke={inkColor}
            strokeWidth={1}
          />
          <rect
            x={fc + 2}
            y={fr + 2}
            width={3}
            height={3}
            rx={0.55}
            fill={irisColor}
          />
        </g>
      ))}
    </svg>
  );
}
