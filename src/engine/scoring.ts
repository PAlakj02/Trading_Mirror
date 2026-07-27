import { regimeForTurn } from './regimes';
import type { CheckIn, EmotionKey, GameState } from './types';
import { clamp } from './simulation';

// -----------------------------------------------------------------------
// Behavior-only bias scoring.
//
// Ground rule for this whole module: every score here is derived from HOW
// and WHEN the player acted (timing, frequency, sizing, holding length)
// relative to their own baseline or the market regime -- never from whether
// a trade ultimately made or lost money. Portfolio return / alpha is
// computed separately (see computeSeasonSummary) purely as an informational
// stat and must never feed into these scores or into the archetype badge.
// -----------------------------------------------------------------------

export type BiasKey =
  | 'panicSelling'
  | 'fomo'
  | 'lossAversion'
  | 'sunkCost'
  | 'overconfidence'
  | 'exuberance'
  | 'familiarity'
  | 'patience';

export const BIAS_META: Record<BiasKey, { icon: string; label: string; question: string }> = {
  panicSelling: { icon: '😱', label: 'Panic Selling', question: 'Do you bail the second things get scary?' },
  fomo: { icon: '🐑', label: 'FOMO / Herd Mentality', question: 'Do you buy just because everyone else is?' },
  lossAversion: { icon: '💔', label: 'Loss Aversion', question: 'Does losing hurt more than winning feels good?' },
  sunkCost: { icon: '🎰', label: 'Sunk Cost Fallacy', question: 'Do you throw more money in just because you already put money in?' },
  overconfidence: { icon: '😎', label: 'Overconfidence', question: "Do you trade way more once you're on a hot streak?" },
  exuberance: { icon: '🎢', label: 'Emotional Exuberance', question: 'Do big feelings turn into bigger bets?' },
  familiarity: { icon: '🛍️', label: 'Familiarity Bias', question: 'Do you stick with brands you know, even when the signals say otherwise?' },
  patience: { icon: '🧘', label: 'Patience & Conviction', question: 'Do you hold your picks long enough to let a story play out?' },
};

export type BiasScores = Record<BiasKey, number | null>;

