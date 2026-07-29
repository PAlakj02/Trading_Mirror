import type { Regime } from './types';

export interface GameEvent {
  id: string;
  turn: number;
  kind: 'earnings' | 'news' | 'regime';
  tone: 'good' | 'bad' | 'neutral';
  message: string;
}

export interface NewsSlot {
  turn: number;
  stockId: string;
}

/** Evenly spaced earnings-report checkpoints, scaled to any session length. */
export function generateEarningsTurns(totalTurns: number): number[] {
  const checkpoints = [0.2, 0.4, 0.6, 0.8, 1.0];
  const turns = checkpoints.map((f) => Math.max(1, Math.round(f * totalTurns)));
  return Array.from(new Set(turns)).sort((a, b) => a - b);
}

export interface NewsDensityBoost {
  fromTurn: number;
  toTurn: number;
  multiplier: number;
}

/** A couple of random unverified-rumor headlines scattered through the session, excluding earnings turns.
 *  An optional density boost (used by the newsStorm scenario mechanic) packs extra slots into one window
 *  so notifications visibly spike there, on top of the usual baseline spread. */
export function generateNewsSlots(
  totalTurns: number,
  stockIds: string[],
  earningsTurns: number[],
  densityBoost?: NewsDensityBoost,
): NewsSlot[] {
  if (stockIds.length === 0) return [];
  const candidateTurns = Array.from({ length: totalTurns }, (_, i) => i + 1).filter((t) => !earningsTurns.includes(t) && t > 1);
  const count = Math.min(3, Math.max(1, Math.round(totalTurns / 8)));
  const chosen: NewsSlot[] = [];
  for (let i = 0; i < count && candidateTurns.length > 0; i++) {
    const idx = Math.floor(Math.random() * candidateTurns.length);
    const turn = candidateTurns.splice(idx, 1)[0];
    const stockId = stockIds[Math.floor(Math.random() * stockIds.length)];
    chosen.push({ turn, stockId });
  }

  if (densityBoost) {
    const windowLength = densityBoost.toTurn - densityBoost.fromTurn + 1;
    const extraCount = Math.max(2, Math.round((densityBoost.multiplier * windowLength) / 3));
    const windowCandidates = Array.from({ length: windowLength }, (_, i) => densityBoost.fromTurn + i).filter(
      (t) => !earningsTurns.includes(t) && t > 1,
    );
    for (let i = 0; i < extraCount && windowCandidates.length > 0; i++) {
      const idx = Math.floor(Math.random() * windowCandidates.length);
      const turn = windowCandidates[idx];
      const stockId = stockIds[Math.floor(Math.random() * stockIds.length)];
      chosen.push({ turn, stockId });
    }
  }

  return chosen.sort((a, b) => a.turn - b.turn);
}

function weightedChoice(weights: Record<string, number>): string {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (const k of Object.keys(weights)) {
    r -= weights[k];
    if (r <= 0) return k;
  }
  return Object.keys(weights)[0];
}

export function earningsDirection(): 'beat' | 'meet' | 'miss' {
  return weightedChoice({ beat: 40, meet: 35, miss: 25 }) as 'beat' | 'meet' | 'miss';
}

// Copy-only helpers (no effect on price/regime math) -- used to turn a bare
// beat/meet/miss or rumor direction into a short, emotionally legible headline.

export function earningsMessage(companyName: string, ticker: string, dir: 'beat' | 'meet' | 'miss'): string {
  if (dir === 'beat') {
    return `BREAKING\n${companyName} beats expectations.\nThe stock surges -- retail investors rush in.`;
  }
  if (dir === 'miss') {
    return `BREAKING\n${companyName} misses earnings.\nShares fall. Analysts downgrade the stock.\nSocial media calls it dead.`;
  }
  return `${companyName} (${ticker}) meets expectations -- a quiet, uneventful print.`;
}

export function rumorMessage(companyName: string, positive: boolean, flavorPool?: string[]): string {
  if (flavorPool && flavorPool.length > 0) {
    const template = flavorPool[Math.floor(Math.random() * flavorPool.length)];
    return template.replaceAll('{company}', companyName);
  }
  return positive
    ? `BREAKING\nUnverified rumor: something big is coming for ${companyName}.\nThe hype is building fast.`
    : `BREAKING\nUnverified rumor swirling about ${companyName}.\nSentiment is turning fast -- nobody's sure what's true.`;
}

export function regimeChangeMessage(regime: Regime, enteredCrash: boolean): GameEvent {
  const label: Record<Regime, string> = {
    calm: 'Calm Bull',
    euphoria: 'Euphoria',
    crash: 'Crash',
    bottom: 'Volatile Bottom',
    recovery: 'Recovery',
    rally: 'Late Rally',
  };
  if (enteredCrash) {
    return { id: `regime-${Date.now()}-${Math.random()}`, turn: 0, kind: 'regime', tone: 'bad', message: 'The market just cracked -- volatility is spiking.' };
  }
  return { id: `regime-${Date.now()}-${Math.random()}`, turn: 0, kind: 'regime', tone: 'neutral', message: `Market shifts into: ${label[regime]}` };
}
