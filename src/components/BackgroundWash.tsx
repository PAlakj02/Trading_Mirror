import { useRef } from 'react';

export interface WashSpot {
  /** Tailwind position classes, e.g. "-top-24 -right-24". */
  position: string;
  /** CSS size (diameter), e.g. "36rem". */
  size: string;
  color: 'primary' | 'accent';
  /** Peak color-mix percentage at this spot's center, overrides the component default. */
  intensity?: number;
}

/** Soft, page-wide radial color washes, gradients fade to fully transparent
 *  on their own (no blur-clipping seam), used behind hero/section text to add
 *  color without ever competing with text contrast: content should always sit
 *  on its own opaque card, or directly on a wash whose peak is still light
 *  enough for dark ink text to read clearly. `intensity` is the default peak
 *  color-mix percentage; a spot's own `intensity` wins when set. */
export function BackgroundWash({ spots, intensity = 20 }: { spots: WashSpot[]; intensity?: number }) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { innerWidth, innerHeight } = window;
    const dx = (e.clientX / innerWidth - 0.5) * 20;
    const dy = (e.clientY / innerHeight - 0.5) * 20;
    refs.current.forEach((el, i) => {
      if (!el) return;
      const dir = i % 2 === 0 ? 1 : -1;
      el.style.setProperty('--parallax', `translate(${dx * dir}px, ${dy * dir}px)`);
    });
  };

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" aria-hidden="true" onMouseMove={handleMouseMove}>
      {spots.map((spot, i) => (
        <div
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={`absolute rounded-full ${spot.position} ${i % 2 === 0 ? 'anim-blob-a' : 'anim-blob-b'}`}
          style={
            {
              width: spot.size,
              height: spot.size,
              translate: 'var(--parallax, 0 0)',
              background: `radial-gradient(circle, color-mix(in srgb, var(--color-${spot.color}) ${spot.intensity ?? intensity}%, transparent) 0%, transparent 70%)`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
