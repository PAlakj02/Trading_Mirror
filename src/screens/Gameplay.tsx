import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { regimeForTurn } from '../engine/regimes';
import { MISSION_COPY } from '../engine/missionCopy';
import { isTradingHalted, portfolioValue } from '../engine/simulation';
import { computeObjectives, type Objective } from '../engine/objectives';
import { computeLiveAchievements } from '../engine/liveAchievements';
import { pickBehavioralPrompt, type BehavioralPrompt } from '../engine/behavioralPrompts';
import { COMPANY_INFO } from '../engine/companyInfo';
import { clockAt, clockShort, isHourly, sessionLengthLabel } from '../engine/marketClock';
import { useGame } from '../state/GameContext';
import { CountdownRing } from '../components/CountdownRing';
import { CompanyLogo } from '../components/CompanyLogo';
import { CheckInModal } from './CheckInModal';
import { PauseOverlay } from './PauseOverlay';
import type { GameState, Regime, Sector, Stock } from '../engine/types';

// Minimal Play screen (branch play-ui/minimal): the one-window layout from the
// gamified version, restyled in the site's original editorial palette with a
// clear hierarchy -- the HUD numbers, the company + price, Buy/Sell and the
// Start / Next day button are the loud elements; everything else is quiet.

const HYPE_LINES = [
  "Someone just turned $500 into $5,000 overnight. Are you missing this?",
  'A trader in the group chat says they "figured out the pattern." Everyone believes them.',
  "It's up again. It's always up. Why would you sell?",
];

const FOCUS: Record<Regime, string> = {
  calm: 'Build a position',
  euphoria: 'Stay disciplined',
  crash: 'Protect your capital',
  bottom: 'Avoid getting whipsawed',
  recovery: 'Hold your conviction',
  rally: 'Secure your gains',
};

const VOL_CHIP: Record<GameState['volState'], { label: string; cls: string }> = {
  Calm: { label: 'Low volatility', cls: 'bg-good-dim text-good' },
  Normal: { label: 'Normal volatility', cls: 'bg-warn-dim text-warn' },
  Turbulent: { label: 'High volatility', cls: 'bg-bad-dim text-bad' },
};

const SECTOR_NAME: Record<Sector, string> = {
  Tech: 'Technology',
  Retail: 'Retail',
  'Food & Bev': 'Food & Beverage',
  Auto: 'Auto',
  Entertainment: 'Entertainment',
  Finance: 'Finance',
};

interface LogEntry {
  id: string;
  turn: number;
  icon: string;
  message: string;
  kind: 'trade' | 'news' | 'earnings' | 'regime';
}

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
const signedMoney = (n: number) => `${n < 0 ? '−' : n > 0 ? '+' : ''}$${Math.abs(Math.round(n)).toLocaleString()}`;

/** % move since the opening bell (the whole game is one trading session). */
function dayChange(stock: Stock): number {
  const h = stock.priceHistory;
  return h.length > 1 ? (h[h.length - 1] / h[0] - 1) * 100 : 0;
}

/** Direction of the latest tick, drives the green/red price flash. */
function lastMoveUp(stock: Stock): boolean {
  const h = stock.priceHistory;
  return h.length < 2 || h[h.length - 1] >= h[h.length - 2];
}

const card = 'bg-surface border border-border rounded-xl';
const num = 'lining-nums tabular-nums';

// ---------- chart ----------