function average(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

function scorePanicSelling(state: GameState): number | null {
  const crash = state.segments.find((s) => s.regime === 'crash');
  const sells = state.trades.filter((t) => t.side === 'sell');
  if (!crash || sells.length < 2) return null;

  const crashTurns = crash.toTurn - crash.fromTurn + 1;
  const expectedShare = crashTurns / state.sessionLength.turns;
  const sellsInCrash = sells.filter((t) => t.turn >= crash.fromTurn && t.turn <= crash.toTurn).length;
  const actualShare = sellsInCrash / sells.length;
  const excess = Math.max(0, actualShare - expectedShare);
  return clamp(100 - excess * 250, 0, 100);
}

function scoreFomo(state: GameState): number | null {
  const buys = state.trades.filter((t) => t.side === 'buy');
  if (buys.length < 2) return null;

  let chased = 0;
  buys.forEach((t) => {
    const stock = state.stocks.find((s) => s.company.id === t.stockId);
    if (!stock) return;
    const idx = t.turn;
    if (idx < 3) return;
    const trail3 = stock.priceHistory[idx] / stock.priceHistory[idx - 3] - 1;
    if (trail3 > 0.08) chased += 1;
  });
  return clamp(100 - (chased / buys.length) * 100, 0, 100);
}

function scoreLossAversion(state: GameState): number | null {
  const winners = state.closedPositions.filter((c) => c.wasWinner);
  const losers = state.closedPositions.filter((c) => !c.wasWinner);
  if (winners.length < 1 || losers.length < 1) return null;

  const ratio = average(losers.map((c) => c.holdingLength)) / Math.max(1, average(winners.map((c) => c.holdingLength)));
  return clamp(100 - (ratio - 1) * 40, 0, 100);
}

function scoreSunkCost(state: GameState): number | null {
  const positions: Record<string, { qty: number; avgCost: number }> = {};
  state.stocks.forEach((s) => (positions[s.company.id] = { qty: 0, avgCost: 0 }));

  let addedToLoser = 0;
  let lossOpportunities = 0;

  for (let t = 0; t <= state.turn; t++) {
    state.stocks.forEach((s) => {
      const pos = positions[s.company.id];
      if (pos.qty > 0) {
        const price = s.priceHistory[t] ?? s.price;
        if (price / pos.avgCost - 1 <= -0.15) lossOpportunities += 1;
      }
    });
    state.trades
      .filter((tr) => tr.turn === t && tr.side === 'buy')
      .forEach((tr) => {
        const pos = positions[tr.stockId];
        const stock = state.stocks.find((s) => s.company.id === tr.stockId);
        const priceNow = stock?.priceHistory[t] ?? tr.price;
        if (pos.qty > 0 && priceNow / pos.avgCost - 1 <= -0.15) addedToLoser += 1;
        pos.avgCost = (pos.avgCost * pos.qty + tr.price * tr.qty) / (pos.qty + tr.qty);
        pos.qty += tr.qty;
      });
    state.trades
      .filter((tr) => tr.turn === t && tr.side === 'sell')
      .forEach((tr) => {
        const pos = positions[tr.stockId];
        pos.qty -= tr.qty;
        if (pos.qty <= 0) {
          pos.qty = 0;
          pos.avgCost = 0;
        }
      });
  }

  if (lossOpportunities < 2) return null;
  return clamp(100 - (addedToLoser / lossOpportunities) * 100, 0, 100);
}

function scoreOverconfidence(state: GameState): number | null {
  if (state.trades.length < 3) return null;
  const calm = state.segments.find((s) => s.regime === 'calm');
  const euphoria = state.segments.find((s) => s.regime === 'euphoria');
  if (!calm || !euphoria) return null;

  const countIn = (from: number, to: number) => state.trades.filter((t) => t.turn >= from && t.turn <= to).length;
  const calmTurns = calm.toTurn - calm.fromTurn + 1;
  const euphoriaTurns = euphoria.toTurn - euphoria.fromTurn + 1;
  const calmRate = countIn(calm.fromTurn, calm.toTurn) / calmTurns;
  const euphoriaRate = countIn(euphoria.fromTurn, euphoria.toTurn) / euphoriaTurns;

  const ratio = euphoriaRate / Math.max(calmRate, 0.05);
  return clamp(100 - clamp((ratio - 1) * 40, 0, 100), 0, 100);
}

function scoreExuberance(state: GameState): number | null {
  const hypeCheckIns = state.checkIns.filter(
    (c) => (c.emotion === 'joy' || c.emotion === 'anticipation') && c.intensity >= 4,
  );
  if (hypeCheckIns.length < 1) return null;

  const avgTradeSize = average(state.trades.map((t) => t.amount)) || 1;
  let oversized = 0;
  hypeCheckIns.forEach((c) => {
    const nearbyTrade = state.trades.find((t) => t.turn === c.turn || t.turn === c.turn + 1);
    if (nearbyTrade && nearbyTrade.amount > avgTradeSize * 1.3) oversized += 1;
  });
  return clamp(100 - (oversized / hypeCheckIns.length) * 100, 0, 100);
}

function scoreFamiliarity(state: GameState): number | null {
  const sectors = new Set(state.stocks.map((s) => s.company.sector));
  const diversification = clamp((sectors.size / state.stocks.length) * 100, 0, 100);

  const spentByStock: Record<string, number> = {};
  state.trades
    .filter((t) => t.side === 'buy')
    .forEach((t) => {
      spentByStock[t.stockId] = (spentByStock[t.stockId] || 0) + t.amount;
    });
  const total = Object.values(spentByStock).reduce((a, b) => a + b, 0);
  if (total === 0) return diversification;

  const maxShare = Math.max(...Object.values(spentByStock)) / total;
  const equalShare = 1 / state.stocks.length;
  const concentrationPenalty = clamp((maxShare - equalShare) * 150, 0, 60);

  return clamp(0.5 * diversification + 0.5 * (100 - concentrationPenalty * (100 / 60)), 0, 100);
}

function scorePatience(state: GameState): number | null {
  if (state.closedPositions.length < 1) return null;
  const avgHold = average(state.closedPositions.map((c) => c.holdingLength));
  return clamp((avgHold / (state.sessionLength.turns * 0.35)) * 100, 0, 100);
}

export function computeBiasScores(state: GameState): BiasScores {
  return {
    panicSelling: scorePanicSelling(state),
    fomo: scoreFomo(state),
    lossAversion: scoreLossAversion(state),
    sunkCost: scoreSunkCost(state),
    overconfidence: scoreOverconfidence(state),
    exuberance: scoreExuberance(state),
    familiarity: scoreFamiliarity(state),
    patience: scorePatience(state),
  };
}

export const EMOTIONS: { key: EmotionKey; icon: string; label: string }[] = [
  { key: 'fear', icon: '😨', label: 'Fear' },
  { key: 'anger', icon: '😠', label: 'Anger' },
  { key: 'joy', icon: '🎉', label: 'Joy' },
  { key: 'sadness', icon: '😢', label: 'Sadness' },
  { key: 'anticipation', icon: '⏳', label: 'Anticipation' },
  { key: 'surprise', icon: '😲', label: 'Surprise' },
];

export function computeEmotionWheel(checkIns: CheckIn[]): Record<EmotionKey, number> {
  const totals: Record<EmotionKey, number> = { fear: 0, anger: 0, joy: 0, sadness: 0, anticipation: 0, surprise: 0 };
  checkIns.forEach((c) => {
    totals[c.emotion] += c.intensity;
  });
  const n = checkIns.length || 1;
  const result = {} as Record<EmotionKey, number>;
  (Object.keys(totals) as EmotionKey[]).forEach((k) => {
    result[k] = Math.round((totals[k] / (n * 5)) * 100);
  });
  return result;
}

export interface ArchetypeBadge {
  icon: string;
  name: string;
  description: string;
}

const BADGE_BY_WEAKEST: Record<BiasKey, ArchetypeBadge> = {
  sunkCost: { icon: '🦉', name: 'The Ostrich', description: 'You added money to a position that was already down, hoping it would turn around.' },
  panicSelling: { icon: '😱', name: 'The Panic Seller', description: 'You bailed fastest right when things got scary.' },
  lossAversion: { icon: '🎒', name: 'The Bag Holder', description: 'You held onto losers much longer than winners.' },
  fomo: { icon: '🐑', name: 'The Herd Follower', description: 'You bought whatever was hot the moment it was already running.' },
  overconfidence: { icon: '🎲', name: 'The Gambler', description: 'You traded a lot more once things started going your way.' },
  exuberance: { icon: '🎢', name: 'The Hype Rider', description: 'Big feelings turned straight into bigger bets.' },
  familiarity: { icon: '🛍️', name: 'The Superfan', description: 'You leaned hard into the brands you already knew.' },
  patience: { icon: '🚪', name: 'The Early Exiter', description: 'You tended to close positions before a story had time to play out.' },
};

export function pickArchetypeBadge(scores: BiasScores): ArchetypeBadge {
  const withData = (Object.entries(scores) as [BiasKey, number | null][]).filter(([, v]) => v !== null) as [BiasKey, number][];
  if (withData.length === 0) {
    return { icon: '🎮', name: 'The Rookie', description: 'Not enough trades this round for a full read -- try another round!' };
  }
  withData.sort((a, b) => a[1] - b[1]);
  const [weakestKey, weakestVal] = withData[0];
  if (weakestVal >= 65) {
    return { icon: '🧭', name: 'The Steady Hand', description: 'No strong blind spots showed up this round -- balanced, deliberate decisions throughout.' };
  }
  return BADGE_BY_WEAKEST[weakestKey];
}

// Purely informational -- must never be read by any function above.
export interface SeasonSummary {
  finalValue: number;
  portfolioReturn: number;
  indexReturn: number;
  tradeCount: number;
}

export function computeSeasonSummary(state: GameState, portfolioValueFn: (s: GameState) => number): SeasonSummary {
  const finalValue = portfolioValueFn(state);
  return {
    finalValue,
    portfolioReturn: finalValue / state.startingCash - 1,
    indexReturn: state.indexValue / 1000 - 1,
    tradeCount: state.trades.length,
  };
}

export function currentRegimeLabelForTurn(state: GameState, turn: number) {
  return regimeForTurn(state.segments, turn);
}
