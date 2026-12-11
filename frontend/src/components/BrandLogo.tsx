interface BrandLogoProps {
  variant?: 'on-coral' | 'on-dark' | 'on-light';
  size?: 'sm' | 'md';
}

export function BrandLogo({ variant = 'on-light', size = 'md' }: BrandLogoProps) {
  const isLightText = variant === 'on-coral' || variant === 'on-dark';
  const iconBg =
    variant === 'on-coral'
      ? 'bg-white text-[#FD4621]'
      : 'bg-[#FD4621] text-white shadow-md shadow-[#FD4621]/25';
  const textColor = isLightText ? 'text-white' : 'text-[#071516]';
  const sparkColor = isLightText ? 'text-[#FFA33B]' : 'text-[#FD4621]';
  const boxSize = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';
  const wordSize = size === 'sm' ? 'text-xl' : 'text-2xl';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className={`relative flex shrink-0 items-center justify-center ${boxSize} ${iconBg}`}>
        <svg viewBox="0 0 28 28" fill="none" className="h-5 w-5" aria-hidden="true">
          <path
            d="M4 9.5A2.5 2.5 0 0 1 6.5 7h15A2.5 2.5 0 0 1 24 9.5v2.2a2.3 2.3 0 0 0 0 4.6v2.2A2.5 2.5 0 0 1 21.5 21h-15A2.5 2.5 0 0 1 4 18.5v-2.2a2.3 2.3 0 0 0 0-4.6V9.5Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 14h2.2l1.4-3.2 2.2 6.4 1.7-3.2h3.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className={`relative font-extrabold tracking-tight ${wordSize} ${textColor}`}>
        EventPulse
        <svg
          viewBox="0 0 14 14"
          fill="currentColor"
          aria-hidden="true"
          className={`-mt-3 ml-0.5 inline-block h-3 w-3 ${sparkColor}`}
        >
          <path d="M7 0l1.6 4.9L13.5 6.5 8.6 8.1 7 13l-1.6-4.9L.5 6.5l4.9-1.6L7 0Z" />
        </svg>
      </span>
    </span>
  );
}
