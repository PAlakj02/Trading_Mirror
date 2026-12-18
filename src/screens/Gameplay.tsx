import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { REGIME_LABEL, regimeForTurn } from '../engine/regimes';
import { MISSION_COPY } from '../engine/missionCopy';
import { isTradingHalted, portfolioValue } from '../engine/simulation';
import { computeObjectives, type Objective } from '../engine/objectives';
import { computeLiveAchievements } from '../engine/liveAchievements';
import { pickBehavioralPrompt, type BehavioralPrompt } from '../engine/behavioralPrompts';
import { COMPANY_INFO, SECTOR_STYLE } from '../engine/companyInfo';
import { useGame } from '../state/GameContext';
import { CountdownRing } from '../components/CountdownRing';
import { CompanyLogo } from '../components/CompanyLogo';
import { CheckInModal } from './CheckInModal';
import { PauseOverlay } from './PauseOverlay';
import type { GameState, Regime, Stock } from '../engine/types';

// Cyber Street Play screen: everything (money, win/lose, company intel,
// trading, news feed, next day) lives in ONE viewport-sized window, no page
// scroll on desktop or phones. Companies are browsed like news stories:
// swipe / arrow through them one card at a time.

const HYPE_LINES = [
  "Someone just turned $500 into $5,000 overnight. Are you missing this?",
  'A trader in the group chat says they "figured out the pattern." Everyone believes them.',
  "It's up again. It's always up. Why would you sell?",
];

const OBJECTIVE_SLUG: Record<Regime, string> = {
  calm: 'BUILD_POSITION',
  euphoria: 'STAY_DISCIPLINED',
  crash: 'PROTECT_CAPITAL',
  bottom: 'AVOID_WHIPSAW',
  recovery: 'HOLD_CONVICTION',
  rally: 'SECURE_GAINS',
};

const VOL_LABEL: Record<GameState['volState'], string> = { Calm: 'LOW', Normal: 'NORMAL', Turbulent: 'HIGH' };
const VOL_BG: Record<GameState['volState'], string> = {
  Calm: 'var(--cy-lime)',
  Normal: 'var(--cy-yellow)',
  Turbulent: 'var(--cy-pink)',
};

const REGIME_BG: Record<Regime, string> = {
  calm: 'var(--cy-cyan)',
  euphoria: 'var(--cy-yellow)',
  crash: 'var(--cy-pink)',
  bottom: 'var(--cy-orange)',
  recovery: 'var(--cy-lime)',
  rally: 'var(--cy-lime)',
};

interface LogEntry {
  id: string;
  turn: number;
  icon: string;
  message: string;
  kind: 'trade' | 'news' | 'earnings' | 'regime';
}

const FEED_COLOR: Record<LogEntry['kind'], string> = {
  trade: 'var(--cy-lime)',
  news: 'var(--cy-cyan)',
  earnings: 'var(--cy-yellow)',
  regime: 'var(--cy-pink)',
};

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
const signedMoney = (n: number) => `${n >= 0 ? '+' : '−'}$${Math.abs(Math.round(n)).toLocaleString()}`;

function dayChange(stock: Stock): number {
  const h = stock.priceHistory;
  return h.length > 1 ? (h[h.length - 1] / h[h.length - 2] - 1) * 100 : 0;
}

// ---------- small building blocks ----------

/** Responsive line chart that fills its parent box (no fixed pixel height). */
function FlexChart({ values, up }: { values: number[]; up: boolean }) {
  const color = up ? 'var(--cy-up)' : 'var(--cy-down)';
  if (values.length < 2) {
    return (
      <div className="w-full h-full flex items-center justify-center cy-label text-center px-4">
        Chart fills in once the market opens. Hit Start Trading!
      </div>
    );
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pad = 8;
  const coords = values.map((v, i) => [(i / (values.length - 1)) * 100, pad + (100 - pad * 2) * (1 - (v - min) / range)] as const);
  const line = coords.map(([x, y]) => `${x},${y}`).join(' ');
  const area = `0,100 ${line} 100,100`;
  const [lx, ly] = coords[coords.length - 1];

  return (
    <div className="relative w-full h-full">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible">
        {[25, 50, 75].map((y) => (
          <line key={y} x1={0} x2={100} y1={y} y2={y} stroke="#111" strokeOpacity={0.12} strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
        ))}
        <polygon points={area} fill={color} fillOpacity={0.14} />
        <polyline points={line} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span
        className="absolute w-3.5 h-3.5 rounded-full border-2 border-[var(--cy-ink)]"
        style={{ left: `${lx}%`, top: `${ly}%`, transform: 'translate(-50%, -50%)', background: color }}
      />
      <span className="absolute top-0 left-0 text-[10px] font-bold text-[var(--cy-muted)] tabular-nums">HI ${max.toFixed(2)}</span>
      <span className="absolute bottom-0 left-0 text-[10px] font-bold text-[var(--cy-muted)] tabular-nums">LO ${min.toFixed(2)}</span>
    </div>
  );
}

/** 1-5 filled blocks, used for the volatility (tier) and crowd-hype meters. */
function BlockMeter({ value, max = 5, fill }: { value: number; max?: number; fill: string }) {
  return (
    <div className="flex gap-[3px]">
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className="w-3 h-2.5 border-[1.5px] border-[var(--cy-ink)]" style={{ background: i < value ? fill : 'transparent' }} />
      ))}
    </div>
  );
}

