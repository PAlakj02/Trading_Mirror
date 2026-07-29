import { BETA_BY_TIER, COMPANY_POOL } from './companies';
import { generateRegimeSegments, regimeForTurn } from './regimes';
import { earningsDirection, earningsMessage, generateEarningsTurns, generateNewsSlots, regimeChangeMessage, rumorMessage } from './events';
import type { GameEvent } from './events';
import { pickScenario } from './scenarios';
import type { ScenarioDef } from './scenarios';
import type {
  Archetype,
  Company,
  GameState,
  Regime,
  SessionLength,
  Stock,
} from './types';
import { DEFAULT_STARTING_CASH } from './types';

export function clamp(x: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, x));
}

function randNormal(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const REGIME_ORDER: Regime[] = ['calm', 'euphoria', 'crash', 'bottom', 'recovery', 'rally'];

// Per-archetype drift (mu) and relative volatility shape across the six regimes.
// These are the "secret story arcs" a drafted stock can be assigned each session --
// tier (below) sets the absolute volatility scale; archetype shapes how it moves.
const ARCHETYPE_TABLE: Record<Archetype, { mu: number[]; sigShape: number[] }> = {
  steady: { mu: [0.004, 0.003, 0.002, 0.002, 0.004, 0.004], sigShape: [0.8, 0.9, 1.0, 0.9, 0.8, 0.8] },
  momentum: { mu: [0.005, 0.03, -0.09, -0.01, 0.01, 0.012], sigShape: [1.0, 1.6, 1.8, 1.3, 1.1, 1.1] },
  valueDip: { mu: [-0.008, -0.006, -0.015, 0, 0.015, 0.02], sigShape: [1.0, 1.1, 1.4, 1.2, 1.1, 1.1] },
  lateSurge: { mu: [-0.002, -0.002, -0.008, -0.003, 0.006, 0.045], sigShape: [0.9, 0.9, 1.1, 1.0, 1.0, 1.2] },
  volatileChop: { mu: [0, 0, 0, 0, 0, 0], sigShape: [1.6, 1.7, 1.7, 1.6, 1.5, 1.5] },
  fakeRecovery: { mu: [0.002, 0.004, -0.07, 0, -0.01, 0], sigShape: [1.0, 1.1, 1.6, 1.4, 1.1, 1.1] },
};

const ARCHETYPES: Archetype[] = ['steady', 'momentum', 'valueDip', 'lateSurge', 'volatileChop', 'fakeRecovery'];

const INDEX_REGIME: Record<Regime, { mean: number; vol: number }> = {
  calm: { mean: 0.006, vol: 0.008 },
  euphoria: { mean: 0.013, vol: 0.014 },
  crash: { mean: -0.07, vol: 0.03 },
  bottom: { mean: 0, vol: 0.025 },
  recovery: { mean: 0.012, vol: 0.015 },
  rally: { mean: 0.011, vol: 0.014 },
};

export function assignArchetypes(companies: Company[]): Archetype[] {
  const pool = shuffle(ARCHETYPES);
  return companies.map((_, i) => pool[i % pool.length]);
}

export function pickDraftPool(): Company[] {
  return COMPANY_POOL;
}

export function initGame(
  sessionLength: SessionLength,
  pickedCompanyIds: string[],
  startingCash: number = DEFAULT_STARTING_CASH,
  scenario: ScenarioDef = pickScenario(),
): GameState {
  const segments = generateRegimeSegments(sessionLength.turns, scenario.regimeShare);
  const companies = pickedCompanyIds
    .map((id) => COMPANY_POOL.find((c) => c.id === id))
    .filter((c): c is Company => Boolean(c));
  const archetypes = assignArchetypes(companies);

  const stocks: Stock[] = companies.map((company, i) => {
    const startPrice = Math.round((20 + Math.random() * 130) * 100) / 100;
    return {
      company,
      archetype: archetypes[i],
      price: startPrice,
      priceHistory: [startPrice],
      sentiment: 50,
      qty: 0,
      avgCost: 0,
      firstBuyTurn: null,
    };
  });

  const earningsTurns = generateEarningsTurns(sessionLength.turns);
  const stormSegment =
    scenario.mechanic.type === 'newsStorm' ? segments.find((s) => s.regime === scenario.mechanic.duringRegime) : undefined;
  const newsSlots = generateNewsSlots(
    sessionLength.turns,
    stocks.map((s) => s.company.id),
    earningsTurns,
    stormSegment
      ? { fromTurn: stormSegment.fromTurn, toTurn: stormSegment.toTurn, multiplier: scenario.mechanic.params.densityMultiplier }
      : undefined,
  );

  return {
    sessionLength,
    startingCash,
    scenario,
    segments,
    turn: 0,
    cash: startingCash,
    stocks,
    indexValue: 1000,
    indexHistory: [1000],
    volState: 'Calm',
    trades: [],
    closedPositions: [],
    checkIns: [],
    pendingCheckIn: null,
    finished: false,
    earningsTurns,
    newsSlots,
    turnEvents: [],
  };
}

export function portfolioValue(state: GameState): number {
  return state.cash + state.stocks.reduce((sum, s) => sum + s.qty * s.price, 0);
}

function regimeIndex(regime: Regime): number {
  return REGIME_ORDER.indexOf(regime);
}

/** True while a scenario's circuit-breaker trading halt is in effect -- the player can only watch. */
export function isTradingHalted(state: GameState): boolean {
  const { mechanic } = state.scenario;
  if (mechanic.type !== 'tradingHalt') return false;
  const segment = state.segments.find((s) => s.regime === mechanic.duringRegime);
  if (!segment) return false;
  const haltEnd = segment.fromTurn + (mechanic.params.haltDays ?? 1) - 1;
  return state.turn >= segment.fromTurn && state.turn <= haltEnd;
}

export function advanceTurn(state: GameState): GameState {
  const nextTurn = state.turn + 1;
  const regime = regimeForTurn(state.segments, nextTurn);
  const prevRegime = state.turn > 0 ? regimeForTurn(state.segments, state.turn) : regime;
  const { mean, vol } = state.scenario.regimeCalibration[regime] ?? INDEX_REGIME[regime];
  const indexReturn = mean + randNormal() * vol;
  const newIndex = state.indexValue * (1 + indexReturn);

  const recentIndexReturns = [...state.indexHistory.slice(-3), newIndex].map((v, i, arr) =>
    i === 0 ? 0 : v / arr[i - 1] - 1,
  );
  const stdev = Math.sqrt(
    recentIndexReturns.reduce((a, r) => a + r * r, 0) / Math.max(1, recentIndexReturns.length),
  );
  const volState: GameState['volState'] = stdev < 0.015 ? 'Calm' : stdev < 0.03 ? 'Normal' : 'Turbulent';

  const rIdx = regimeIndex(regime);
  const justEnteredBottomFromCrash = prevRegime === 'crash' && regime === 'bottom';

  const stocks = state.stocks.map((s) => {
    const table = ARCHETYPE_TABLE[s.archetype];
    const tier = BETA_BY_TIER[s.company.tier];
    let ret = tier.beta * indexReturn + table.mu[rIdx] + tier.sigma * table.sigShape[rIdx] * randNormal();

    // fakeRecovery archetype: a brief relief bounce right as the market exits the crash window.
    if (s.archetype === 'fakeRecovery' && justEnteredBottomFromCrash) ret += 0.05;

    const newPrice = Math.max(0.5, s.price * (1 + ret));
    const priceHistory = [...s.priceHistory, newPrice];

    const trail = priceHistory.length >= 4 ? priceHistory[priceHistory.length - 1] / priceHistory[priceHistory.length - 4] - 1 : 0;
    const sentiment = clamp(50 + trail * 400, 5, 95);

    return { ...s, price: newPrice, priceHistory, sentiment };
  });

  const turnEvents: GameEvent[] = [];
  const regimeChanged = regime !== prevRegime && state.turn > 0;
  if (regimeChanged) {
    turnEvents.push({ ...regimeChangeMessage(regime, regime === 'crash'), turn: nextTurn });
  }
  if (state.earningsTurns.includes(nextTurn)) {
    stocks.forEach((s) => {
      const dir = earningsDirection();
      const tone = dir === 'beat' ? 'good' : dir === 'miss' ? 'bad' : 'neutral';
      turnEvents.push({
        id: `earnings-${nextTurn}-${s.company.id}`,
        turn: nextTurn,
        kind: 'earnings',
        tone,
        message: earningsMessage(s.company.name, s.company.ticker, dir),
      });
    });
  }
  state.newsSlots
    .filter((n) => n.turn === nextTurn)
    .forEach((n) => {
      const stock = stocks.find((s) => s.company.id === n.stockId);
      if (!stock) return;
      const positive = Math.random() < 0.5;
      turnEvents.push({
        id: `news-${nextTurn}-${n.stockId}`,
        turn: nextTurn,
        kind: 'news',
        tone: positive ? 'good' : 'bad',
        message: rumorMessage(stock.company.name, positive, state.scenario.newsFlavor),
      });
    });

  return {
    ...state,
    turn: nextTurn,
    indexValue: newIndex,
    indexHistory: [...state.indexHistory, newIndex],
    volState,
    stocks,
    finished: nextTurn >= state.sessionLength.turns,
    turnEvents,
  };
}

export function buy(state: GameState, stockId: string, requestedQty: number): GameState {
  if (isTradingHalted(state)) return state;
  const idx = state.stocks.findIndex((s) => s.company.id === stockId);
  if (idx === -1) return state;
  const s = state.stocks[idx];

  // Clamp to what's actually affordable rather than silently rejecting the
  // whole trade -- "buy 50" with only enough cash for 30 should buy 30.
  const affordableQty = Math.floor(state.cash / s.price);
  const qty = Math.max(0, Math.min(Math.floor(requestedQty), affordableQty));
  if (qty <= 0) return state;

  const cost = s.price * qty;
  const newQty = s.qty + qty;
  const newAvgCost = (s.avgCost * s.qty + cost) / newQty;
  const updatedStock: Stock = {
    ...s,
    qty: newQty,
    avgCost: newAvgCost,
    firstBuyTurn: s.qty === 0 ? state.turn : s.firstBuyTurn,
  };

  const stocks = state.stocks.slice();
  stocks[idx] = updatedStock;

  return {
    ...state,
    stocks,
    cash: state.cash - cost,
    trades: [
      ...state.trades,
      {
        turn: state.turn,
        stockId,
        side: 'buy',
        qty,
        price: s.price,
        amount: cost,
        sentimentAtTrade: s.sentiment,
        regimeAtTrade: regimeForTurn(state.segments, state.turn),
      },
    ],
  };
}

export function sell(state: GameState, stockId: string, requestedQty: number): GameState {
  if (isTradingHalted(state)) return state;
  const idx = state.stocks.findIndex((s) => s.company.id === stockId);
  if (idx === -1) return state;
  const s = state.stocks[idx];

  // Clamp to what's actually held rather than silently rejecting the whole
  // trade -- "sell 20" when you only hold 5 should sell those 5, not nothing.
  const qty = Math.max(0, Math.min(Math.floor(requestedQty), s.qty));
  if (qty <= 0) return state;

  const proceeds = s.price * qty;
  const wasWinner = s.price > s.avgCost;
  const newQty = s.qty - qty;
  const updatedStock: Stock = {
    ...s,
    qty: newQty,
    avgCost: newQty === 0 ? 0 : s.avgCost,
    firstBuyTurn: newQty === 0 ? null : s.firstBuyTurn,
  };

  const stocks = state.stocks.slice();
  stocks[idx] = updatedStock;

  return {
    ...state,
    stocks,
    cash: state.cash + proceeds,
    trades: [
      ...state.trades,
      {
        turn: state.turn,
        stockId,
        side: 'sell',
        qty,
        price: s.price,
        amount: proceeds,
        sentimentAtTrade: s.sentiment,
        regimeAtTrade: regimeForTurn(state.segments, state.turn),
      },
    ],
    closedPositions: [
      ...state.closedPositions,
      {
        stockId,
        qty,
        entryTurn: s.firstBuyTurn ?? state.turn,
        exitTurn: state.turn,
        holdingLength: state.turn - (s.firstBuyTurn ?? state.turn),
        wasWinner,
        entryPrice: s.avgCost,
        exitPrice: s.price,
      },
    ],
  };
}