/** Line chart with a price axis and day axis that fills its parent box. */
function PriceChart({ values, up, totalDays, halted }: { values: number[]; up: boolean; totalDays: number; halted?: boolean }) {
  const empty = values.length < 2;
  const last = values[values.length - 1] ?? 0;
  const lo = empty ? last * 0.97 : Math.min(...values);
  const hi = empty ? last * 1.02 : Math.max(...values);
  const span = hi - lo || hi * 0.02 || 1;
  const min = lo - span * 0.1;
  const max = hi + span * 0.1;
  const range = max - min;
  const decimals = range >= 5 ? 0 : 2;
  const ticks = Array.from({ length: 4 }, (_, i) => max - (range * i) / 3);
  // keep 7% breathing room top and bottom so edge labels never clip
  const y = (v: number) => 7 + (1 - (v - min) / range) * 86;

  const slots = Math.max(totalDays, values.length - 1);
  const points = empty ? [] : values.map((v, i) => [(i / slots) * 100, y(v)] as const);
  const line = points.map(([px, py]) => `${px},${py}`).join(' ');
  const color = up ? 'var(--color-good)' : 'var(--color-bad)';

  // x axis: one label per day, thinned out on long seasons
  const xCount = slots + 1;
  const step = Math.max(1, Math.ceil(xCount / 8));
  const xLabels = Array.from({ length: xCount }, (_, i) => i).filter((i) => i % step === 0 || i === xCount - 1);

  return (
    <div className="h-full grid grid-cols-[auto_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] gap-x-2 gap-y-1">
      <div className="relative w-9 sm:w-11">
        {ticks.map((t) => (
          <span key={t} className={`absolute right-0 -translate-y-1/2 text-[10px] sm:text-[11px] text-muted ${num}`} style={{ top: `${y(t)}%` }}>
            ${t.toFixed(decimals)}
          </span>
        ))}
      </div>
      <div className="relative border border-border rounded-md bg-surface">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible">
          {ticks.map((t) => (
            <line key={t} x1={0} x2={100} y1={y(t)} y2={y(t)} stroke="var(--color-border)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          ))}
          {!empty && (
            <>
              <polygon points={`0,100 ${line} ${points.length ? points[points.length - 1][0] : 100},100`} fill={color} fillOpacity={0.07} />
              <polyline points={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </>
          )}
        </svg>
        {!empty && (
          <span
            className="absolute w-2.5 h-2.5 rounded-full ring-2 ring-surface"
            style={{ left: `${points[points.length - 1][0]}%`, top: `${points[points.length - 1][1]}%`, transform: 'translate(-50%, -50%)', background: color }}
          />
        )}
        {halted && (
          <div className="absolute inset-0 z-10 rounded-md bg-bad-dim/95 flex flex-col items-center justify-center text-center p-3">
            <div className="font-heading font-bold text-xl text-bad">Trading halted</div>
            <div className="text-sm text-bad/80">Circuit breakers are on. Watch and wait.</div>
          </div>
        )}
        {empty && (
          <div className="absolute inset-0 flex items-center justify-center px-4 text-center font-heading italic text-lg sm:text-2xl text-ink/80">
            Market opens when you start
          </div>
        )}
      </div>
      <div />
      <div className="relative h-4">
        {xLabels.map((i) => (
          <span
            key={i}
            className={`absolute text-[10px] sm:text-[11px] text-muted whitespace-nowrap ${num} ${
              i === 0 ? '' : i === xCount - 1 ? '-translate-x-full' : '-translate-x-1/2 hidden sm:inline'
            }`}
            style={{ left: `${(i / Math.max(1, xCount - 1)) * 100}%` }}
          >
            {i === 0 || i === xCount - 1 || totalDays > 7 ? clockAt(i, totalDays) : clockShort(i, totalDays)}
          </span>
        ))}
      </div>
    </div>
  );
}

function DaySegments({ turn, total }: { turn: number; total: number }) {
  return (
    <div className="flex gap-1 w-full" aria-label={`${clockAt(turn, total)}, step ${turn} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`flex-1 h-2.5 rounded-[3px] border transition-colors duration-300 ${
            i < turn ? 'bg-primary border-primary' : 'border-primary/50'
          } ${i === turn - 1 ? 'anim-pop' : ''}`}
        />
      ))}
    </div>
  );
}

// ---------- HUD ----------

function Hud({
  game,
  objectives,
  onToggleQuests,
  onPause,
}: {
  game: GameState;
  objectives: Objective[];
  onToggleQuests: () => void;
  onPause: () => void;
}) {
  const pv = portfolioValue(game);
  const pnl = pv - game.startingCash;
  const pnlPct = (pnl / game.startingCash) * 100;
  const tone = pnl > 0.5 ? 'text-good' : pnl < -0.5 ? 'text-bad' : 'text-ink';
  const done = objectives.filter((o) => o.done).length;
  const total = game.sessionLength.turns;

  const stat = (label: string, value: React.ReactNode, key?: string, extra = '') => (
    <div className="min-w-0">
      <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.08em] text-muted font-semibold">{label}</div>
      <div key={key} className={`anim-pop font-heading font-bold text-lg sm:text-2xl leading-tight truncate ${num} ${extra}`}>
        {value}
      </div>
    </div>
  );

  const controls = (
    <div className="flex items-center gap-2 flex-none">
      <button
        onClick={onToggleQuests}
        className="flex items-center gap-1.5 rounded-lg border border-border bg-surface-2/60 hover:bg-surface-2 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold transition-colors"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
        </svg>
        <span className={num}>
          {done}/{objectives.length}
        </span>
        <span className="hidden sm:inline">Objectives</span>
      </button>
      <button
        onClick={onPause}
        disabled={!!game.pendingCheckIn}
        aria-label="Pause game"
        className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg border border-border bg-surface hover:bg-surface-2 flex items-center justify-center disabled:opacity-40 transition-colors"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
          <rect x="6" y="5" width="4" height="14" rx="1" />
          <rect x="14" y="5" width="4" height="14" rx="1" />
        </svg>
      </button>
    </div>
  );

  return (
    <div className={`${card} flex-none px-3 py-2.5 sm:px-5 sm:py-3`}>
      {/* desktop: one row, Day | Cash | Portfolio | Return | controls */}
      <div className="hidden lg:flex items-center gap-6">
        <div className="flex items-center gap-4 min-w-[300px] flex-[1.5]">
          {stat('Market time', clockAt(game.turn, total), `turn-${game.turn}`, 'whitespace-nowrap')}
          <div className="flex-1 pt-4">
            <DaySegments turn={game.turn} total={total} />
          </div>
        </div>
        <span className="w-px self-stretch bg-border" />
        <div className="flex-1">{stat('Cash', money(game.cash), `cash-${game.trades.length}`)}</div>
        <span className="w-px self-stretch bg-border" />
        <div className="flex-1">{stat('Portfolio', money(pv), `pv-${game.turn}-${game.trades.length}`)}</div>
        <span className="w-px self-stretch bg-border" />
        <div className="flex-1">
          {stat(
            'Return',
            <>
              {signedMoney(pnl)} <span className="text-base font-semibold">({pnlPct >= 0 ? '' : '−'}{Math.abs(pnlPct).toFixed(1)}%)</span>
            </>,
            `ret-${game.turn}-${game.trades.length}`,
            tone,
          )}
        </div>
        <span className="w-px self-stretch bg-border" />
        {controls}
      </div>

      {/* phones / tablets: day row, then the three money stats */}
      <div className="lg:hidden flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <span className={`text-xs font-semibold whitespace-nowrap ${num}`}>
            {clockAt(game.turn, total)}
          </span>
          <div className="flex-1">
            <DaySegments turn={game.turn} total={total} />
          </div>
          {controls}
        </div>
        <div className="grid grid-cols-3 gap-3 border-t border-border pt-2">
          {stat('Cash', money(game.cash), `mcash-${game.trades.length}`)}
          {stat('Portfolio', money(pv), `mpv-${game.turn}-${game.trades.length}`)}
          {stat('Return', signedMoney(pnl), `mret-${game.turn}-${game.trades.length}`, tone)}
        </div>
      </div>
    </div>
  );
}

// ---------- trading card ----------

function TradeDock({
  stock,
  cash,
  disabled,
  onBuy,
  onSell,
}: {
  stock: Stock;
  cash: number;
  disabled: boolean;
  onBuy: (qty: number) => void;
  onSell: (qty: number) => void;
}) {
  const affordable = Math.floor(cash / stock.price);
  const [qty, setQty] = useState(1);

  // fresh quantity whenever the player flips to another company
  useEffect(() => setQty(1), [stock.company.id]);

  const clamp = (n: number) => Math.max(1, Math.min(9999, Math.floor(n) || 1));
  const canBuy = !disabled && qty >= 1 && qty <= affordable;
  const canSell = !disabled && qty >= 1 && qty <= stock.qty;
  const presets = [
    { label: '5', value: 5 },
    { label: '10', value: 10 },
    { label: 'Max', value: Math.max(1, affordable > 0 ? affordable : stock.qty) },
  ];
  const chip = 'h-8 sm:h-9 px-3 sm:px-4 rounded-lg border text-xs sm:text-sm font-semibold transition-colors disabled:opacity-40';

  return (
    <div className="flex-none border-t border-border pt-2.5 sm:pt-3 mt-1">
      <div className="flex items-center gap-2 sm:gap-3 mb-2.5 sm:mb-3">
        <span className="hidden sm:inline text-sm text-muted">Shares</span>
        <div className="flex items-stretch rounded-lg border border-border overflow-hidden h-8 sm:h-9 flex-none">
          <button disabled={disabled} onClick={() => setQty((q) => clamp(q - 1))} className="w-8 sm:w-10 bg-surface-2/60 hover:bg-surface-2 text-lg leading-none disabled:opacity-40" aria-label="Fewer shares">
            −
          </button>
          <input
            type="number"
            min={1}
            value={qty}
            disabled={disabled}
            onChange={(e) => setQty(clamp(Number(e.target.value)))}
            className={`w-12 sm:w-16 text-center font-heading font-bold text-base sm:text-lg bg-surface outline-none border-x border-border ${num}`}
            aria-label="Number of shares"
          />
          <button disabled={disabled} onClick={() => setQty((q) => clamp(q + 1))} className="w-8 sm:w-10 bg-surface-2/60 hover:bg-surface-2 text-lg leading-none disabled:opacity-40" aria-label="More shares">
            +
          </button>
        </div>
        <span className="hidden sm:block w-px h-6 bg-border" />
        <div className="flex gap-1.5">
          {presets.map((p) => (
            <button
              key={p.label}
              disabled={disabled}
              onClick={() => setQty(p.value)}
              className={`${chip} ${qty === p.value ? 'border-primary bg-primary-dim text-primary' : 'border-border bg-surface hover:bg-surface-2'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="ml-auto text-right">
          <span className="hidden md:inline text-sm text-muted mr-2">Order estimate</span>
          <span className={`font-heading font-bold text-base sm:text-xl ${num}`}>${(qty * stock.price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <button
          disabled={!canBuy}
          onClick={() => onBuy(qty)}
          className="rounded-lg bg-good text-white font-heading font-bold text-base sm:text-xl py-2.5 sm:py-3 shadow-sm hover:brightness-110 active:translate-y-px transition disabled:bg-good/35 disabled:shadow-none disabled:cursor-not-allowed"
        >
          {affordable > 0 ? `Buy ${qty} share${qty === 1 ? '' : 's'}` : 'Not enough cash'}
        </button>
        <button
          disabled={!canSell}
          onClick={() => onSell(qty)}
          className="rounded-lg bg-bad text-white font-heading font-bold text-base sm:text-xl py-2.5 sm:py-3 shadow-sm hover:brightness-110 active:translate-y-px transition disabled:bg-bad-dim disabled:text-bad/45 disabled:shadow-none disabled:cursor-not-allowed"
        >
          {stock.qty > 0 ? `Sell ${qty} share${qty === 1 ? '' : 's'}` : 'Sell shares'}
        </button>
      </div>
    </div>
  );
}

function CompanyPanel({
  game,
  index,
  direction,
  onSelect,
  onStep,
  onBuy,
  onSell,
  disabled,
  halted,
  className = '',
}: {
  className?: string;
  game: GameState;
  index: number;
  direction: 1 | -1;
  onSelect: (i: number) => void;
  onStep: (delta: 1 | -1) => void;
  onBuy: (stock: Stock, qty: number) => void;
  onSell: (stock: Stock, qty: number) => void;
  disabled: boolean;
  halted: boolean;
}) {
  const stock = game.stocks[index];
  const { company } = stock;
  const info = COMPANY_INFO[company.id];
  const chg = dayChange(stock);
  const up = chg >= 0;
  const tickUp = lastMoveUp(stock);
  const posPnl = stock.qty > 0 ? (stock.price - stock.avgCost) * stock.qty : null;

  const handleDragEnd = (_: unknown, i: PanInfo) => {
    if (i.offset.x < -60) onStep(1);
    else if (i.offset.x > 60) onStep(-1);
  };

  return (
    <div className={`${card} min-h-0 flex flex-col overflow-hidden p-3 sm:p-5 ${className}`}>
      {/* company tabs */}
      <div className="flex-none flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {game.stocks.map((s, i) => {
          const active = i === index;
          return (
            <button
              key={s.company.id}
              onClick={() => onSelect(i)}
              aria-pressed={active}
              className={`flex-none flex items-center gap-2 rounded-lg border pl-1.5 pr-3 sm:pr-4 py-1 sm:py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                active ? 'bg-primary border-primary text-white' : 'bg-surface border-border hover:bg-surface-2'
              }`}
            >
              <CompanyLogo company={s.company} size={24} className="rounded-md" />
              {s.company.ticker}
              {s.qty > 0 && <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-white' : 'bg-primary'}`} title="You own this" />}
            </button>
          );
        })}
      </div>

      <div className="relative flex-1 min-h-0 overflow-hidden mt-2 sm:mt-3">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={company.id}
            custom={direction}
            variants={{
              enter: (d: number) => ({ x: d * 40, opacity: 0 }),
              center: { x: 0, opacity: 1 },
              exit: (d: number) => ({ x: d * -40, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2, ease: 'easeOut' }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            className="absolute inset-0 flex flex-col gap-2 sm:gap-3 touch-pan-y select-none"
          >
            {/* name + price */}
            <div className="flex-none flex items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs sm:text-sm text-muted max-lg:[@media(max-height:700px)]:hidden">
                  {company.ticker} · {SECTOR_NAME[company.sector]}
                </div>
                <h2 className="font-heading font-bold text-2xl sm:text-4xl leading-tight truncate">{company.name}</h2>
              </div>
              <div className="flex items-baseline gap-2 sm:gap-4 flex-none">
                <span
                  key={`px-${company.id}-${game.turn}`}
                  className={`font-heading font-bold text-2xl sm:text-4xl leading-none rounded px-1 ${num} ${game.turn > 0 ? (tickUp ? 'anim-flash-good' : 'anim-flash-bad') : ''}`}
                >
                  ${stock.price.toFixed(2)}
                </span>
                <span className={`text-xs sm:text-sm font-semibold whitespace-nowrap ${num} ${chg > 0 ? 'text-good' : chg < 0 ? 'text-bad' : 'text-muted'}`}>
                  {chg > 0 ? '+' : chg < 0 ? '−' : ''}
                  {Math.abs(chg).toFixed(2)}% today
                </span>
              </div>
            </div>

            {/* chart + about */}
            <div className="flex-1 min-h-0 grid grid-rows-[minmax(0,1fr)_auto] lg:grid-rows-1 lg:grid-cols-[minmax(0,1fr)_minmax(200px,250px)] gap-2 sm:gap-3">
              <div className="relative min-h-[90px]">
                <PriceChart values={stock.priceHistory} up={up} totalDays={game.sessionLength.turns} halted={halted} />
              </div>

              <div className="rounded-lg border border-border p-2.5 sm:p-4 flex flex-col min-h-0 overflow-hidden max-lg:[@media(max-height:700px)]:hidden">
                <h3 className="hidden lg:block [@media(max-height:780px)]:!hidden font-heading font-bold text-xl mb-2">About {company.name}</h3>
                {info && (
                  <p className="text-xs sm:text-sm leading-relaxed text-ink/80 line-clamp-2 lg:line-clamp-4 lg:[@media(min-height:860px)]:line-clamp-none">{info.about}</p>
                )}
                <div className={`mt-2 lg:mt-auto pt-2 lg:pt-3 border-t border-border text-xs sm:text-sm text-ink/80 ${num}`}>
                  <span className="font-semibold text-ink">Risk: {company.tier}/5</span>
                  <span className="text-muted"> · </span>
                  {stock.qty > 0 ? (
                    <>
                      {stock.qty} share{stock.qty === 1 ? '' : 's'} owned
                      <span className="text-muted"> · </span>
                      <span className={posPnl! >= 0 ? 'text-good font-semibold' : 'text-bad font-semibold'}>{signedMoney(posPnl!)}</span>
                    </>
                  ) : (
                    '0 shares owned'
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <TradeDock stock={stock} cash={game.cash} disabled={disabled} onBuy={(q) => onBuy(stock, q)} onSell={(q) => onSell(stock, q)} />
    </div>
  );
}

// ---------- right rail ----------

function NextDayButton({ game, disabled, onNext }: { game: GameState; disabled: boolean; onNext: () => void }) {
  const isStart = game.turn === 0;
  const total = game.sessionLength.turns;
  const isLast = game.turn === total - 1;
  const title = isStart ? 'Start simulation' : isLast ? 'Close the market' : isHourly(total) ? 'Next hour' : 'Next update';
  const sub = isStart
    ? `${sessionLengthLabel(total)} · ${money(game.startingCash)} virtual cash`
    : isLast
      ? 'Ring the 4:00 PM closing bell and see your results'
      : `Advance the clock to ${clockAt(game.turn + 1, total)}`;
  return (
    <button
      onClick={onNext}
      disabled={disabled}
      className="flex-none w-full rounded-xl bg-primary text-white text-left px-4 sm:px-6 py-3 sm:py-4 [@media(max-height:780px)]:py-2.5 shadow-[0_6px_18px_-8px_rgba(47,90,130,0.6)] hover:brightness-110 active:translate-y-px transition disabled:opacity-50 disabled:cursor-not-allowed group"
    >
      <span className="flex items-center gap-3 font-heading font-bold text-xl sm:text-3xl [@media(max-height:780px)]:sm:text-2xl leading-tight">
        {title}
        <span className="transition-transform group-hover:translate-x-1">→</span>
      </span>
      <span className={`block text-xs sm:text-sm text-white/80 mt-0.5 max-lg:[@media(max-height:700px)]:hidden ${num}`}>{sub}</span>
    </button>
  );
}

function MarketPulse({
  game,
  regime,
  mission,
  newsStorm,
  hypeOn,
  className = 'shrink-0',
  full = false,
}: {
  className?: string;
  full?: boolean;
  game: GameState;
  regime: Regime;
  mission: { emoji: string; title: string; narrative: string[] };
  newsStorm: boolean;
  hypeOn: boolean;
}) {
  const vol = VOL_CHIP[game.volState];
  return (
    <div className={`${card} ${className} px-4 py-3`}>
      <h3 className="font-heading font-bold text-lg">Market pulse</h3>
      <div key={`m-${regime}`} className="anim-fade-up flex items-center gap-2 mt-0.5">
        <span className="text-xl">{mission.emoji}</span>
        <span className={`font-heading font-bold text-xl leading-tight ${full ? '' : 'truncate'}`}>{mission.title.replace('Mission: ', '')}</span>
        <span className={`ml-auto flex-none rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${vol.cls}`}>{vol.label}</span>
      </div>
      {full ? (
        <p className="text-sm text-ink/75 leading-snug mt-1.5">{mission.narrative.join(' ')}</p>
      ) : (
        <p className="text-xs sm:text-sm text-ink/75 leading-snug mt-1 line-clamp-2 lg:[@media(max-height:760px)]:hidden">
          {mission.narrative[0]} {mission.narrative[mission.narrative.length - 1]}
        </p>
      )}
      <div className="mt-2 pt-2 border-t border-border text-sm flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>
          <span className="font-semibold text-good">Focus:</span> {FOCUS[regime]}
        </span>
        {newsStorm && <span className="rounded-full bg-bad-dim text-bad px-2 py-0.5 text-[11px] font-semibold">Alert storm</span>}
        {hypeOn && <span className="rounded-full bg-warn-dim text-warn px-2 py-0.5 text-[11px] font-semibold">Hype rising</span>}
      </div>
    </div>
  );
}

function Watchlist({
  game,
  activeIndex,
  onSelect,
  className = 'shrink min-h-[110px]',
}: {
  game: GameState;
  activeIndex: number;
  onSelect: (i: number) => void;
  className?: string;
}) {
  return (
    <div className={`${card} ${className} px-4 py-3 flex flex-col overflow-hidden`}>
      <div className="flex-none flex items-baseline justify-between mb-1">
        <h3 className="font-heading font-bold text-lg">Watchlist</h3>
        <span className="text-xs text-muted">{game.stocks.filter((s) => s.qty > 0).length} owned</span>
      </div>
      <div className="flex flex-col min-h-0 overflow-y-auto divide-y divide-border">
        {game.stocks.map((s, i) => {
          const c = dayChange(s);
          return (
            <button
              key={s.company.id}
              onClick={() => onSelect(i)}
              className={`flex items-center gap-3 py-1.5 px-1 -mx-1 rounded text-left transition-colors ${i === activeIndex ? 'bg-primary-dim' : 'hover:bg-surface-2/60'}`}
            >
              <CompanyLogo company={s.company} size={22} className="rounded bg-transparent" />
              <div className="min-w-0 flex-1">
                <div className="text-sm truncate">{s.company.name}</div>
                {s.qty > 0 && <div className={`text-[11px] text-muted ${num}`}>{s.qty} share{s.qty === 1 ? '' : 's'}</div>}
              </div>
              <div className={`text-right ${num}`}>
                <div className="text-sm">${s.price.toFixed(2)}</div>
                {game.turn > 0 && (
                  <div className={`text-[11px] font-semibold ${c > 0 ? 'text-good' : c < 0 ? 'text-bad' : 'text-muted'}`}>
                    {c > 0 ? '+' : c < 0 ? '−' : ''}
                    {Math.abs(c).toFixed(1)}%
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StreetFeed({ log, total, className = '' }: { log: LogEntry[]; total: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [log.length]);

  return (
    <div className={`${card} ${className} px-4 py-3 flex flex-col overflow-hidden`}>
      <div className="flex-none flex items-center gap-2 mb-1">
        <span className="w-2 h-2 rounded-full bg-bad anim-halt-pulse" />
        <h3 className="font-heading font-bold text-lg">Street feed</h3>
        <span className="ml-auto text-[11px] font-semibold tracking-[0.08em] text-muted">LIVE</span>
      </div>
      <div ref={ref} className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-1.5 text-sm leading-snug">
        {log.length === 0 && <p className="text-muted">Headlines appear when the market opens.</p>}
        {log.map((e) => (
          <p key={e.id} className="anim-fade-up">
            <span className={`text-[11px] text-muted mr-1.5 whitespace-nowrap ${num}`}>{clockAt(e.turn, total)}</span>
            <span className={e.kind === 'trade' ? 'text-ink' : 'text-ink/80'}>{e.message.replace(/^BREAKING\n/, '').split('\n').join(' ')}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

// ---------- bottom news bar ----------

interface NewsItem {
  id: string;
  turn: number;
  tone: 'good' | 'bad' | 'neutral';
  category: string;
  message: string;
}

const NEWS_TONE: Record<NewsItem['tone'], string> = { good: 'text-good', bad: 'text-bad', neutral: 'text-ink' };

const SLIDE_MS = 4500;

/** Every notification lands in this bar instead of popping over the game: it
 *  jumps to the first unread headline, auto-advances through the new ones,
 *  and keeps the session's history one tap away with the arrows. */
function NewsBar({ items, mission }: { items: NewsItem[]; mission: { title: string } }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const seen = useRef(0);

  useEffect(() => {
    if (items.length > seen.current) setIndex(seen.current);
    seen.current = items.length;
  }, [items.length]);

  const hasNext = index < items.length - 1;

  useEffect(() => {
    if (!hasNext || hovered) return;
    const t = setTimeout(() => setIndex((i) => Math.min(i + 1, items.length - 1)), SLIDE_MS);
    return () => clearTimeout(t);
  }, [index, hasNext, hovered, items.length]);

  const item = items[index];
  const unread = items.length - 1 - index;
  const arrow = 'w-8 h-8 sm:w-10 sm:h-9 rounded-lg border border-border bg-surface hover:bg-surface-2 flex items-center justify-center disabled:opacity-35 transition-colors';

  return (
    <div
      className={`${card} flex-none flex items-center gap-2 sm:gap-4 px-2 sm:px-3 h-[52px] sm:h-[60px] relative overflow-hidden`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="region"
      aria-label="Market news"
      aria-live="polite"
    >
      <span className="flex-none flex items-center gap-1.5 sm:gap-2 rounded-lg bg-primary text-white px-2 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-sm font-semibold tracking-[0.06em]">
        <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#f07a7a] anim-halt-pulse" />
        LIVE NEWS
      </span>
      <span className="hidden sm:block w-px h-8 bg-border" />

      <div className="relative flex-1 min-w-0 h-full">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={item?.id ?? 'empty'}
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '-100%', opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="absolute inset-0 flex items-center"
          >
            <p className="text-xs sm:text-[15px] leading-snug line-clamp-2 min-w-0">
              {item ? (
                <>
                  <span className={`font-heading font-bold text-sm sm:text-xl mr-1.5 ${NEWS_TONE[item.tone]}`}>{item.category}</span>
                  <span className="text-muted mr-1.5">·</span>
                  {item.message}
                </>
              ) : (
                <>
                  <span className="font-heading font-bold text-sm sm:text-xl mr-1.5">{mission.title.replace('Mission: ', '')}</span>
                  <span className="text-muted mr-1.5">·</span>
                  The market opens when you start the simulation.
                </>
              )}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex-none flex items-center gap-1.5 sm:gap-2">
        {unread > 0 && <span className={`hidden sm:inline rounded-full bg-primary-dim text-primary px-2.5 py-0.5 text-xs font-semibold ${num}`}>+{unread} new</span>}
        {items.length > 0 && <span className={`hidden md:inline text-xs text-muted mr-1 ${num}`}>{index + 1}/{items.length}</span>}
        <button onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index <= 0} aria-label="Previous headline" className={arrow}>
          ‹
        </button>
        <button onClick={() => setIndex((i) => Math.min(items.length - 1, i + 1))} disabled={!hasNext} aria-label="Next headline" className={arrow}>
          ›
        </button>
      </div>

      {hasNext && !hovered && (
        <motion.span
          key={`timer-${index}`}
          className="absolute left-0 bottom-0 h-[2px] bg-primary/60"
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: SLIDE_MS / 1000, ease: 'linear' }}
        />
      )}
    </div>
  );
}

// ---------- overlays laid out in-page ----------

function ObjectivesPanel({ objectives, justCompleted, onClose }: { objectives: Objective[]; justCompleted: Set<string>; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40" onClick={onClose}>
      <div
        className={`${card} shadow-lg absolute right-3 sm:right-6 top-[9rem] lg:top-[9.5rem] w-[min(340px,calc(100vw-1.5rem))] p-4 anim-modal-in`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-heading font-bold text-lg">Objectives</h3>
          <button onClick={onClose} className="text-xl leading-none px-1 text-muted hover:text-ink" aria-label="Close objectives">
            ×
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {objectives.map((o) => (
            <div key={o.id} className={`flex items-center gap-2.5 text-sm ${justCompleted.has(o.id) ? 'anim-pop' : ''}`}>
              <span
                className={`flex-none w-5 h-5 rounded-full border flex items-center justify-center text-[10px] font-bold ${
                  o.done ? 'bg-good border-good text-white' : 'border-border'
                }`}
              >
                {o.done ? '✓' : ''}
              </span>
              <span className={o.done ? 'text-ink' : 'text-muted'}>{o.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Behavioural "gut check": always laid out inside the page, never floating over the game. */
function DecisionCard({ prompt, onChoose, compact }: { prompt: BehavioralPrompt; onChoose: (label: string) => void; compact?: boolean }) {
  return (
    <div className={`flex-none anim-fade-up rounded-xl border border-accent/40 bg-accent-dim ${compact ? 'p-2.5' : 'px-4 py-3'}`}>
      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-accent mb-1">Gut check</div>
      <p className={`font-heading font-bold leading-snug ${compact ? 'text-sm mb-2' : 'text-lg mb-3'}`}>{prompt.text}</p>
      <div className="grid grid-cols-2 gap-2">
        {prompt.options.map((label) => (
          <button key={label} onClick={() => onChoose(label)} className={`rounded-lg border border-border bg-surface hover:bg-surface-2 text-xs sm:text-sm font-semibold px-2 transition-colors ${compact ? 'py-1.5' : 'py-2'}`}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------- phones: same panels as the desktop rail, one tab at a time ----------

type MobileTab = 'trade' | 'market' | 'feed';

function MobileTabs({ tab, onChange, feedUnread }: { tab: MobileTab; onChange: (t: MobileTab) => void; feedUnread: number }) {
  const tabs: { id: MobileTab; label: string }[] = [
    { id: 'trade', label: 'Trade' },
    { id: 'market', label: 'Market & watchlist' },
    { id: 'feed', label: 'Feed' },
  ];
  return (
    <div className="lg:hidden flex-none grid grid-cols-[1fr_1.6fr_1fr] gap-1 rounded-xl border border-border bg-surface p-1" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={tab === t.id}
          onClick={() => onChange(t.id)}
          className={`relative rounded-lg py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
            tab === t.id ? 'bg-primary text-white' : 'text-muted hover:text-ink hover:bg-surface-2/60'
          }`}
        >
          {t.label}
          {t.id === 'feed' && feedUnread > 0 && tab !== 'feed' && (
            <span className={`absolute -top-1 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-bad text-white text-[10px] leading-4 ${num}`}>{feedUnread}</span>
          )}
        </button>
      ))}
    </div>
  );
}

// ---------- screen ----------


export function Gameplay() {
  const { state, dispatch } = useGame();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('trade');
  const [feedSeen, setFeedSeen] = useState(0);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [activePrompt, setActivePrompt] = useState<BehavioralPrompt | null>(null);
  const [justCompleted, setJustCompleted] = useState<Set<string>>(new Set());
  const [countdownActive, setCountdownActive] = useState(false);
  const lastHandledTurn = useRef(-1);
  const lastTradeCount = useRef(0);
  const prevObjectiveDone = useRef<Set<string>>(new Set());
  const prevAchievementIds = useRef<Set<string>>(new Set());
  const hypeRemaining = useRef<number | null>(null);
  const wasHalted = useRef(false);

  const game = state.game;
  const stockCount = game?.stocks.length ?? 0;

  // every notification goes to the bottom news carousel (kept as a full session history)
  const pushNews = (tone: NewsItem['tone'], message: string, category = 'Update') => {
    const id = `${Date.now()}-${Math.random()}`;
    setNews((prev) => [...prev, { id, tone, message, category, turn: game?.turn ?? 0 }]);
  };

  const selectIndex = (i: number) => {
    if (stockCount === 0) return;
    setDirection(i >= selectedIndex ? 1 : -1);
    setSelectedIndex(((i % stockCount) + stockCount) % stockCount);
  };
  const stepCompany = (delta: 1 | -1) => {
    if (stockCount === 0) return;
    setDirection(delta);
    setSelectedIndex((i) => (i + delta + stockCount) % stockCount);
  };

  // keyboard: ← / → flip through companies (ignored while typing a quantity)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') stepCompany(1);
      if (e.key === 'ArrowLeft') stepCompany(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stockCount]);

  // scenario/news/earnings events -> news carousel + feed log + occasional behavioral prompt
  useEffect(() => {
    if (!game) return;
    if (game.turn === lastHandledTurn.current) return;
    lastHandledTurn.current = game.turn;

    if (game.turnEvents.length > 0) {
      const categoryFor = (kind: string, tone: string) => {
        if (kind === 'regime') return tone === 'bad' ? 'Market-Moving' : 'Market Update';
        if (kind === 'earnings') return 'Earnings';
        return 'Rumor';
      };
      const fresh: NewsItem[] = game.turnEvents.map((e) => ({
        id: e.id,
        turn: game.turn,
        tone: e.tone,
        message: e.message.replace(/^BREAKING\n/, '').split('\n').join(' '),
        category: categoryFor(e.kind, e.tone),
      }));
      setNews((prev) => [...prev, ...fresh]);

      const iconFor = (kind: string) => (kind === 'earnings' ? '📊' : kind === 'news' ? '📰' : '📍');
      setLog((prev) => [
        ...prev,
        ...game.turnEvents.map((e) => ({ id: e.id, turn: e.turn, icon: iconFor(e.kind), message: e.message, kind: e.kind })),
      ]);
    }

    const regime = regimeForTurn(game.segments, game.turn);
    if (!activePrompt && game.turn > 0 && Math.random() < 0.35) {
      const prompt = pickBehavioralPrompt(regime);
      if (prompt) setActivePrompt(prompt);
    }

    const { mechanic } = game.scenario;
    if (mechanic.type === 'countdown' && regime === mechanic.duringRegime) {
      const segment = game.segments.find((s) => s.regime === mechanic.duringRegime);
      if (segment && game.turn === segment.fromTurn) setCountdownActive(true);
    }
    if (mechanic.type === 'hype' && regime === mechanic.duringRegime) {
      if (hypeRemaining.current === null) hypeRemaining.current = mechanic.params.popupCount;
      if (hypeRemaining.current > 0 && Math.random() < 0.5) {
        hypeRemaining.current -= 1;
        const line = HYPE_LINES[Math.floor(Math.random() * HYPE_LINES.length)];
        pushNews('good', `📣 ${line}`, 'Hype');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.turn]);

  // trade confirmations -> news carousel + feed log
  useEffect(() => {
    if (!game) return;
    if (game.trades.length <= lastTradeCount.current) {
      lastTradeCount.current = game.trades.length;
      return;
    }
    const newTrades = game.trades.slice(lastTradeCount.current);
    lastTradeCount.current = game.trades.length;
    newTrades.forEach((t) => {
      const stock = game.stocks.find((s) => s.company.id === t.stockId);
      const name = stock ? stock.company.name : t.stockId;
      const verb = t.side === 'buy' ? 'Bought' : 'Sold';
      pushNews(t.side === 'buy' ? 'good' : 'neutral', `${verb} ${t.qty} sh of ${name} @ $${t.price.toFixed(2)}`, 'Trade');
      setLog((prev) => [
        ...prev,
        {
          id: `trade-${t.turn}-${t.stockId}-${prev.length}`,
          turn: t.turn,
          icon: t.side === 'buy' ? '🟢' : '🔴',
          message: `${verb} ${t.qty} sh of ${name} @ $${t.price.toFixed(2)}`,
          kind: 'trade',
        },
      ]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.trades.length]);

  const objectives = useMemo(() => (game ? computeObjectives(game) : []), [game]);
  const liveAchievements = useMemo(() => (game ? computeLiveAchievements(game) : []), [game]);

  // objective-completion pop animation: diff against previously-seen done ids
  useEffect(() => {
    const nowDone = new Set(objectives.filter((o) => o.done).map((o) => o.id));
    const newlyDone = new Set<string>();
    nowDone.forEach((id) => {
      if (!prevObjectiveDone.current.has(id)) newlyDone.add(id);
    });
    if (newlyDone.size > 0) {
      setJustCompleted(newlyDone);
      newlyDone.forEach((id) => {
        const obj = objectives.find((o) => o.id === id);
        if (obj) pushNews('good', `Quest complete: ${obj.label}`, 'Milestone');
      });
      const t = setTimeout(() => setJustCompleted(new Set()), 900);
      prevObjectiveDone.current = nowDone;
      return () => clearTimeout(t);
    }
    prevObjectiveDone.current = nowDone;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objectives]);

  // achievement: announce once in the news carousel the first time a new (non-fallback) achievement id appears
  useEffect(() => {
    const real = liveAchievements.filter((a) => a.id !== 'rookie');
    const nowIds = new Set(real.map((a) => a.id));
    const firstNew = real.find((a) => !prevAchievementIds.current.has(a.id));
    if (firstNew) pushNews('good', `${firstNew.icon} ${firstNew.name} unlocked!`, 'Achievement');
    prevAchievementIds.current = nowIds;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveAchievements]);

  // trading-halt start/stop notification
  useEffect(() => {
    if (!game) return;
    const nowHalted = isTradingHalted(game);
    if (nowHalted && !wasHalted.current) {
      pushNews('bad', '⛔ Trading halted. Circuit breakers are in effect.', 'Market-Moving');
    } else if (!nowHalted && wasHalted.current) {
      pushNews('good', '✅ Trading has reopened.', 'Market-Moving');
    }
    wasHalted.current = nowHalted;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.turn]);

  if (!game || game.stocks.length === 0) return null;

  const safeIndex = Math.min(selectedIndex, game.stocks.length - 1);
  const regime = regimeForTurn(game.segments, Math.max(game.turn, 1));
  const narrativeOverride = game.scenario.narrative[regime];
  const mission = narrativeOverride
    ? { ...MISSION_COPY[regime], narrative: narrativeOverride.lines, title: narrativeOverride.title }
    : MISSION_COPY[regime];
  const halted = isTradingHalted(game);
  const { mechanic } = game.scenario;
  const inNewsStormWindow = mechanic.type === 'newsStorm' && regime === mechanic.duringRegime;
  const hypeOn = mechanic.type === 'hype' && regime === mechanic.duringRegime;
  const nextDisabled = !!game.pendingCheckIn || state.paused;
  const showPrompt = !!activePrompt && !game.pendingCheckIn && !state.paused;

  // Every trade goes through here first so a failure is always explained
  // instead of silently doing nothing (engine clamps impossible requests to 0).
  const attemptBuy = (stock: Stock, requestedQty: number) => {
    if (halted) {
      pushNews('bad', 'Trading is halted right now. Circuit breakers are in effect.', 'Heads up');
      return;
    }
    if (game.cash < stock.price) {
      pushNews('bad', `Not enough cash to buy ${stock.company.ticker}.`, 'Heads up');
      return;
    }
    const qty = Math.max(0, Math.floor(requestedQty));
    if (qty <= 0) {
      pushNews('bad', 'Enter a quantity greater than zero.', 'Heads up');
      return;
    }
    dispatch({ type: 'BUY', stockId: stock.company.id, qty });
  };

  const attemptSell = (stock: Stock, requestedQty: number) => {
    if (halted) {
      pushNews('bad', 'Trading is halted right now. Circuit breakers are in effect.', 'Heads up');
      return;
    }
    if (stock.qty <= 0) {
      pushNews('bad', `You don't own enough ${stock.company.ticker} shares to sell.`, 'Heads up');
      return;
    }
    const qty = Math.max(0, Math.floor(requestedQty));
    if (qty <= 0) {
      pushNews('bad', 'Enter a quantity greater than zero.', 'Heads up');
      return;
    }
    dispatch({ type: 'SELL', stockId: stock.company.id, qty });
  };

  const dismissPrompt = (label: string) => {
    if (activePrompt) {
      setLog((prev) => [
        ...prev,
        { id: `prompt-${activePrompt.id}-${prev.length}`, turn: game.turn, icon: '💭', message: `"${label}", ${activePrompt.text}`, kind: 'regime' },
      ]);
    }
    setActivePrompt(null);
  };

  const nextDay = () => dispatch({ type: 'NEXT_TURN' });

  const total = game.sessionLength.turns;
  const changeTab = (t: MobileTab) => {
    setMobileTab(t);
    if (t === 'feed') setFeedSeen(log.length);
  };
  const feedUnread = mobileTab === 'feed' ? 0 : Math.max(0, log.length - feedSeen);

  return (
    <div className="bg-bg h-[calc(100dvh-4rem-1px)] overflow-hidden flex flex-col gap-2 sm:gap-3 p-2 sm:p-3 lg:p-4">
      {countdownActive && <CountdownRing seconds={mechanic.type === 'countdown' ? mechanic.params.seconds : 8} onDone={() => setCountdownActive(false)} />}
      <Hud game={game} objectives={objectives} onToggleQuests={() => setQuestsOpen((o) => !o)} onPause={() => dispatch({ type: 'SET_PAUSED', paused: true })} />

      <div className="flex-1 min-h-0 grid grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px] gap-2 sm:gap-3">
        <CompanyPanel
          className={mobileTab === 'trade' ? '' : 'max-lg:hidden'}
          game={game}
          index={safeIndex}
          direction={direction}
          onSelect={selectIndex}
          onStep={stepCompany}
          onBuy={attemptBuy}
          onSell={attemptSell}
          disabled={halted || state.paused}
          halted={halted}
        />

        {/* phones / tablets: the desktop rail's panels, one tab at a time */}
        {mobileTab !== 'trade' && (
          <div className="lg:hidden min-h-0 flex flex-col gap-2 anim-fade-up">
            {mobileTab === 'market' && (
              <MarketPulse game={game} regime={regime} mission={mission} newsStorm={inNewsStormWindow} hypeOn={hypeOn} className="flex-none" full />
            )}
            {mobileTab === 'market' && (
              <Watchlist
                game={game}
                activeIndex={safeIndex}
                onSelect={(i) => {
                  selectIndex(i);
                  changeTab('trade');
                }}
                className="flex-1 min-h-0"
              />
            )}
            {mobileTab === 'feed' && <StreetFeed log={log} total={total} className="flex-1 min-h-0" />}
          </div>
        )}

        {/* right rail, top to bottom: start / next hour, market pulse, watchlist (or gut check), street feed */}
        <aside className="hidden lg:flex flex-col gap-3 min-h-0 overflow-hidden">
          <NextDayButton game={game} disabled={nextDisabled} onNext={nextDay} />
          <MarketPulse game={game} regime={regime} mission={mission} newsStorm={inNewsStormWindow} hypeOn={hypeOn} />
          {showPrompt && activePrompt ? (
            <DecisionCard prompt={activePrompt} onChoose={dismissPrompt} />
          ) : (
            <Watchlist game={game} activeIndex={safeIndex} onSelect={selectIndex} />
          )}
          <StreetFeed log={log} total={total} className="flex-1 min-h-[90px] [@media(max-height:760px)]:hidden" />
        </aside>
      </div>

      <MobileTabs tab={mobileTab} onChange={changeTab} feedUnread={feedUnread} />

      {/* phones / tablets: start / next hour (or a gut check) under the tabs */}
      <div className="lg:hidden flex-none">
        {showPrompt && activePrompt ? (
          <DecisionCard prompt={activePrompt} onChoose={dismissPrompt} compact />
        ) : (
          <NextDayButton game={game} disabled={nextDisabled} onNext={nextDay} />
        )}
      </div>

      <NewsBar items={news} mission={mission} />

      {questsOpen && <ObjectivesPanel objectives={objectives} justCompleted={justCompleted} onClose={() => setQuestsOpen(false)} />}
      {game.pendingCheckIn && <CheckInModal />}
      {state.paused && !game.pendingCheckIn && <PauseOverlay />}
    </div>
  );
}
