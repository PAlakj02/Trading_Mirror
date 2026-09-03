import { useEffect } from 'react';

/** A short, urgent countdown ring shown once when a scenario's "fast, no-warning"
 *  moment hits. Purely a visual pressure cue, it never blocks input or extends
 *  the countdown; it just auto-dismisses via CSS animation + a matching timeout. */
export function CountdownRing({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, seconds * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="anim-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-arcade-ink/60 pointer-events-none">
      <div className="anim-modal-in flex flex-col items-center gap-3">
        <div className="relative w-28 h-28">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="8" />
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="var(--color-bad)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 44}
              className="anim-countdown-ring"
              style={{ ['--countdown-seconds' as string]: `${seconds}s` }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center text-3xl">⚡</div>
        </div>
        <div className="text-white font-display font-extrabold text-sm uppercase tracking-wide">Moving fast, decide now</div>
      </div>
    </div>
  );
}
