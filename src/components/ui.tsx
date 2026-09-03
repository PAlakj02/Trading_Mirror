import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-surface border border-border rounded-xl p-5 ${className}`}>
      {children}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="text-xs font-semibold uppercase tracking-wide text-muted mb-3">{children}</div>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'accent' };

export function Button({ variant = 'primary', className = '', ...rest }: ButtonProps) {
  const base = 'rounded-lg px-5 py-2.5 text-sm font-semibold tracking-wide transition disabled:opacity-40 disabled:cursor-not-allowed';
  const variants: Record<string, string> = {
    primary: 'bg-primary text-white hover:opacity-90',
    accent: 'bg-accent text-white hover:opacity-90',
    ghost: 'bg-transparent text-ink border border-border hover:border-primary hover:text-primary',
    danger: 'bg-bad text-white hover:opacity-90',
  };
  return <button className={`${base} ${variants[variant]} ${className}`} {...rest} />;
}

export function ScoreBar({ value }: { value: number | null }) {
  const v = value ?? 0;
  const color = value === null ? 'bg-border' : v >= 65 ? 'bg-good' : v >= 40 ? 'bg-warn' : 'bg-bad';
  return (
    <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${v}%` }} />
    </div>
  );
}

export function ScoreColor(value: number | null): string {
  if (value === null) return 'text-muted';
  if (value >= 65) return 'text-good';
  if (value >= 40) return 'text-warn';
  return 'text-bad';
}

/** Same 0-100 thresholds as ScoreColor, expressed as a plain-language band for report copy. */
export function ScoreBand(value: number | null): 'Low' | 'Moderate' | 'High' | null {
  if (value === null) return null;
  if (value >= 65) return 'High';
  if (value >= 40) return 'Moderate';
  return 'Low';
}

/** A simple "you are here" progress stepper, e.g. Draft -> Trade -> Reflect. */
export function Stepper({ steps, activeIndex }: { steps: string[]; activeIndex: number }) {
  return (
    <div className="flex items-center justify-center gap-2">
      {steps.map((label, i) => (
        <div key={label} className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              i === activeIndex
                ? 'bg-primary text-white'
                : i < activeIndex
                  ? 'bg-primary-dim text-primary'
                  : 'bg-surface-2 text-muted'
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                i === activeIndex ? 'bg-white/20' : i < activeIndex ? 'bg-primary text-white' : 'bg-border text-muted'
              }`}
            >
              {i < activeIndex ? '✓' : i + 1}
            </span>
            {label}
          </div>
          {i < steps.length - 1 && <span className="text-muted text-xs">→</span>}
        </div>
      ))}
    </div>
  );
}
