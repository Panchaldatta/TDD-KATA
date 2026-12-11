interface BrandLogoProps {
  variant?: 'on-coral' | 'on-dark' | 'on-light';
  size?: 'sm' | 'md';
}

export function BrandLogo({ variant = 'on-light', size = 'md' }: BrandLogoProps) {
  const isLightText = variant === 'on-coral' || variant === 'on-dark';
  const iconBg = isLightText
    ? 'bg-white text-[#131316]'
    : 'bg-[#131316] text-white';
  const textColor = isLightText ? 'text-white' : 'text-[#131316]';
  const accentDot = isLightText ? 'text-[#A78BFA]' : 'text-[#6445F5]';
  const boxSize = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-8 w-8 rounded-lg';
  const wordSize = size === 'sm' ? 'text-lg' : 'text-[22px]';

  return (
    <span className="inline-flex items-center gap-2 select-none">
      <span className={`relative flex shrink-0 items-center justify-center ${boxSize} ${iconBg}`}>
        <svg viewBox="0 0 28 28" fill="none" className="h-4.5 w-4.5" aria-hidden="true">
          <path
            d="M4 9.5A2.5 2.5 0 0 1 6.5 7h15A2.5 2.5 0 0 1 24 9.5v2.2a2.3 2.3 0 0 0 0 4.6v2.2A2.5 2.5 0 0 1 21.5 21h-15A2.5 2.5 0 0 1 4 18.5v-2.2a2.3 2.3 0 0 0 0-4.6V9.5Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 14h2.2l1.4-3.2 2.2 6.4 1.7-3.2h3.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className={`font-black tracking-tight ${wordSize} ${textColor}`}>
        EventPulse
        <span className={accentDot}>.</span>
      </span>
    </span>
  );
}
