import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { regimeForTurn } from '../engine/regimes';
import { MISSION_COPY } from '../engine/missionCopy';
import { isTradingHalted, portfolioValue } from '../engine/simulation';
import { computeObjectives } from '../engine/objectives';
import { computeBiasScores, BIAS_META, type BiasKey } from '../engine/scoring';
import { biasInsightText } from '../engine/insightText';
import { computeLiveAchievements } from '../engine/liveAchievements';
import { pickBehavioralPrompt, type BehavioralPrompt } from '../engine/behavioralPrompts';
import { useGame } from '../state/GameContext';
import { ScoreBar, ScoreColor } from '../components/ui';
import { IndexChart } from '../components/IndexChart';
import { Sparkline } from '../components/Sparkline';
import { ToastStack, type ToastItem } from '../components/Toast';
import { Sidebar, type GameplayTab } from '../components/Sidebar';
import { CountdownRing } from '../components/CountdownRing';
import { QuantityStepper } from '../components/QuantityStepper';
import { CheckInModal } from './CheckInModal';
import { PauseOverlay } from './PauseOverlay';
import type { CheckIn, GameState, Regime, Stock } from '../engine/types';

const HYPE_LINES = [
  "Someone just turned $500 into $5,000 overnight. Are you missing this?",
  'A trader in the group chat says they "figured out the pattern." Everyone believes them.',
  "It's up again. It's always up. Why would you sell?",
];

// ---------- regime -> mission copy (UI-only, additive; engine files untouched) ----------

const OBJECTIVE_SLUG: Record<Regime, string> = {
  calm: 'BUILD_POSITION',
  euphoria: 'STAY_DISCIPLINED',
  crash: 'PROTECT_CAPITAL',
  bottom: 'AVOID_WHIPSAW',
  recovery: 'HOLD_CONVICTION',
  rally: 'SECURE_GAINS',
};

const VOL_LABEL: Record<GameState['volState'], string> = { Calm: 'LOW', Normal: 'NORMAL', Turbulent: 'HIGH' };
const VOL_TONE: Record<GameState['volState'], string> = {
  Calm: 'bg-good-dim text-good',
  Normal: 'bg-warn-dim text-warn',
  Turbulent: 'bg-bad-dim text-bad',
};

const TONE_BORDER: Record<string, string> = {
  good: 'border-good',
  bad: 'border-bad',
  warn: 'border-warn',
  primary: 'border-primary',
  accent: 'border-accent',
  muted: 'border-arcade-border',
};

interface LogEntry {
  id: string;
  turn: number;
  icon: string;
  message: string;
  kind: 'trade' | 'news' | 'earnings' | 'regime';
}

