import wordmark from '../assets/brand/wordmark.png';

/** The circular candlestick mark, drawn as vector so it stays crisp and as
 *  dark as the wordmark at every size (the old 170px PNG blurred and looked
 *  faded when scaled down to nav size). */
export function LogoIcon({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      className={`inline-block flex-none ${className}`}
      shapeRendering="geometricPrecision"
    >
      <circle cx="50" cy="50" r="45.5" fill="none" stroke="#a97c33" strokeWidth="6" />
      <g fill="#1c1b18" stroke="#1c1b18" strokeWidth="4" strokeLinecap="round">
        <line x1="34" y1="35" x2="34" y2="75" />
        <rect x="28.5" y="45" width="11" height="22" rx="1.5" strokeWidth="0" />
        <line x1="50" y1="29" x2="50" y2="69" />
        <rect x="44.5" y="38" width="11" height="20" rx="1.5" strokeWidth="0" />
        <line x1="66" y1="22" x2="66" y2="62" />
        <rect x="60.5" y="29" width="11" height="22" rx="1.5" strokeWidth="0" />
      </g>
    </svg>
  );
}

/** Icon + "TRADE OF MIND" wordmark together, sized by height, the primary
 *  lockup for the top nav and other branded chrome. */
export function LogoLockup({ height = 22, className = '' }: { height?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 flex-none ${className}`}>
      <LogoIcon size={Math.round(height * 1.35)} />
      <span aria-hidden="true" className="w-px self-stretch my-0.5 bg-[#a97c33]/70" />
      <img src={wordmark} alt="Trade of Mind" className="object-contain" style={{ height }} />
    </span>
  );
}

// Kept for any remaining callers, maps the old placeholder-badge API onto the real icon mark.
export function LogoBadge({ size = 40 }: { size?: number }) {
  return <LogoIcon size={size} />;
}

export function LogoMark({ size = 22, className = '' }: { size?: number; className?: string }) {
  return <LogoIcon size={size} className={className} />;
}
