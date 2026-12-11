interface BrandLogoProps {
  variant?: 'on-coral' | 'on-dark' | 'on-light';
  size?: 'sm' | 'md';
}

export function BrandLogo({ variant = 'on-light', size = 'md' }: BrandLogoProps) {
  const isLightText = variant === 'on-coral' || variant === 'on-dark';
  const iconStyle = isLightText
    ? 'bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-md shadow-purple-950/30'
    : 'bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-sm shadow-purple-500/30';
  const textColor = isLightText ? 'text-white' : 'text-[#131316]';
  const accentDot = isLightText ? 'text-[#A78BFA]' : 'text-[#7C3AED]';
  const boxSize = size === 'sm' ? 'h-8 w-8 rounded-xl' : 'h-9 w-9 rounded-xl';
  const wordSize = size === 'sm' ? 'text-lg' : 'text-[22px]';

  return (
    <span className="inline-flex select-none items-center gap-2.5">
      <span className={`relative flex shrink-0 items-center justify-center ${boxSize} ${iconStyle}`}>
        <svg viewBox="0 0 28 28" fill="none" className="h-[18px] w-[18px] -rotate-6" aria-hidden="true">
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