function StatBlock({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  return (
    <div>
      <div className="text-[10px] uppercase text-arcade-muted font-bold tracking-wide">{label}</div>
      <div className={`font-display font-extrabold text-lg ${tone === 'good' ? 'text-good' : tone === 'bad' ? 'text-bad' : ''}`}>
        {value}
      </div>
    </div>
  );
}

/** Compact sidebar widget -- objectives + live achievement merged into one
 *  small card so it reads as a secondary widget, not a panel competing with
 *  the chart for attention. */
function ProgressWidget({
  objectives,
  justCompleted,
  achievement,
}: {
  objectives: ReturnType<typeof computeObjectives>;
  justCompleted: Set<string>;
  achievement: ReturnType<typeof computeLiveAchievements>[number] | undefined;
}) {
  const doneCount = objectives.filter((o) => o.done).length;
  return (
    <div className="arcade-panel arcade-shadow-sm p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="text-[11px] font-bold uppercase tracking-wide text-arcade-muted">🎯 Objectives</div>
        <div className="text-[11px] font-bold text-primary">
          {doneCount}/{objectives.length}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {objectives.map((o) => (
          <div key={o.id} className={`flex items-center gap-2 text-xs ${justCompleted.has(o.id) ? 'anim-pop' : ''}`}>
            <span
              className={`flex-none w-4 h-4 rounded-full border flex items-center justify-center text-[9px] font-black transition-colors ${
                o.done ? 'bg-good border-good text-white' : 'border-arcade-border'
              }`}
            >
              {o.done ? '✓' : ''}
            </span>
            <span className={o.done ? 'font-medium' : 'text-arcade-muted'}>{o.label}</span>
          </div>
        ))}
      </div>

      {achievement && (
        <div key={achievement.id} className="anim-fade-up border-t border-arcade-border mt-3 pt-3">
          <div className="text-[10px] font-bold uppercase tracking-wide text-primary mb-1.5">Live Achievement</div>
          <div className="flex items-center gap-2">
            <div className="text-xl leading-none">{achievement.icon}</div>
            <div className="text-xs font-bold">{achievement.name}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function BehavioralPromptBanner({ prompt, onChoose }: { prompt: BehavioralPrompt; onChoose: (label: string) => void }) {
  return (
    <div className="anim-fade-up arcade-panel arcade-shadow-sm p-4 mb-4 bg-arcade-gray flex items-center justify-between gap-4 flex-wrap">
      <p className="text-sm font-semibold flex-1 min-w-[220px]">💭 {prompt.text}</p>
      <div className="flex gap-2">
        {prompt.options.map((label) => (
          <button
            key={label}
            onClick={() => onChoose(label)}
            className="arcade-btn arcade-press bg-white px-3 py-2 text-xs font-bold"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function TargetAssetPanel({
  game,
  selectedId,
  setSelectedId,
  onBuy,
  onSell,
  disabled,
}: {
  game: GameState;
  selectedId: string;
  setSelectedId: (id: string) => void;
  onBuy: (stock: Stock, qty: number) => void;
  onSell: (stock: Stock, qty: number) => void;
  disabled?: boolean;
}) {
  const [timeframe, setTimeframe] = useState<'1H' | '4H' | '1D'>('4H');
  const stock = game.stocks.find((s) => s.company.id === selectedId) ?? game.stocks[0];
  const chg =
    stock.priceHistory.length > 1
      ? (stock.priceHistory[stock.priceHistory.length - 1] / stock.priceHistory[stock.priceHistory.length - 2] - 1) * 100
      : 0;
  const windowSize = timeframe === '1H' ? 6 : timeframe === '4H' ? 12 : stock.priceHistory.length;
  const values = stock.priceHistory.slice(-windowSize);
  const affordable = Math.floor(game.cash / stock.price);

  return (
    <div className="arcade-panel arcade-shadow p-4 md:p-6">
      <div className="flex gap-1.5 flex-wrap mb-4">
        {game.stocks.map((s) => (
          <button
            key={s.company.id}
            onClick={() => setSelectedId(s.company.id)}
            className={`relative isolate arcade-pill arcade-press ${
              selectedId === s.company.id
                ? 'text-arcade-neon-text arcade-shadow-sm'
                : 'bg-arcade-gray text-arcade-ink hover:bg-arcade-border'
            }`}
          >
            {selectedId === s.company.id && (
              <motion.span
                layoutId="ticker-active-pill"
                className="absolute inset-0 bg-arcade-neon rounded-full -z-10"
                transition={{ duration: 0.2, ease: 'easeOut' }}
              />
            )}
            {s.company.ticker}
          </button>
        ))}
      </div>

      <div className="flex items-start justify-between flex-wrap gap-3 mb-1">
        <div>
          <div className="text-[11px] font-bold uppercase text-arcade-muted tracking-wide">Target Asset</div>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-display font-extrabold text-2xl">{stock.company.name}</span>
            <span className={`font-bold text-sm ${chg >= 0 ? 'text-good' : 'text-bad'}`}>
              {chg >= 0 ? '+' : ''}
              {chg.toFixed(2)}%
            </span>
          </div>
          <div className="text-xs text-arcade-muted mt-0.5">
            <span
              key={`price-${stock.company.id}-${game.turn}`}
              className={`inline-block rounded px-0.5 ${chg >= 0 ? 'anim-flash-good' : 'anim-flash-bad'}`}
            >
              ${stock.price.toFixed(2)}
            </span>{' '}
            &middot;{' '}
            {stock.qty > 0 ? `${stock.qty} sh held @ avg $${stock.avgCost.toFixed(2)}` : 'No position yet'}
          </div>
        </div>
        <div className="flex gap-1.5">
          {(['1H', '4H', '1D'] as const).map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`arcade-btn arcade-press px-3 py-1.5 text-xs ${
                timeframe === tf ? 'bg-arcade-neon text-arcade-neon-text' : 'bg-white text-arcade-ink'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      <div className="my-5">
        <IndexChart values={values} color={chg >= 0 ? '#1fa971' : '#e5484d'} height={260} />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <QuantityStepper
          max={affordable}
          tone="buy"
          actionLabel="Buy"
          disabled={disabled}
          helperText={affordable > 0 ? `You can afford up to ${affordable} sh` : 'Not enough cash to buy'}
          onExecute={(qty) => onBuy(stock, qty)}
        />
        <div className="flex flex-col gap-1.5">
          <QuantityStepper
            max={stock.qty}
            tone="sell"
            actionLabel="Sell"
            disabled={disabled}
            helperText={stock.qty > 0 ? `You hold ${stock.qty} sh` : 'No shares held'}
            onExecute={(qty) => onSell(stock, qty)}
          />
          <button
            disabled={disabled || stock.qty <= 0}
            onClick={() => onSell(stock, stock.qty)}
            className="arcade-btn arcade-shadow-sm arcade-press bg-arcade-border text-white py-2 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Sell All ({stock.qty})
          </button>
        </div>
      </div>
    </div>
  );
}

function TradeStockCard({
  stock,
  cash,
  onBuy,
  onSell,
  disabled,
}: {
  stock: Stock;
  cash: number;
  onBuy: (stock: Stock, qty: number) => void;
  onSell: (stock: Stock, qty: number) => void;
  disabled?: boolean;
}) {
  const chg =
    stock.priceHistory.length > 1
      ? (stock.priceHistory[stock.priceHistory.length - 1] / stock.priceHistory[stock.priceHistory.length - 2] - 1) * 100
      : 0;
  const affordable = Math.floor(cash / stock.price);

  return (
    <div className="arcade-panel arcade-shadow p-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="font-display font-bold text-sm">{stock.company.name}</div>
          <div className="text-[11px] text-arcade-muted">
            {stock.company.ticker} &middot; {stock.company.sector}
          </div>
        </div>
        <div className="text-right">
          <div className="font-bold">${stock.price.toFixed(2)}</div>
          <div className={`text-xs font-semibold ${chg >= 0 ? 'text-good' : 'text-bad'}`}>
            {chg >= 0 ? '+' : ''}
            {chg.toFixed(1)}%
          </div>
        </div>
      </div>
      {stock.qty > 0 && (
        <div className="text-xs text-arcade-muted mb-2">
          {stock.qty} sh &middot; avg ${stock.avgCost.toFixed(2)}
        </div>
      )}
      <div className="flex flex-col gap-3">
        <QuantityStepper
          max={affordable}
          tone="buy"
          actionLabel="Buy"
          disabled={disabled}
          helperText={affordable > 0 ? `Afford up to ${affordable} sh` : 'Not enough cash'}
          onExecute={(qty) => onBuy(stock, qty)}
        />
        <QuantityStepper
          max={stock.qty}
          tone="sell"
          actionLabel="Sell"
          disabled={disabled}
          helperText={stock.qty > 0 ? `Hold ${stock.qty} sh` : 'No shares held'}
          onExecute={(qty) => onSell(stock, qty)}
        />
        <button
          disabled={disabled || stock.qty <= 0}
          onClick={() => onSell(stock, stock.qty)}
          className="arcade-btn arcade-shadow-sm arcade-press bg-arcade-border text-white py-2 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Sell All ({stock.qty})
        </button>
      </div>
    </div>
  );
}

function PortfolioPanel({ game }: { game: GameState }) {
  const pv = portfolioValue(game);
  return (
    <div className="arcade-panel arcade-shadow p-5">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-5">
        <StatBlock label="Cash" value={`$${Math.round(game.cash).toLocaleString()}`} />
        <StatBlock label="Portfolio Value" value={`$${Math.round(pv).toLocaleString()}`} />
        <StatBlock label="Starting Cash" value={`$${game.startingCash.toLocaleString()}`} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase text-arcade-muted border-b-2 border-arcade-border">
              <th className="pb-2 font-bold">Company</th>
              <th className="pb-2 font-bold">Trend</th>
              <th className="pb-2 font-bold">Qty</th>
              <th className="pb-2 font-bold">Avg Cost</th>
              <th className="pb-2 font-bold">Price</th>
              <th className="pb-2 font-bold">Current Value</th>
              <th className="pb-2 font-bold">Gain/Loss</th>
              <th className="pb-2 font-bold">Profit %</th>
            </tr>
          </thead>
          <tbody>
            {game.stocks.map((s) => {
              const unrealPct = s.qty > 0 ? (s.price / s.avgCost - 1) * 100 : null;
              const currentValue = s.qty * s.price;
              const gainLoss = s.qty > 0 ? (s.price - s.avgCost) * s.qty : null;
              return (
                <tr key={s.company.id} className="border-b border-arcade-border/20">
                  <td className="py-2 font-semibold">{s.company.name}</td>
                  <td className="py-2">
                    <Sparkline values={s.priceHistory.slice(-10)} width={64} height={20} color={unrealPct != null && unrealPct < 0 ? '#e5484d' : '#1fa971'} />
                  </td>
                  <td className="py-2">{s.qty}</td>
                  <td className="py-2">{s.qty > 0 ? `$${s.avgCost.toFixed(2)}` : '—'}</td>
                  <td className="py-2">${s.price.toFixed(2)}</td>
                  <td className="py-2 font-semibold">{s.qty > 0 ? `$${Math.round(currentValue).toLocaleString()}` : '—'}</td>
                  <td className={`py-2 font-semibold ${gainLoss == null ? 'text-arcade-muted' : gainLoss >= 0 ? 'text-good' : 'text-bad'}`}>
                    {gainLoss == null ? '—' : `${gainLoss >= 0 ? '+' : ''}$${Math.round(gainLoss).toLocaleString()}`}
                  </td>
                  <td className={`py-2 font-semibold ${unrealPct == null ? 'text-arcade-muted' : unrealPct >= 0 ? 'text-good' : 'text-bad'}`}>
                    {unrealPct == null ? '—' : `${unrealPct >= 0 ? '+' : ''}${unrealPct.toFixed(1)}%`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function JournalPanel({ log, checkIns }: { log: LogEntry[]; checkIns: CheckIn[] }) {
  const byTurn = new Map<number, LogEntry[]>();
  log.forEach((entry) => {
    const arr = byTurn.get(entry.turn) ?? [];
    arr.push(entry);
    byTurn.set(entry.turn, arr);
  });
  const turns = Array.from(byTurn.keys()).sort((a, b) => b - a);

  return (
    <div className="arcade-panel arcade-shadow p-5 max-h-[600px] overflow-y-auto">
      {turns.length === 0 && (
        <div className="text-sm text-arcade-muted">No activity yet -- your story will show up here as you play.</div>
      )}
      <div className="flex flex-col">
        {turns.map((turn, i) => {
          const checkIn = checkIns.find((c) => c.turn === turn);
          return (
            <div key={turn} className={`relative pl-5 pb-5 ${i < turns.length - 1 ? 'border-l-2 border-arcade-border/30' : ''}`}>
              <div className="absolute -left-[7px] top-0 w-3 h-3 rounded-full bg-arcade-purple border-2 border-arcade-border" />
              <div className="text-xs font-extrabold uppercase tracking-wide text-arcade-muted mb-1.5">Day {turn}</div>
              <div className="flex flex-col gap-1.5">
                {byTurn.get(turn)!.map((entry) => (
                  <div key={entry.id} className="flex items-start gap-2 text-sm">
                    <span className="text-base leading-none">{entry.icon}</span>
                    <span className="whitespace-pre-line leading-snug">{entry.message}</span>
                  </div>
                ))}
                {checkIn && (
                  <div className="text-xs text-arcade-muted italic mt-0.5">
                    🧠 Confidence: {checkIn.confidence}% &middot; Feeling: {checkIn.emotion}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InsightsPanel({ game }: { game: GameState }) {
  const scores = useMemo(() => computeBiasScores(game), [game]);
  const entries = Object.entries(scores) as [BiasKey, number | null][];
  return (
    <div className="arcade-panel arcade-shadow p-5">
      <div className="text-xs font-extrabold uppercase tracking-wide text-arcade-muted mb-4">
        Live behavior read -- updates as you play
      </div>
      <div className="grid sm:grid-cols-2 gap-5">
        {entries.map(([k, v]) => (
          <div key={k}>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="font-semibold">
                {BIAS_META[k].icon} {BIAS_META[k].label}
              </span>
              <span className={`font-bold ${ScoreColor(v)}`}>{v == null ? '—' : `${Math.round(v)}%`}</span>
            </div>
            <ScoreBar value={v} />
            <p className="text-xs text-arcade-muted mt-1.5 leading-relaxed">{biasInsightText(k, v)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Cash/Portfolio already live in the HUD strip -- this strip only adds what
 *  the HUD doesn't show: a quick trade + news feed. */
function ActivityStrip({ game, log }: { game: GameState; log: LogEntry[] }) {
  const recentTrades = game.trades.slice(-5).reverse();
  const recentNews = log.filter((e) => e.kind !== 'trade').slice(-4).reverse();

  return (
    <div className="arcade-panel arcade-shadow-sm p-4 mt-4">
      <div className="text-[11px] font-bold uppercase tracking-wide text-arcade-muted mb-3">Recent Activity</div>
      {recentTrades.length === 0 && recentNews.length === 0 && <div className="text-sm text-arcade-muted">Nothing yet.</div>}
      <div className="flex flex-col gap-1.5 max-h-32 overflow-y-auto">
        {recentTrades.map((t, i) => {
          const s = game.stocks.find((x) => x.company.id === t.stockId);
          return (
            <div key={`t${i}`} className="text-xs flex justify-between gap-2">
              <span>
                {t.side === 'buy' ? '🟢 Bought' : '🔴 Sold'} {t.qty} {s?.company.ticker}
              </span>
              <span className="text-arcade-muted flex-none">Day {t.turn}</span>
            </div>
          );
        })}
        {recentNews.map((n) => (
          <div key={n.id} className="text-xs flex justify-between gap-2">
            <span className="truncate">
              {n.icon} {n.message.split('\n')[0]}
            </span>
            <span className="text-arcade-muted flex-none">Day {n.turn}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Gameplay() {
  const { state, dispatch } = useGame();
  const [tab, setTab] = useState<GameplayTab>('terminal');
  const [selectedStockId, setSelectedStockId] = useState<string>('');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [activePrompt, setActivePrompt] = useState<BehavioralPrompt | null>(null);
  const [justCompleted, setJustCompleted] = useState<Set<string>>(new Set());
  const [countdownActive, setCountdownActive] = useState(false);
  const [achievementPopup, setAchievementPopup] = useState<ReturnType<typeof computeLiveAchievements>[number] | null>(null);
  const lastHandledTurn = useRef(-1);
  const lastTradeCount = useRef(0);
  const prevObjectiveDone = useRef<Set<string>>(new Set());
  const prevAchievementIds = useRef<Set<string>>(new Set());
  const hypeRemaining = useRef<number | null>(null);
  const wasHalted = useRef(false);

  const game = state.game;

  const MAX_TOASTS = 3;
  const pushToast = (tone: ToastItem['tone'], message: string, important = false, category?: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, tone, message, important, category }].slice(-MAX_TOASTS));
  };
  const dismissToast = (id: string) => setToasts((prev) => prev.filter((x) => x.id !== id));

  useEffect(() => {
    if (game && !selectedStockId && game.stocks.length > 0) {
      setSelectedStockId(game.stocks[0].company.id);
    }
  }, [game, selectedStockId]);

  // scenario/news/earnings events -> toast + permanent journal log + occasional behavioral prompt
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
      const fresh: ToastItem[] = game.turnEvents.map((e) => ({
        id: e.id,
        tone: e.tone,
        message: e.message,
        important: e.kind === 'regime' && e.tone === 'bad',
        category: categoryFor(e.kind, e.tone),
      }));
      setToasts((prev) => [...prev, ...fresh].slice(-MAX_TOASTS));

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
        pushToast('good', `📣 ${line}`, true, 'Hype');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.turn]);

  // trade confirmation toasts + permanent journal log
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
      pushToast(t.side === 'buy' ? 'good' : 'neutral', `${verb} ${t.qty} sh of ${name} @ $${t.price.toFixed(2)}`, false, 'Trade');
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
  const spotlightAchievement = liveAchievements[liveAchievements.length - 1];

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
        if (obj) pushToast('good', `Objective complete: ${obj.label}`, false, 'Milestone');
      });
      const t = setTimeout(() => setJustCompleted(new Set()), 900);
      prevObjectiveDone.current = nowDone;
      return () => clearTimeout(t);
    }
    prevObjectiveDone.current = nowDone;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objectives]);

  // achievement popup: fire once the first time a new (non-fallback) achievement id appears
  useEffect(() => {
    const real = liveAchievements.filter((a) => a.id !== 'rookie');
    const nowIds = new Set(real.map((a) => a.id));
    const firstNew = real.find((a) => !prevAchievementIds.current.has(a.id));
    if (firstNew) {
      setAchievementPopup(firstNew);
      const t = setTimeout(() => setAchievementPopup(null), 3200);
      prevAchievementIds.current = nowIds;
      return () => clearTimeout(t);
    }
    prevAchievementIds.current = nowIds;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveAchievements]);

  // trading-halt start/stop notification -- purely informational, mirrors the persistent banner
  useEffect(() => {
    if (!game) return;
    const nowHalted = isTradingHalted(game);
    if (nowHalted && !wasHalted.current) {
      pushToast('bad', '⛔ Trading halted -- circuit breakers are in effect.', true, 'Market-Moving');
    } else if (!nowHalted && wasHalted.current) {
      pushToast('good', '✅ Trading has reopened.', true, 'Market-Moving');
    }
    wasHalted.current = nowHalted;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.turn]);

  if (!game) return null;

  const regime = regimeForTurn(game.segments, Math.max(game.turn, 1));
  const narrativeOverride = game.scenario.narrative[regime];
  const mission = narrativeOverride
    ? { ...MISSION_COPY[regime], narrative: narrativeOverride.lines, title: narrativeOverride.title }
    : MISSION_COPY[regime];
  const halted = isTradingHalted(game);
  const { mechanic } = game.scenario;
  const inNewsStormWindow = mechanic.type === 'newsStorm' && regime === mechanic.duringRegime;

  // Debugged root cause (previous pass): buy()/sell() in the engine correctly
  // clamp an impossible request down to 0 and no-op -- but nothing told the
  // player WHY. Every trade goes through here first so a failure is always
  // explained instead of silently doing nothing.
  const attemptBuy = (stock: Stock, requestedQty: number) => {
    if (halted) {
      pushToast('bad', 'Trading is halted right now -- circuit breakers are in effect.', true);
      return;
    }
    if (game.cash < stock.price) {
      pushToast('bad', `Not enough cash to buy ${stock.company.ticker}.`);
      return;
    }
    const qty = Math.max(0, Math.floor(requestedQty));
    if (qty <= 0) {
      pushToast('bad', 'Enter a quantity greater than zero.');
      return;
    }
    dispatch({ type: 'BUY', stockId: stock.company.id, qty });
  };

  const attemptSell = (stock: Stock, requestedQty: number) => {
    if (halted) {
      pushToast('bad', 'Trading is halted right now -- circuit breakers are in effect.', true);
      return;
    }
    if (stock.qty <= 0) {
      pushToast('bad', `You don't own enough ${stock.company.ticker} shares to sell.`);
      return;
    }
    const qty = Math.max(0, Math.floor(requestedQty));
    if (qty <= 0) {
      pushToast('bad', 'Enter a quantity greater than zero.');
      return;
    }
    dispatch({ type: 'SELL', stockId: stock.company.id, qty });
  };

  const dismissPrompt = (label: string) => {
    if (activePrompt) {
      setLog((prev) => [
        ...prev,
        { id: `prompt-${activePrompt.id}-${prev.length}`, turn: game.turn, icon: '💭', message: `"${label}" -- ${activePrompt.text}`, kind: 'regime' },
      ]);
    }
    setActivePrompt(null);
  };

  return (
    <div className="arcade min-h-screen flex">
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      {countdownActive && <CountdownRing seconds={mechanic.type === 'countdown' ? mechanic.params.seconds : 8} onDone={() => setCountdownActive(false)} />}
      {achievementPopup && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <div className="anim-modal-in anim-achievement-glow arcade-panel arcade-shadow bg-arcade-ink border-arcade-neon px-5 py-3 flex items-center gap-3">
            <div className="text-3xl leading-none">{achievementPopup.icon}</div>
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-wide text-arcade-neon">Achievement unlocked</div>
              <div className="font-display font-extrabold text-white text-sm">{achievementPopup.name}</div>
            </div>
          </div>
        </div>
      )}
      <Sidebar active={tab} onSelect={setTab} onEndSession={() => dispatch({ type: 'RESTART' })} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* HUD strip -- Day/progress, cash & portfolio at a glance, session controls */}
        <div className="sticky top-0 z-20 bg-arcade-surface border-b border-arcade-border px-4 md:px-6 py-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-4 md:gap-6 flex-wrap">
              <div>
                <div className="text-[10px] text-arcade-muted font-bold uppercase">Day</div>
                <div key={`turn-${game.turn}`} className="anim-pop font-display font-extrabold text-sm">
                  {game.turn}/{game.sessionLength.turns}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-arcade-muted font-bold uppercase">Cash</div>
                <div key={`cash-${game.trades.length}`} className="anim-pop font-display font-extrabold text-sm">
                  ${Math.round(game.cash).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-arcade-muted font-bold uppercase">Holdings</div>
                <div key={`hold-${game.trades.length}`} className="anim-pop font-display font-extrabold text-sm">
                  {game.stocks.filter((s) => s.qty > 0).length} stocks
                </div>
              </div>
              <div className="opacity-70">
                <div className="text-[10px] text-arcade-muted font-bold uppercase">Portfolio (info only)</div>
                <div key={`pv-${game.turn}`} className="anim-pop font-display font-bold text-sm">
                  ${Math.round(portfolioValue(game)).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-arcade-muted font-bold uppercase">Mirror Index</div>
                <div key={`idx-${game.turn}`} className="anim-pop font-display font-extrabold text-sm">
                  {Math.round(game.indexValue)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-none">
              <button
                onClick={() => dispatch({ type: 'SET_PAUSED', paused: true })}
                disabled={!!game.pendingCheckIn}
                aria-label="Pause game"
                className="arcade-btn arcade-shadow-sm arcade-press bg-arcade-gray text-arcade-ink px-3 py-2.5 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ⏸️
              </button>
              <button
                onClick={() => dispatch({ type: 'NEXT_TURN' })}
                disabled={!!game.pendingCheckIn || state.paused}
                className="arcade-btn arcade-shadow arcade-press bg-primary text-white px-5 py-2.5 text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {game.turn === 0 ? 'Start Trading →' : 'Next Day →'}
              </button>
            </div>
          </div>
          <div className="h-1.5 bg-arcade-gray rounded-full mt-3 overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
              style={{ width: `${Math.min(100, (game.turn / game.sessionLength.turns) * 100)}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {/* situation card -- mission narrative, market state, halt banner, all in one place */}
          <div className="arcade-panel arcade-shadow-sm p-4 md:p-5 mb-4">
            <h1 className="font-display font-extrabold text-lg md:text-xl tracking-tight flex items-center gap-2">
              <span className="text-xl">{mission.emoji}</span> {mission.title}
            </h1>
            <div className="flex flex-wrap gap-2 mt-3 mb-1">
              <span className={`arcade-pill ${VOL_TONE[game.volState]}`}>Volatility: {VOL_LABEL[game.volState]}</span>
              <span className="arcade-pill bg-primary-dim text-primary">Objective: {OBJECTIVE_SLUG[regime]}</span>
              {inNewsStormWindow && (
                <span className="arcade-pill bg-bad-dim text-bad anim-halt-pulse">🔔 High alert volume</span>
              )}
              {mechanic.type === 'hype' && regime === mechanic.duringRegime && (
                <span className="arcade-pill bg-good-dim text-good">📣 Crowd hype rising</span>
              )}
            </div>
            {halted && (
              <div className="anim-fade-up anim-halt-pulse rounded-xl border border-bad bg-bad-dim px-4 py-3 mt-3 flex items-center gap-2.5">
                <span className="text-xl leading-none">⛔</span>
                <div>
                  <div className="font-display font-extrabold text-sm text-bad">Trading Halted</div>
                  <div className="text-xs text-arcade-ink/70">Circuit breakers have frozen the market. You can only watch until it lifts.</div>
                </div>
              </div>
            )}
            {tab === 'terminal' && (
              <div
                key={`narrative-${regime}`}
                className={`anim-fade-up text-sm text-arcade-ink/80 leading-relaxed max-w-2xl border-l-2 pl-3 mt-3 transition-colors duration-500 ${TONE_BORDER[mission.tone] ?? 'border-arcade-border'}`}
              >
                {mission.narrative.map((line, i) => (
                  <p key={i} className={i === mission.narrative.length - 1 ? 'italic font-semibold mt-1' : ''}>
                    {line}
                  </p>
                ))}
              </div>
            )}
          </div>

          {tab === 'terminal' && activePrompt && <BehavioralPromptBanner prompt={activePrompt} onChoose={dismissPrompt} />}

          <div className="grid grid-cols-1 xl:grid-cols-[1fr_280px] gap-4">
            <div className="min-w-0">
              {tab === 'terminal' && (
                <TargetAssetPanel
                  game={game}
                  selectedId={selectedStockId || game.stocks[0]?.company.id}
                  setSelectedId={setSelectedStockId}
                  onBuy={attemptBuy}
                  onSell={attemptSell}
                  disabled={halted || state.paused}
                />
              )}
              {tab === 'trade' && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {game.stocks.map((s) => (
                    <TradeStockCard
                      key={s.company.id}
                      stock={s}
                      cash={game.cash}
                      onBuy={attemptBuy}
                      onSell={attemptSell}
                      disabled={halted || state.paused}
                    />
                  ))}
                </div>
              )}
              {tab === 'portfolio' && <PortfolioPanel game={game} />}
              {tab === 'journal' && <JournalPanel log={log} checkIns={game.checkIns} />}
              {tab === 'insights' && <InsightsPanel game={game} />}

              {tab === 'terminal' && <ActivityStrip game={game} log={log} />}
            </div>

            <div className="flex flex-col gap-4">
              <ProgressWidget objectives={objectives} justCompleted={justCompleted} achievement={spotlightAchievement} />
            </div>
          </div>
        </div>
      </div>

      {game.pendingCheckIn && <CheckInModal />}
      {state.paused && !game.pendingCheckIn && <PauseOverlay />}
    </div>
  );
}