function DayProgress({ turn, total }: { turn: number; total: number }) {
  return (
    <div className="flex gap-[2px] w-full" aria-label={`Day ${turn} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`flex-1 h-2 border-[1.5px] border-[var(--cy-ink)] transition-colors duration-300 ${i === turn - 1 ? 'anim-pop' : ''}`}
          style={{ background: i < turn ? 'var(--cy-violet)' : 'transparent' }}
        />
      ))}
    </div>
  );
}

// ---------- HUD: money + winning/losing, always visible ----------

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
  const status = pnl > 0.5 ? 'WINNING' : pnl < -0.5 ? 'LOSING' : 'EVEN';
  const statusBg = status === 'WINNING' ? 'var(--cy-lime)' : status === 'LOSING' ? 'var(--cy-pink)' : 'var(--cy-paper)';
  const invested = pv - game.cash;
  const done = objectives.filter((o) => o.done).length;

  const controls = (
    <>
      <button onClick={onToggleQuests} className="cy-btn bg-[var(--cy-violet)] text-white px-2.5 py-1.5 text-xs whitespace-nowrap">
        🎯 {done}/{objectives.length}
      </button>
      <button
        onClick={onPause}
        disabled={!!game.pendingCheckIn}
        aria-label="Pause game"
        className="cy-btn bg-white px-2.5 py-1.5 text-xs"
      >
        ⏸
      </button>
    </>
  );

  return (
    <div className="cy-card flex-none p-2 sm:p-3">
      <div className="grid grid-cols-3 lg:grid-cols-[minmax(170px,220px)_1fr_1fr_1.2fr_auto] gap-2 items-stretch">
        <div className="hidden lg:flex flex-col justify-center gap-1.5 pr-2">
          <div className="flex items-baseline justify-between">
            <span className="cy-label">Day</span>
            <span key={`turn-${game.turn}`} className="anim-pop font-bold text-lg tabular-nums">
              {game.turn}
              <span className="text-[var(--cy-muted)] text-sm">/{game.sessionLength.turns}</span>
            </span>
          </div>
          <DayProgress turn={game.turn} total={game.sessionLength.turns} />
        </div>

        <div className="cy-card-sm bg-[var(--cy-yellow)] px-2 py-1.5 sm:px-3 min-w-0">
          <div className="cy-label !text-[var(--cy-ink)]/70">💵 Cash left</div>
          <div key={`cash-${game.trades.length}`} className="anim-pop font-bold text-base sm:text-xl lg:text-2xl tabular-nums truncate">
            {money(game.cash)}
          </div>
        </div>

        <div className="cy-card-sm bg-white px-2 py-1.5 sm:px-3 min-w-0">
          <div className="cy-label">📦 Net worth</div>
          <div key={`pv-${game.turn}-${game.trades.length}`} className="anim-pop font-bold text-base sm:text-xl lg:text-2xl tabular-nums truncate">
            {money(pv)}
          </div>
          <div className="hidden sm:block text-[10px] font-semibold text-[var(--cy-muted)] tabular-nums truncate">
            {money(invested)} in stocks
          </div>
        </div>

        <div className="cy-card-sm px-2 py-1.5 sm:px-3 min-w-0 flex flex-col justify-center" style={{ background: statusBg }}>
          <div className="flex items-center justify-between gap-1">
            <span className="cy-label !text-[var(--cy-ink)]/70">{status === 'WINNING' ? '🏆' : status === 'LOSING' ? '💀' : '⚖️'} Profit</span>
            <span className="hidden sm:inline cy-chip bg-[var(--cy-ink)] text-white !border-[var(--cy-ink)] !text-[9px]">{status}</span>
          </div>
          <div className="font-bold text-base sm:text-xl lg:text-2xl tabular-nums truncate">
            {signedMoney(pnl)}
            <span className="text-[11px] sm:text-sm font-semibold ml-1">({pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(1)}%)</span>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-2">{controls}</div>
      </div>

      {/* phones: day + progress + controls on their own slim row */}
      <div className="lg:hidden flex items-center gap-2 mt-2">
        <span className="font-bold text-xs whitespace-nowrap tabular-nums">
          DAY {game.turn}/{game.sessionLength.turns}
        </span>
        <div className="flex-1">
          <DayProgress turn={game.turn} total={game.sessionLength.turns} />
        </div>
        {controls}
      </div>
    </div>
  );
}

// ---------- Company story card: info + chart + trade, one company at a time ----------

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
    { label: 'MAX', value: Math.max(1, affordable > 0 ? affordable : stock.qty) },
  ];

  return (
    <div className="flex-none border-t-[2.5px] border-[var(--cy-ink)] bg-[var(--cy-bg)] p-2 sm:p-3">
      <div className="flex items-center gap-1.5 sm:gap-2 mb-2">
        <button disabled={disabled} onClick={() => setQty((q) => clamp(q - 1))} className="cy-btn bg-white w-8 h-8 sm:w-9 sm:h-9 text-lg leading-none flex-none" aria-label="Fewer shares">
          −
        </button>
        <input
          type="number"
          min={1}
          value={qty}
          disabled={disabled}
          onChange={(e) => setQty(clamp(Number(e.target.value)))}
          className="w-14 sm:w-16 h-8 sm:h-9 text-center font-bold border-[2.5px] border-[var(--cy-ink)] bg-white tabular-nums outline-none focus:bg-[var(--cy-violet-soft)]"
          aria-label="Number of shares"
        />
        <button disabled={disabled} onClick={() => setQty((q) => clamp(q + 1))} className="cy-btn bg-white w-8 h-8 sm:w-9 sm:h-9 text-lg leading-none flex-none" aria-label="More shares">
          +
        </button>
        <div className="flex gap-1 ml-auto">
          {presets.map((p) => (
            <button
              key={p.label}
              disabled={disabled}
              onClick={() => setQty(p.value)}
              className={`cy-chip ${qty === p.value ? 'bg-[var(--cy-violet)] text-white' : 'bg-white'} hover:bg-[var(--cy-violet-soft)] disabled:opacity-40`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button disabled={!canBuy} onClick={() => onBuy(qty)} className="cy-btn bg-[var(--cy-lime)] py-2.5 sm:py-3 text-sm sm:text-base">
          ▲ BUY {qty}
          <span className="block text-[10px] sm:text-[11px] font-semibold opacity-75 tabular-nums">
            {affordable > 0 ? `${money(qty * stock.price)} · max ${affordable}` : 'Not enough cash'}
          </span>
        </button>
        <button disabled={!canSell} onClick={() => onSell(qty)} className="cy-btn bg-[var(--cy-pink)] py-2.5 sm:py-3 text-sm sm:text-base">
          ▼ SELL {qty}
          <span className="block text-[10px] sm:text-[11px] font-semibold opacity-75 tabular-nums">
            {stock.qty > 0 ? `You hold ${stock.qty}` : 'No shares yet'}
          </span>
        </button>
      </div>
    </div>
  );
}

function CompanyStory({
  game,
  index,
  direction,
  onSelect,
  onStep,
  onBuy,
  onSell,
  disabled,
  halted,
}: {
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
  const sector = SECTOR_STYLE[company.sector];
  const chg = dayChange(stock);
  const up = chg >= 0;
  const posPnl = stock.qty > 0 ? (stock.price - stock.avgCost) * stock.qty : null;
  const posPct = stock.qty > 0 ? (stock.price / stock.avgCost - 1) * 100 : null;
  const hype = Math.max(1, Math.min(5, Math.round(stock.sentiment / 20)));

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -60) onStep(1);
    else if (info.offset.x > 60) onStep(-1);
  };

  return (
    <div className="cy-card min-h-0 flex flex-col overflow-hidden">
      {/* story progress + company switcher, like flipping through news stories */}
      <div className="flex-none px-2 sm:px-3 pt-2 sm:pt-3">
        <div className="hidden sm:flex gap-1 mb-2">
          {game.stocks.map((s, i) => (
            <button
              key={s.company.id}
              onClick={() => onSelect(i)}
              aria-label={`Show ${s.company.name}`}
              className="flex-1 h-1.5 border-[1.5px] border-[var(--cy-ink)] transition-colors"
              style={{ background: i === index ? 'var(--cy-ink)' : i < index ? 'var(--cy-violet)' : 'transparent' }}
            />
          ))}
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-0.5 px-0.5">
          {game.stocks.map((s, i) => {
            const c = dayChange(s);
            const active = i === index;
            return (
              <button
                key={s.company.id}
                onClick={() => onSelect(i)}
                aria-pressed={active}
                className={`flex-none flex items-center gap-1.5 border-2 border-[var(--cy-ink)] pl-1 pr-2 py-1 transition ${
                  active ? 'bg-[var(--cy-lime)] shadow-[3px_3px_0_var(--cy-ink)] -translate-y-px' : 'bg-white hover:bg-[var(--cy-violet-soft)]'
                }`}
              >
                <CompanyLogo company={s.company} size={22} />
                <span className="text-[11px] font-bold">{s.company.ticker}</span>
                <span className={`text-[10px] font-bold tabular-nums ${c >= 0 ? 'text-[var(--cy-up)]' : 'text-[var(--cy-down)]'}`}>
                  {c >= 0 ? '▲' : '▼'}
                  {Math.abs(c).toFixed(1)}
                </span>
                {s.qty > 0 && <span className="w-1.5 h-1.5 rounded-full bg-[var(--cy-violet)]" title="You own this" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* swipeable story body */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={company.id}
            custom={direction}
            variants={{
              enter: (d: number) => ({ x: d * 60, opacity: 0 }),
              center: { x: 0, opacity: 1 },
              exit: (d: number) => ({ x: d * -60, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.22, ease: 'easeOut' }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={handleDragEnd}
            className="absolute inset-0 flex flex-col px-2 sm:px-3 pt-1 pb-2 sm:pb-3 gap-2 touch-pan-y select-none"
          >
            {/* header */}
            <div className="flex-none flex items-start gap-2 sm:gap-3">
              <CompanyLogo company={company} size={48} className="cy-card-sm !shadow-[3px_3px_0_var(--cy-ink)] sm:!w-16 sm:!h-16" />
              <div className="min-w-0 flex-1">
                <h2 className="font-bold uppercase leading-none tracking-tight text-xl sm:text-3xl lg:text-4xl truncate">{company.name}</h2>
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  <span className="cy-chip bg-[var(--cy-ink)] text-white">{company.ticker}</span>
                  <span className="cy-chip" style={{ background: sector.bg, color: sector.ink }}>
                    {sector.emoji} {company.sector}
                  </span>
                  {stock.qty > 0 && <span className="hidden sm:inline-flex cy-chip bg-[var(--cy-violet)] text-white">Own {stock.qty}</span>}
                </div>
              </div>
              <div className="text-right flex-none">
                <div
                  key={`px-${company.id}-${game.turn}`}
                  className={`font-bold text-xl sm:text-3xl tabular-nums leading-none px-1 ${up ? 'anim-flash-good' : 'anim-flash-bad'}`}
                >
                  ${stock.price.toFixed(2)}
                </div>
                <span
                  className="cy-chip mt-1 tabular-nums"
                  style={{ background: up ? 'var(--cy-lime)' : 'var(--cy-pink)' }}
                >
                  {up ? '▲' : '▼'} {Math.abs(chg).toFixed(2)}% today
                </span>
              </div>
            </div>

            {/* chart + intel */}
            <div className="flex-1 min-h-0 grid grid-rows-[minmax(0,1fr)_auto] lg:grid-rows-1 lg:grid-cols-[minmax(0,1fr)_260px] gap-2 sm:gap-3">
              <div className="min-h-[90px] relative border-2 border-[var(--cy-ink)] bg-white p-2 sm:p-3">
                {halted && (
                  <div className="absolute inset-0 z-10 bg-[var(--cy-pink)]/90 flex flex-col items-center justify-center text-center p-3 anim-halt-pulse">
                    <div className="text-2xl">⛔</div>
                    <div className="font-bold">TRADING HALTED</div>
                    <div className="text-xs font-semibold">Circuit breakers are on. Watch and wait.</div>
                  </div>
                )}
                <FlexChart values={stock.priceHistory} up={up} />
              </div>

              <div className="border-2 border-[var(--cy-ink)] bg-[var(--cy-violet-soft)] p-2 sm:p-3 flex flex-col gap-1.5 lg:gap-2.5 min-h-0 overflow-hidden">
                <div className="flex items-center justify-between gap-2">
                  <span className="cy-label !text-[var(--cy-violet)]">Intel file</span>
                  {info && <span className="text-[10px] sm:text-[11px] font-bold truncate">{info.tagline}</span>}
                </div>
                {info && (
                  <>
                    <p className="text-[11px] sm:text-xs leading-snug line-clamp-2 lg:line-clamp-none">{info.about}</p>
                    <p className="hidden lg:block text-xs leading-snug border-l-[3px] border-[var(--cy-violet)] pl-2">
                      <span className="font-bold">Fun fact: </span>
                      {info.funFact}
                    </p>
                  </>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 lg:flex-col lg:items-stretch lg:gap-1.5 lg:mt-auto">
                  <div className="flex items-center gap-2 lg:justify-between">
                    <span className="cy-label">Risk</span>
                    <BlockMeter value={company.tier} fill="var(--cy-orange)" />
                  </div>
                  <div className="flex items-center gap-2 lg:justify-between">
                    <span className="cy-label">Crowd hype</span>
                    <BlockMeter value={hype} fill="var(--cy-pink)" />
                  </div>
                  <div className="flex items-center gap-2 lg:justify-between text-[11px] sm:text-xs font-bold tabular-nums">
                    <span className="cy-label">Your P/L</span>
                    {posPnl == null ? (
                      <span className="text-[var(--cy-muted)]">No position</span>
                    ) : (
                      <span className={posPnl >= 0 ? 'text-[var(--cy-up)]' : 'text-[var(--cy-down)]'}>
                        {signedMoney(posPnl)} ({posPct! >= 0 ? '+' : ''}
                        {posPct!.toFixed(1)}%)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* desktop prev/next arrows */}
        <button
          onClick={() => onStep(-1)}
          aria-label="Previous company"
          className="hidden sm:flex absolute left-1 top-1/2 -translate-y-1/2 z-10 cy-btn bg-white w-8 h-8 items-center justify-center !shadow-[2px_2px_0_var(--cy-ink)]"
        >
          ‹
        </button>
        <button
          onClick={() => onStep(1)}
          aria-label="Next company"
          className="hidden sm:flex absolute right-1 top-1/2 -translate-y-1/2 z-10 cy-btn bg-white w-8 h-8 items-center justify-center !shadow-[2px_2px_0_var(--cy-ink)]"
        >
          ›
        </button>
      </div>

      <TradeDock
        stock={stock}
        cash={game.cash}
        disabled={disabled}
        onBuy={(q) => onBuy(stock, q)}
        onSell={(q) => onSell(stock, q)}
      />
    </div>
  );
}

// ---------- right rail (desktop) ----------

function MarketPulse({
  game,
  regime,
  mission,
  newsStorm,
  hypeOn,
}: {
  game: GameState;
  regime: Regime;
  mission: { emoji: string; title: string; narrative: string[] };
  newsStorm: boolean;
  hypeOn: boolean;
}) {
  return (
    <div className="cy-card shrink-0 bg-[var(--cy-violet)] text-white p-3 relative overflow-hidden">
      <div className="absolute -right-4 -bottom-6 text-[90px] opacity-20 leading-none select-none">{mission.emoji}</div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] font-bold uppercase tracking-[0.1em] opacity-80">Market pulse</span>
        <span className="cy-chip text-[var(--cy-ink)]" style={{ background: REGIME_BG[regime] }}>
          {REGIME_LABEL[regime]}
        </span>
      </div>
      <div key={`m-${regime}`} className="anim-fade-up font-bold text-lg leading-tight">
        {mission.emoji} {mission.title.replace('Mission: ', '')}
      </div>
      <p key={`n-${regime}`} className="anim-fade-up text-xs leading-snug mt-1 opacity-90 line-clamp-2 [@media(min-height:820px)]:line-clamp-3 [@media(max-height:760px)]:hidden relative">
        {mission.narrative.slice(0, -1).join(' ')} <span className="font-bold italic">{mission.narrative[mission.narrative.length - 1]}</span>
      </p>
      <div className="flex flex-wrap gap-1.5 mt-2 relative [@media(max-height:760px)]:hidden">
        <span className="cy-chip text-[var(--cy-ink)]" style={{ background: VOL_BG[game.volState] }}>
          Vol: {VOL_LABEL[game.volState]}
        </span>
        <span className="cy-chip bg-white text-[var(--cy-ink)]">🎯 {OBJECTIVE_SLUG[regime]}</span>
        {newsStorm && <span className="cy-chip bg-[var(--cy-pink)] text-[var(--cy-ink)] anim-halt-pulse">🔔 Alert storm</span>}
        {hypeOn && <span className="cy-chip bg-[var(--cy-yellow)] text-[var(--cy-ink)]">📣 Hype rising</span>}
      </div>
    </div>
  );
}

function SquadList({ game, activeIndex, onSelect }: { game: GameState; activeIndex: number; onSelect: (i: number) => void }) {
  return (
    <div className="cy-card shrink min-h-[96px] p-2.5 flex flex-col overflow-hidden">
      <div className="flex-none flex items-center justify-between mb-1.5 px-0.5">
        <span className="font-bold text-sm">YOUR SQUAD</span>
        <span className="cy-label">{game.stocks.filter((s) => s.qty > 0).length} owned</span>
      </div>
      <div className="flex flex-col min-h-0 overflow-y-auto">
        {game.stocks.map((s, i) => {
          const value = s.qty * s.price;
          const pct = s.qty > 0 ? (s.price / s.avgCost - 1) * 100 : null;
          return (
            <button
              key={s.company.id}
              onClick={() => onSelect(i)}
              className={`flex items-center gap-2 px-1.5 py-1 text-left border-2 transition ${
                i === activeIndex ? 'border-[var(--cy-ink)] bg-[var(--cy-lime)]' : 'border-transparent hover:bg-[var(--cy-violet-soft)]'
              }`}
            >
              <CompanyLogo company={s.company} size={26} className="border-[1.5px] border-[var(--cy-ink)]" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold leading-tight truncate">{s.company.name}</div>
                <div className="text-[10px] text-[var(--cy-muted)] font-semibold">{s.qty > 0 ? `${s.qty} sh` : 'Not owned'}</div>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-xs font-bold">{s.qty > 0 ? money(value) : `$${s.price.toFixed(2)}`}</div>
                {pct != null && (
                  <div className={`text-[10px] font-bold ${pct >= 0 ? 'text-[var(--cy-up)]' : 'text-[var(--cy-down)]'}`}>
                    {pct >= 0 ? '+' : ''}
                    {pct.toFixed(1)}%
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

function LiveFeed({ log }: { log: LogEntry[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [log.length]);

  return (
    <div className="cy-card bg-[var(--cy-dark)] text-white flex-1 min-h-[64px] flex flex-col overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-white/15 flex-none">
        <span className="w-2.5 h-2.5 rounded-full bg-[var(--cy-down)]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[var(--cy-lime)]" />
        <span className="text-[11px] font-bold text-[var(--cy-lime)] tracking-wide">STREET_FEED</span>
        <span className="ml-auto text-[10px] font-bold text-[var(--cy-lime)]/70">LIVE</span>
      </div>
      <div ref={ref} className="cy-scroll flex-1 min-h-0 overflow-y-auto px-3 py-2 font-mono text-[11px] leading-relaxed">
        {log.length === 0 && <div className="text-white/50">[day 0] Market opens soon. Pick a company and make a move.</div>}
        {log.map((e) => (
          <div key={e.id} className="anim-fade-up">
            <span className="text-white/45">[d{e.turn}]</span>{' '}
            <span style={{ color: FEED_COLOR[e.kind] }}>
              {e.icon} {e.message.replace(/^BREAKING\n/, '').split('\n').join(' ')}
            </span>
          </div>
        ))}
        <span className="cy-blink text-[var(--cy-lime)]">_</span>
      </div>
    </div>
  );
}

function NextDayButton({ game, disabled, onNext }: { game: GameState; disabled: boolean; onNext: () => void }) {
  const isStart = game.turn === 0;
  const isLast = game.turn === game.sessionLength.turns - 1;
  return (
    <button onClick={onNext} disabled={disabled} className="cy-btn flex-none w-full bg-[var(--cy-lime)] px-4 py-2 sm:py-3 flex items-center justify-between gap-3 text-left">
      <span>
        <span className="hidden sm:block text-[10px] font-bold uppercase tracking-[0.1em] opacity-70">
          {isStart ? 'Ready?' : isLast ? 'Final bell' : `Day ${game.turn} done`}
        </span>
        <span className="block font-bold text-lg sm:text-xl leading-tight">
          {isStart ? 'START TRADING' : isLast ? 'FINISH SEASON' : `NEXT DAY · ${game.turn + 1}`}
        </span>
      </span>
      <span className="cy-nudge text-2xl">→</span>
    </button>
  );
}

interface NewsItem {
  id: string;
  turn: number;
  tone: 'good' | 'bad' | 'neutral';
  category: string;
  message: string;
}

const NEWS_BG: Record<NewsItem['tone'], string> = {
  good: 'var(--cy-lime)',
  bad: 'var(--cy-pink)',
  neutral: 'var(--cy-paper)',
};

const NEWS_ICON: Record<NewsItem['tone'], string> = { good: '📈', bad: '📉', neutral: '📰' };

const SLIDE_MS = 4500;

/** News-channel style carousel pinned to the bottom of the Play window. Every
 *  notification lands here instead of popping over the game: it jumps to the
 *  first unread headline, auto-advances through the new ones, and keeps the
 *  whole session's history one tap away with the arrows. */
function NewsCarousel({ items, regime, mission }: { items: NewsItem[]; regime: Regime; mission: { emoji: string; title: string } }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const seen = useRef(0);

  // new headlines arrived -> jump to the first unread one
  useEffect(() => {
    if (items.length > seen.current) setIndex(seen.current);
    seen.current = items.length;
  }, [items.length]);

  const hasNext = index < items.length - 1;

  // auto-advance through unread headlines, stops on the newest one
  useEffect(() => {
    if (!hasNext || hovered) return;
    const t = setTimeout(() => setIndex((i) => Math.min(i + 1, items.length - 1)), SLIDE_MS);
    return () => clearTimeout(t);
  }, [index, hasNext, hovered, items.length]);

  const item = items[index];
  const unread = items.length - 1 - index;

  return (
    <div
      className="flex-none cy-card flex items-stretch overflow-hidden h-[52px] sm:h-[56px]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="region"
      aria-label="Market news"
      aria-live="polite"
    >
      <div className="flex-none flex flex-col items-center justify-center px-2 sm:px-3 bg-[var(--cy-dark)] text-white">
        <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.1em] text-[var(--cy-lime)] flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--cy-down)] cy-blink" /> NEWS
        </span>
        <span className="text-[9px] font-bold opacity-60 tabular-nums">{items.length > 0 ? `${index + 1}/${items.length}` : 'LIVE'}</span>
      </div>

      <div className="relative flex-1 min-w-0 overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={item?.id ?? 'empty'}
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '-100%', opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="absolute inset-0 flex items-center gap-2 sm:gap-3 px-2 sm:px-3"
            style={{ background: item ? NEWS_BG[item.tone] : 'var(--cy-paper)' }}
          >
            {item ? (
              <>
                <span className="hidden sm:inline-flex cy-chip bg-[var(--cy-ink)] text-white flex-none">
                  {item.category} · D{item.turn}
                </span>
                <p className="text-xs sm:text-sm font-semibold leading-snug line-clamp-2 min-w-0">
                  <span className="sm:hidden font-bold uppercase text-[10px] mr-1">{item.category}:</span>
                  {NEWS_ICON[item.tone]} {item.message}
                </p>
              </>
            ) : (
              <p className="text-xs sm:text-sm font-semibold line-clamp-2" style={{ background: 'transparent' }}>
                <span className="cy-chip mr-2 text-[var(--cy-ink)]" style={{ background: REGIME_BG[regime] }}>
                  {REGIME_LABEL[regime]}
                </span>
                {mission.emoji} {mission.title.replace('Mission: ', '')}, headlines will show up here as the market moves.
              </p>
            )}
          </motion.div>
        </AnimatePresence>
        {/* slide timer while unread headlines are queued */}
        {hasNext && !hovered && (
          <motion.span
            key={`timer-${index}`}
            className="absolute left-0 bottom-0 h-[3px] bg-[var(--cy-ink)] z-10"
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: SLIDE_MS / 1000, ease: 'linear' }}
          />
        )}
      </div>

      <div className="flex-none flex items-center gap-1 px-1.5 sm:px-2 border-l-[2.5px] border-[var(--cy-ink)] bg-white">
        {unread > 0 && (
          <span className="hidden sm:inline cy-chip bg-[var(--cy-violet)] text-white mr-1">+{unread} new</span>
        )}
        <button
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index <= 0}
          aria-label="Previous headline"
          className="cy-btn bg-white w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center !shadow-[2px_2px_0_var(--cy-ink)]"
        >
          ‹
        </button>
        <button
          onClick={() => setIndex((i) => Math.min(items.length - 1, i + 1))}
          disabled={!hasNext}
          aria-label="Next headline"
          className={`cy-btn w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center !shadow-[2px_2px_0_var(--cy-ink)] ${unread > 0 ? 'bg-[var(--cy-violet)] text-white' : 'bg-white'}`}
        >
          ›
        </button>
      </div>
    </div>
  );
}

function QuestsPanel({ objectives, justCompleted, onClose }: { objectives: Objective[]; justCompleted: Set<string>; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40" onClick={onClose}>
      <div
        className="cy-card absolute right-3 top-[9.5rem] lg:top-[8.5rem] w-[min(320px,calc(100vw-1.5rem))] p-3 anim-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="font-bold">🎯 QUESTS</span>
          <button onClick={onClose} className="text-lg leading-none px-1" aria-label="Close quests">
            ×
          </button>
        </div>
        <div className="flex flex-col gap-1.5">
          {objectives.map((o) => (
            <div key={o.id} className={`flex items-center gap-2 text-xs ${justCompleted.has(o.id) ? 'anim-pop' : ''}`}>
              <span
                className="flex-none w-5 h-5 border-2 border-[var(--cy-ink)] flex items-center justify-center text-[10px] font-black"
                style={{ background: o.done ? 'var(--cy-lime)' : 'white' }}
              >
                {o.done ? '✓' : ''}
              </span>
              <span className={o.done ? 'font-bold line-through decoration-2' : 'font-medium'}>{o.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Always laid out inside the page (right rail on desktop, bottom bar on phones), never floating over the game. */
function DecisionCard({ prompt, onChoose, compact }: { prompt: BehavioralPrompt; onChoose: (label: string) => void; compact?: boolean }) {
  return (
    <div className="flex-none anim-fade-up">
      <div className={`cy-card bg-[var(--cy-yellow)] ${compact ? 'p-2' : 'p-3'}`}>
        <div className="text-[10px] font-bold uppercase tracking-[0.1em] mb-1">💭 Gut check</div>
        <p className={`font-bold ${compact ? 'text-xs mb-1.5' : 'text-sm mb-2.5'}`}>{prompt.text}</p>
        <div className="grid grid-cols-2 gap-2">
          {prompt.options.map((label) => (
            <button key={label} onClick={() => onChoose(label)} className={`cy-btn bg-white px-2 text-xs ${compact ? 'py-1' : 'py-2'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- screen ----------

export function Gameplay() {
  const { state, dispatch } = useGame();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [questsOpen, setQuestsOpen] = useState(false);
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

  return (
    <div className="cyber h-[calc(100dvh-4rem-1px)] overflow-hidden flex flex-col gap-2 sm:gap-3 p-2 sm:p-3 lg:p-4">
      {countdownActive && <CountdownRing seconds={mechanic.type === 'countdown' ? mechanic.params.seconds : 8} onDone={() => setCountdownActive(false)} />}
      <Hud game={game} objectives={objectives} onToggleQuests={() => setQuestsOpen((o) => !o)} onPause={() => dispatch({ type: 'SET_PAUSED', paused: true })} />

      <div className="flex-1 min-h-0 grid grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_360px] gap-2 sm:gap-3">
        <CompanyStory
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

        {/* right rail, top to bottom: Next Day, squad, street feed, market pulse */}
        <aside className="hidden lg:flex flex-col gap-3 min-h-0 overflow-hidden pr-[5px] pb-[5px]">
          <NextDayButton game={game} disabled={nextDisabled} onNext={nextDay} />
          {showPrompt && activePrompt ? (
            <DecisionCard prompt={activePrompt} onChoose={dismissPrompt} />
          ) : (
            <SquadList game={game} activeIndex={safeIndex} onSelect={selectIndex} />
          )}
          <LiveFeed log={log} />
          <MarketPulse game={game} regime={regime} mission={mission} newsStorm={inNewsStormWindow} hypeOn={hypeOn} />
        </aside>
      </div>

      {/* phones: next day (or a gut check) under the card */}
      <div className="lg:hidden flex-none">
        {showPrompt && activePrompt ? (
          <DecisionCard prompt={activePrompt} onChoose={dismissPrompt} compact />
        ) : (
          <NextDayButton game={game} disabled={nextDisabled} onNext={nextDay} />
        )}
      </div>

      {/* news carousel, always at the very bottom, never over the game */}
      <NewsCarousel items={news} regime={regime} mission={mission} />

      {questsOpen && <QuestsPanel objectives={objectives} justCompleted={justCompleted} onClose={() => setQuestsOpen(false)} />}
      {game.pendingCheckIn && <CheckInModal />}
      {state.paused && !game.pendingCheckIn && <PauseOverlay />}
    </div>
  );
}
