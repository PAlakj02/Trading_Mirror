import type { GameState } from './types';

// Purely a fun, mid-session flavor layer for the Gameplay screen's
// "Achievement" card. This is intentionally separate from
// scoring.ts's pickArchetypeBadge (which stays the serious, unchanged
// end-of-game archetype shown in Report.tsx). Every check here reads only
// fields the engine already exposes on GameState (trades, priceHistory,
// sentimentAtTrade, closedPositions) -- no engine file was changed to
// support this.

export interface LiveAchievement {
  id: string;
  icon: string;
  name: string;
  description: string;
}

const FALLBACK: LiveAchievement = {
  icon: '🎮',
  id: 'rookie',
  name: 'Still Warming Up',
  description: 'Keep playing -- your live achievement will appear once a clear pattern shows up.',
};

export function computeLiveAchievements(state: GameState): LiveAchievement[] {
  const found: LiveAchievement[] = [];

  const crash = state.segments.find((s) => s.regime === 'crash');
  const diamondHands = state.stocks.some(
    (s) => s.qty > 0 && s.firstBuyTurn !== null && crash != null && s.firstBuyTurn < crash.fromTurn && state.turn >= crash.fromTurn,
  );
  if (diamondHands) {
    found.push({ id: 'diamondHands', icon: '💎', name: 'Diamond Hands', description: 'Held through volatility instead of bailing.' });
  }

  const momentumChase = state.trades.some((t) => {
    if (t.side !== 'buy' || t.turn < 3) return false;
    const stock = state.stocks.find((s) => s.company.id === t.stockId);
    if (!stock) return false;
    const trail3 = stock.priceHistory[t.turn] / stock.priceHistory[t.turn - 3] - 1;
    return trail3 > 0.08;
  });
  if (momentumChase) {
    found.push({ id: 'momentumChaser', icon: '🚀', name: 'Momentum Chaser', description: 'Bought in after prices had already run up several turns in a row.' });
  }

  const panicSell = state.trades.some(
    (t) => t.side === 'sell' && t.sentimentAtTrade < 25 && (t.regimeAtTrade === 'crash' || t.regimeAtTrade === 'bottom'),
  );
  if (panicSell) {
    found.push({ id: 'panicSeller', icon: '😱', name: 'Panic Seller', description: 'Exited right as sentiment was cratering.' });
  }

  const patientHold =
    state.closedPositions.length > 0 &&
    state.closedPositions.some((c) => c.wasWinner && c.holdingLength >= Math.max(3, Math.round(state.sessionLength.turns * 0.3)));
  if (patientHold) {
    found.push({ id: 'patientInvestor', icon: '🧘', name: 'Patient Investor', description: 'Let a winning position run instead of reacting to short-term noise.' });
  }

  const whaleTrade = state.trades.some((t) => t.amount > 0.4 * state.startingCash);
  if (whaleTrade) {
    found.push({ id: 'whaleHunter', icon: '🐋', name: 'Whale Hunter', description: 'Put more than 40% of your starting cash into a single trade.' });
  }

  return found.length > 0 ? found : [FALLBACK];
}

/** Picks one achievement to spotlight -- the most recently-qualified-feeling one, biased toward variety over the session. */
export function pickSpotlightAchievement(state: GameState): LiveAchievement {
  const all = computeLiveAchievements(state);
  return all[all.length - 1];
}
