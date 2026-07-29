// Placeholder mark -- a single decision point branching into two outcomes,
// meant to read as "behavioral decision-making" rather than a generic chart
// or gradient icon. Flat fill, easy to swap for final branding later.
function DecisionMark({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <circle cx="12" cy="5.5" r="2.4" fill="currentColor" />
      <path d="M12 8 L6.5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M12 8 L17.5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="6.5" cy="17.3" r="2.4" fill="currentColor" />
      <circle cx="17.5" cy="17.3" r="2.4" fill="currentColor" />
    </svg>
  );
}

export function LogoBadge({ size = 40 }: { size?: number }) {
  return (
    <div
      className="inline-flex items-center justify-center rounded-2xl bg-primary-dim text-primary flex-none"
      style={{ width: size, height: size }}
    >
      <DecisionMark size={Math.round(size * 0.5)} />
    </div>
  );
}

export function LogoMark({ size = 22, className = '' }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center justify-center rounded-lg bg-primary-dim text-primary flex-none ${className}`} style={{ width: size, height: size }}>
      <DecisionMark size={Math.round(size * 0.62)} />
    </span>
  );
}
