import { SESSION_LENGTHS } from '../src/engine/regimes';
import { buy, initGame, sell, portfolioValue } from '../src/engine/simulation';
import { computeSeasonSummary } from '../src/engine/scoring';
import { COMPANY_POOL } from '../src/engine/companies';

const sessionLength = SESSION_LENGTHS[0];
const picks = COMPANY_POOL.slice(0, sessionLength.draftSize).map((c) => c.id);

// Custom starting cash instead of the fixed $10,000
let game = initGame(sessionLength, picks, 2500);
console.assert(game.cash === 2500, 'starting cash should be configurable, got ' + game.cash);

const stockId = game.stocks[0].company.id;
const price = game.stocks[0].price;

// Buy MORE than affordable -- should clamp to max affordable, not no-op
game = buy(game, stockId, 999999);
const boughtQty = game.stocks[0].qty;
console.assert(boughtQty > 0, 'buy should have purchased a clamped amount, got qty=' + boughtQty);
console.assert(game.cash >= 0, 'cash should never go negative, got ' + game.cash);
console.log('BUY CLAMP OK: requested 999999, bought', boughtQty, 'remaining cash', game.cash.toFixed(2));

// Sell MORE than held -- should clamp to full holding, not silently do nothing
const beforeQty = game.stocks[0].qty;
game = sell(game, stockId, beforeQty + 500);
const afterQty = game.stocks[0].qty;
console.assert(afterQty === 0, 'selling more than held should sell everything, got qty=' + afterQty);
console.log('SELL CLAMP OK: held', beforeQty, '-> sold all, now holding', afterQty);

// Season summary should use the CONFIGURED starting cash, not a hardcoded 10000
const summary = computeSeasonSummary(game, portfolioValue);
const expectedReturn = portfolioValue(game) / 2500 - 1;
console.assert(Math.abs(summary.portfolioReturn - expectedReturn) < 1e-9, 'return should be computed against configured starting cash');
console.log('SEASON SUMMARY OK: portfolioReturn uses configured $2500 base, value =', (summary.portfolioReturn * 100).toFixed(2) + '%');

console.log('ALL_CLAMP_TESTS_PASSED');
