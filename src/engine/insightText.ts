import type { BiasKey } from './scoring';

// Plain-language explanation sentences, keyed only on (trait, score band).
// Purely a copy layer over scoring.ts's existing 0-100 output -- does not
// read or require any new data from the scoring engine.

type Band = 'low' | 'mid' | 'high';

function bandFor(value: number): Band {
  if (value < 40) return 'low';
  if (value < 65) return 'mid';
  return 'high';
}

const COPY: Record<BiasKey, Record<Band, string>> = {
  panicSelling: {
    low: 'You tended to sell right as things got scary -- often near the worst moment.',
    mid: "You sold during rough patches sometimes, but weren't consistently early.",
    high: "You didn't sell out of fear -- you stayed level-headed during the scary parts.",
  },
  fomo: {
    low: 'You often bought after prices had already risen -- chasing a move that was already running.',
    mid: 'You chased a hot streak occasionally, but not constantly.',
    high: "You rarely bought into a stock that was already pumping -- you weren't chasing green candles.",
  },
  lossAversion: {
    low: 'You held onto losing positions noticeably longer than winning ones.',
    mid: 'You treated wins and losses fairly evenly, with some imbalance.',
    high: 'You treated losses and wins with similar patience -- no favoritism toward avoiding a loss.',
  },
  sunkCost: {
    low: 'You added more money to positions that were already down a lot.',
    mid: 'You occasionally added to a loser, but not as a pattern.',
    high: "You didn't throw good money after bad -- you let losers stay small.",
  },
  overconfidence: {
    low: 'Your trading picked up a lot once things were going well -- a classic hot-streak pattern.',
    mid: 'Your pace picked up a little during the good times, but not dramatically.',
    high: 'Your trading pace stayed steady even when things were going your way.',
  },
  exuberance: {
    low: 'Big positive feelings tended to turn into bigger, riskier bets.',
    mid: 'Excitement nudged your position sizes up sometimes.',
    high: "Feeling hyped didn't push you into oversized bets.",
  },
  familiarity: {
    low: 'You leaned hard into the brands you already knew, at the cost of spreading your risk.',
    mid: 'You mixed familiar picks with some spread across sectors.',
    high: 'You spread your money across sectors fairly evenly -- no single favorite dominated.',
  },
  patience: {
    low: 'You tended to sell winners early, before the story had time to play out.',
    mid: 'You held winners a moderate amount of time.',
    high: 'You held your winning picks long enough to let them actually pay off.',
  },
};

export function biasInsightText(key: BiasKey, value: number | null): string {
  if (value == null) return 'Not enough trades yet to read this one -- keep playing.';
  return COPY[key][bandFor(value)];
}
