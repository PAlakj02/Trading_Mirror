import type { SVGProps } from 'react';

/** Minimal single-color line icons, one per behavioral bias on the Learn page --
 *  standard geometric glyph shapes (crowd, alarm, cracked heart, crown, anchor,
 *  shopping bag) drawn by hand so the Learn page doesn't rely on emoji, which
 *  render inconsistently and clash with the editorial type system. */

type IconProps = SVGProps<SVGSVGElement>;

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

/** FOMO, a crowd, for herd behavior. */
export function FomoIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

/** Panic Selling, an alarm, for a reflexive, fear-driven exit. */
export function PanicIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

/** Loss Aversion, a heart split by a jagged crack. */
export function LossAversionIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 20.5s-7.5-4.6-9.6-9.9C1.1 6.9 3.3 4 6.4 4c1.9 0 3.4 1 4.3 2.3L12 8.5l1.3-2.2C14.2 5 15.7 4 17.6 4c3.1 0 5.3 2.9 4 6.6-2.1 5.3-9.6 9.9-9.6 9.9Z" />
      <path d="m12.5 8-2 3 2.4 1.6L11 16" />
    </svg>
  );
}

/** Overconfidence, a crown. */
export function OverconfidenceIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M3 19h18" />
      <path d="M4 19 3 8l5 4 4-7 4 7 5-4-1 11Z" />
    </svg>
  );
}

/** Sunk Cost Fallacy, an anchor, for being weighed down by past spend. */
export function SunkCostIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="5" r="3" />
      <line x1="12" y1="22" x2="12" y2="8" />
      <path d="M5 12H2a10 10 0 0 0 20 0h-3" />
    </svg>
  );
}

/** Familiarity Bias, a shopping bag, for brand-loyalty-as-conviction. */
export function FamiliarityIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

export const BIAS_ICONS = {
  fomo: FomoIcon,
  panicSelling: PanicIcon,
  lossAversion: LossAversionIcon,
  overconfidence: OverconfidenceIcon,
  sunkCost: SunkCostIcon,
  familiarity: FamiliarityIcon,
} as const;

export type BiasIconKey = keyof typeof BIAS_ICONS;
