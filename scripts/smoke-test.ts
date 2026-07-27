import { SESSION_LENGTHS } from '../src/engine/regimes';
import { generateCheckInTurns } from '../src/engine/regimes';
import { advanceTurn, buy, initGame, portfolioValue, sell } from '../src/engine/simulation';
import { computeBiasScores, computeEmotionWheel, computeSeasonSummary, pickArchetypeBadge, EMOTIONS } from '../src/engine/scoring';
import { COMPANY_POOL } from '../src/engine/companies';
import type { EmotionKey } from '../src/engine/types';

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function runOne(sessionId: string, style: 'active' | 'passive') {
  const sessionLength = SESSION_LENGTHS.find((s) => s.id === sessionId)!;
  const picks = shuffle(COMPANY_POOL.map((c) => c.id)).slice(0, sessionLength.draftSize);
  let game = initGame(sessionLength, picks);
  const checkInTurns = generateCheckInTurns(sessionLength.turns, sessionLength.checkInEvery, game.segments);

  while (!game.finished) {
    game.stocks.forEach((s) => {
      const roll = Math.random();
      if (style === 'active' && roll < 0.2 && game.cash > s.price * 3) {
        game = buy(game, s.company.id, Math.max(1, Math.floor((game.cash * 0.15) / s.price)));
      } else if (style === 'active' && roll > 0.85 && s.qty > 0) {
        game = sell(game, s.company.id, Math.max(1, Math.floor(s.qty * 0.5)));
      } else if (style === 'passive' && roll < 0.05 && game.cash > s.price * 3) {
        game = buy(game, s.company.id, 3);
      }
    });
    game = advanceTurn(game);
    if (checkInTurns.includes(game.turn)) {
      const emo = EMOTIONS[Math.floor(Math.random() * EMOTIONS.length)].key as EmotionKey;
      game = {
        ...game,
        checkIns: [...game.checkIns, { turn: game.turn, confidence: Math.floor(Math.random() * 100), emotion: emo, intensity: 1 + Math.floor(Math.random() * 5) }],
      };
    }
  }

  const scores = computeBiasScores(game);
  const wheel = computeEmotionWheel(game.checkIns);
  const badge = pickArchetypeBadge(scores);
  const summary = computeSeasonSummary(game, portfolioValue);

  const problems: string[] = [];
  Object.entries(scores).forEach(([k, v]) => {
    if (v !== null && (typeof v !== 'number' || Number.isNaN(v))) problems.push(`${k} invalid: ${v}`);
    if (typeof v === 'number' && (v < -0.001 || v > 100.001)) problems.push(`${k} out of range: ${v}`);
  });
  Object.entries(wheel).forEach(([k, v]) => {
    if (Number.isNaN(v)) problems.push(`wheel.${k} NaN`);
  });
  if (Number.isNaN(summary.finalValue)) problems.push('finalValue NaN');
  if (!badge.name) problems.push('badge missing');

  console.log(
    `[${sessionId}/${style}] trades=${summary.tradeCount} finalValue=${Math.round(summary.finalValue)} badge="${badge.name}" scores=${JSON.stringify(
      Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, v === null ? null : Math.round(v)])),
    )}`,
  );
  if (problems.length) {
    console.log('  PROBLEMS:', problems);
  }
  return problems.length === 0;
}

let allOk = true;
for (const session of SESSION_LENGTHS) {
  for (const style of ['active', 'passive'] as const) {
    for (let i = 0; i < 3; i++) {
      allOk = runOne(session.id, style) && allOk;
    }
  }
}
console.log(allOk ? 'ALL_RUNS_PASSED' : 'SOME_RUNS_FAILED');
process.exit(allOk ? 0 : 1);
