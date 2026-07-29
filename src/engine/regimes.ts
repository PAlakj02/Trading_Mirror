import type { Regime, RegimeSegment, SessionLength } from './types';

// Session lengths are player-facing time estimates; actual real-time duration
// still depends on how fast the player clicks through turns, but the turn
// count is scaled so a "quick" run isn't just a truncated "full" run cut off
// mid-story -- every session sees a complete calm -> crash -> recovery arc.
export const SESSION_LENGTHS: SessionLength[] = [
  { id: 'quick', label: 'Quick Round', minutesHint: '~5 min', turns: 7, draftSize: 4, checkInEvery: 3 },
  { id: 'standard', label: 'Standard Session', minutesHint: '~10 min', turns: 15, draftSize: 5, checkInEvery: 4 },
  { id: 'full', label: 'Full Season', minutesHint: '~20 min', turns: 30, draftSize: 6, checkInEvery: 7 },
];

// Proportional share of a session each regime occupies, in order. These sum to 1.
const REGIME_SHARE: { regime: Regime; share: number }[] = [
  { regime: 'calm', share: 0.20 },
  { regime: 'euphoria', share: 0.20 },
  { regime: 'crash', share: 0.12 },
  { regime: 'bottom', share: 0.16 },
  { regime: 'recovery', share: 0.16 },
  { regime: 'rally', share: 0.16 },
];

/** Builds a regime schedule scaled to any total turn count, keeping every regime present.
 *  An optional per-regime share override (e.g. from a scenario) replaces the default
 *  proportions while keeping the same ordering, so scoring's regime-label lookups
 *  (calm/euphoria/crash/bottom/recovery/rally) always find every segment. */
export function generateRegimeSegments(totalTurns: number, shareOverride?: Record<Regime, number>): RegimeSegment[] {
  const segments: RegimeSegment[] = [];
  let turnsAssigned = 0;
  const shares = shareOverride
    ? REGIME_SHARE.map((entry) => ({ regime: entry.regime, share: shareOverride[entry.regime] }))
    : REGIME_SHARE;

  shares.forEach((entry, i) => {
    const isLast = i === shares.length - 1;
    const length = isLast
      ? totalTurns - turnsAssigned
      : Math.max(1, Math.round(entry.share * totalTurns));
    const fromTurn = turnsAssigned + 1;
    const toTurn = Math.min(totalTurns, turnsAssigned + length);
    segments.push({ regime: entry.regime, fromTurn, toTurn });
    turnsAssigned = toTurn;
  });

  return segments;
}

export function regimeForTurn(segments: RegimeSegment[], turn: number): Regime {
  const found = segments.find((s) => turn >= s.fromTurn && turn <= s.toTurn);
  return found ? found.regime : segments[segments.length - 1].regime;
}

export const REGIME_LABEL: Record<Regime, string> = {
  calm: 'Calm Bull',
  euphoria: 'Euphoria',
  crash: 'Crash',
  bottom: 'Volatile Bottom',
  recovery: 'Recovery',
  rally: 'Late Rally',
};

/** Scheduled emotion/confidence check-in turns, spread evenly with one guaranteed inside the crash window. */
export function generateCheckInTurns(totalTurns: number, every: number, segments: RegimeSegment[]): number[] {
  const turns = new Set<number>();
  for (let t = every; t < totalTurns; t += every) turns.add(t);
  const crash = segments.find((s) => s.regime === 'crash');
  if (crash) turns.add(crash.toTurn);
  turns.add(totalTurns); // final reflection check-in
  return Array.from(turns).sort((a, b) => a - b);
}
