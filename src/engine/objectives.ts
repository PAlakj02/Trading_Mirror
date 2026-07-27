import type { GameState } from './types';

// Pure, read-only derived state -- does not mutate or extend GameState, and
// is never consumed by scoring.ts. Purely a UI-facing "mission objectives"
// checklist computed live from data the engine already tracks. Wording is
// deliberately educational -- each objective is meant to teach a real
// investing behavior, not just gamify a checklist.

export interface Objective {
  id: string;
  label: string;
  done: boolean;
}

export function computeObjectives(state: GameState): Objective[] {
  const madeFirstTrade = state.trades.length > 0;

  const crash = state.segments.find((s) => s.regime === 'crash');
  const heldThroughCrash = state.stocks.some(
    (s) => s.qty > 0 && s.firstBuyTurn !== null && crash != null && s.firstBuyTurn < crash.fromTurn && state.turn >= crash.fromTurn,
  );

  const panicSoldInCrash = crash
    ? state.trades.some((t) => t.side === 'sell' && t.turn >= crash.fromTurn && t.turn <= crash.toTurn)
    : false;
  const avoidedPanicSelling = crash ? state.turn >= crash.fromTurn && !panicSoldInCrash : false;

  const heldSectors = new Set(state.stocks.filter((s) => s.qty > 0).map((s) => s.company.sector));
  const diversifyTarget = Math.min(3, state.stocks.length);
  const diversified = heldSectors.size >= diversifyTarget;

  return [
    { id: 'firstTrade', label: 'Make your first trade', done: madeFirstTrade },
    { id: 'heldCrash', label: 'Hold through one crash', done: heldThroughCrash },
    { id: 'avoidPanic', label: 'Avoid panic selling', done: avoidedPanicSelling },
    { id: 'diversified', label: `Diversify across at least ${diversifyTarget} companies`, done: diversified },
    { id: 'finished', label: 'Finish the simulation', done: state.finished },
  ];
}
