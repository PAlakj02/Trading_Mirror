import icon from '../assets/brand/icon.png';
import wordmark from '../assets/brand/wordmark.png';

/** The circular candlestick mark on its own, used anywhere space is tight
 *  (nav bar, sidebar, favicon-adjacent contexts). */
export function LogoIcon({ size = 28, className = '' }: { size?: number; className?: string }) {
  return <img src={icon} alt="" aria-hidden="true" className={`inline-block flex-none object-contain ${className}`} style={{ width: size, height: size }} />;
}

/** Icon + "TRADE OF MIND" wordmark together, sized by height, the primary
 *  lockup for the top nav and other branded chrome. */
export function LogoLockup({ height = 22, className = '' }: { height?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 flex-none ${className}`}>
      <LogoIcon size={Math.round(height * 1.3)} />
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
