import type { ReactNode } from 'react';
import { BIAS_META, computeBiasScores, EMOTIONS, pickArchetypeBadge, type ArchetypeBadge, type BiasKey, type BiasScores } from '../engine/scoring';
import { REGIME_LABEL } from '../engine/regimes';
import { useGame } from '../state/GameContext';
import { Button, Card, ScoreBand, ScoreBar, ScoreColor } from '../components/ui';
import type { Regime, Trade } from '../engine/types';
import { clockAt } from '../engine/marketClock';

// One-sentence, rule-based explanation of *how* each score is derived --
// purely a documentation layer over scoring.ts's existing math, written fresh
// for this page and not read by the engine.
const METHODOLOGY: Record<BiasKey, string> = {
  panicSelling: 'Measures what share of your sells landed inside the crash window versus what would be expected if selling were spread evenly across the season.',
  fomo: 'Checks how often a buy came right after a stock had already run up 8%+ over the previous few hours.',
  lossAversion: 'Compares how long you held losing positions versus winning ones before closing them.',
  sunkCost: 'Tracks how often you added to a position that was already down 15%+ from your average cost.',
  overconfidence: 'Compares your trading frequency during calm conditions against your frequency during the hype window.',
  exuberance: 'Checks whether trades placed right after a high-intensity joy/anticipation check-in were oversized relative to your average trade.',
  familiarity: 'Combines how spread out your money was across sectors with how concentrated it was in a single pick.',
  patience: 'Compares your average holding length for closed positions against roughly a third of the season length.',
};

const REGIME_TONE: Record<Regime, { bg: string; text: string }> = {
  calm: { bg: 'bg-good-dim', text: 'text-good' },
  euphoria: { bg: 'bg-warn-dim', text: 'text-warn' },
  crash: { bg: 'bg-bad-dim', text: 'text-bad' },
  bottom: { bg: 'bg-surface-2', text: 'text-muted' },
  recovery: { bg: 'bg-primary-dim', text: 'text-primary' },
  rally: { bg: 'bg-accent-dim', text: 'text-accent' },
};

function Reveal({ index, children, className = '' }: { index: number; children: ReactNode; className?: string }) {
  return (
    <div className={`anim-fade-up ${className}`} style={{ animationDelay: `${index * 70}ms` }}>
      {children}
    </div>
  );
}

function SectionHeading({ step, title, icon }: { step: string; title: string; icon: string }) {
  return (
    <div className="flex items-center gap-2.5 mb-4">
      <span className="text-[10px] font-bold text-muted tracking-wide">{step}</span>
      <div className="h-px flex-none w-3 bg-border" />
      <h2 className="font-display font-extrabold text-lg flex items-center gap-1.5">
        <span className="text-base">{icon}</span> {title}
      </h2>
    </div>
  );
}

// Purely a display-layer synthesis over already-computed scores, rule-based
// templating, no new scoring math, nothing AI-generated.
function buildInvestorProfileSummary(scores: BiasScores, badge: ArchetypeBadge, tradeCount: number): string {
  const entries = (Object.entries(scores) as [BiasKey, number | null][]).filter(([, v]) => v !== null) as [BiasKey, number][];
  if (entries.length === 0) {
    return "Not enough trades happened this season to build a full profile. Play another round to see your patterns emerge.";
  }
  const sorted = entries.slice().sort((a, b) => a[1] - b[1]);
  const [weakestKey, weakestVal] = sorted[0];
  const [strongestKey, strongestVal] = sorted[sorted.length - 1];

  const strongestLine = `Your steadiest trait this season was ${BIAS_META[strongestKey].label.toLowerCase()} (${Math.round(strongestVal)}/100), ${ScoreBand(strongestVal)?.toLowerCase()} and consistent.`;
  const weakestLine =
    weakestKey === strongestKey
      ? ''
      : ` The area with the most room to grow was ${BIAS_META[weakestKey].label.toLowerCase()} (${Math.round(weakestVal)}/100).`;
  const badgeLine = ` Overall, this season's read is "${badge.name}": ${badge.description}`;

  return `Across ${tradeCount} trade${tradeCount === 1 ? '' : 's'}, ${strongestLine}${weakestLine}${badgeLine}`;
}

interface TimelineRow {
  day: number;
  order: number;
  kind: 'trade' | 'marker';
  trade?: Trade & { ticker: string };
  marker?: { icon: string; label: string; tone: Regime };
}

export function DetailedAnalysis({ onBack }: { onBack: () => void }) {
  const { state } = useGame();
  const game = state.game;
  if (!game) return null;

  const scores = computeBiasScores(game);
  const badge = pickArchetypeBadge(scores);
  const scenario = game.scenario;

  const entries = (Object.entries(scores) as [BiasKey, number | null][]).filter(([, v]) => v !== null) as [BiasKey, number][];
  const sorted = entries.slice().sort((a, b) => a[1] - b[1]);
  const weakestKey = sorted[0]?.[0];
  const strongestKey = sorted[sorted.length - 1]?.[0];

  // Timeline: interleave real trades with a couple of scenario markers (crash/recovery
  // begin, trading-halt window) so the important moments are visually called out --
  // purely a display merge, reads the same segments/trades the engine already produced.
  const rows: TimelineRow[] = game.trades.map((t, i) => {
    const stock = game.stocks.find((s) => s.company.id === t.stockId);
    return { day: t.turn, order: i, kind: 'trade', trade: { ...t, ticker: stock?.company.ticker ?? t.stockId } };
  });

  const crashSeg = game.segments.find((s) => s.regime === 'crash');
  if (crashSeg) rows.push({ day: crashSeg.fromTurn, order: -1, kind: 'marker', marker: { icon: '🔻', label: 'Crash begins', tone: 'crash' } });
  const recoverySeg = game.segments.find((s) => s.regime === 'recovery');
  if (recoverySeg) rows.push({ day: recoverySeg.fromTurn, order: -1, kind: 'marker', marker: { icon: '🌱', label: 'Recovery begins', tone: 'recovery' } });
  if (scenario.mechanic.type === 'tradingHalt' && crashSeg) {
    const haltEnd = crashSeg.fromTurn + (scenario.mechanic.params.haltDays ?? 1) - 1;
    rows.push({
      day: crashSeg.fromTurn,
      order: -2,
      kind: 'marker',
      marker: { icon: '⛔', label: `Trading halted until ${clockAt(haltEnd + 1, game.sessionLength.turns)}`, tone: 'crash' },
    });
  }
  rows.sort((a, b) => a.day - b.day || a.order - b.order);

  return (
    <div className="max-w-4xl xl:max-w-5xl mx-auto py-10 px-6">
      <Reveal index={0} className="mb-6">
        <button onClick={onBack} className="text-sm font-semibold text-muted hover:text-ink mb-3 inline-flex items-center gap-1.5">
          ← Back to summary
        </button>
        <h1 className="font-display text-2xl font-bold mb-1">Detailed Analysis</h1>
        <p className="text-muted text-sm">Every section below is rule-based and computed only from your trade log. Nothing here is AI-generated.</p>
      </Reveal>

      {/* Scenario Summary */}
      <Reveal index={1} className="mb-8">
        <SectionHeading step="01" title="Scenario Summary" icon="🗺️" />
        <Card>
          <div className="flex items-start gap-3">
            <div className="text-3xl leading-none">{scenario.icon}</div>
            <div>
              <div className="font-display font-bold">{scenario.name}</div>
              <div className="text-xs text-muted mt-1">{scenario.eraLabel}</div>
              <p className="text-sm text-ink/80 mt-2 leading-relaxed">{scenario.briefing.headline}</p>
            </div>
          </div>
        </Card>
      </Reveal>

      {/* Behavioral Profile */}
      <Reveal index={2} className="mb-8">
        <SectionHeading step="02" title="Behavioral Profile" icon="🧠" />
        <Card className="mb-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Investor profile</div>
          <p className="text-sm leading-relaxed">{buildInvestorProfileSummary(scores, badge, game.trades.length)}</p>
        </Card>
        <Card>
          <div className="flex flex-col gap-5">
            {(Object.entries(scores) as [BiasKey, number | null][]).map(([k, v]) => {
              const isStrongest = k === strongestKey;
              const isWeakest = k === weakestKey && weakestKey !== strongestKey;
              return (
                <div key={k} className={isStrongest || isWeakest ? 'rounded-xl -m-2 p-2' : ''} style={isStrongest ? { background: 'var(--color-good-dim)' } : isWeakest ? { background: 'var(--color-bad-dim)' } : undefined}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-semibold flex items-center gap-1.5">
                      {BIAS_META[k].icon} {BIAS_META[k].label}
                      {isStrongest && <span className="text-[10px] font-bold uppercase text-good">Strongest</span>}
                      {isWeakest && <span className="text-[10px] font-bold uppercase text-bad">Weakest</span>}
                    </span>
                    <span className="text-right">
                      <span className={`font-bold ${ScoreColor(v)}`}>{v == null ? '—' : Math.round(v)}</span>
                      {ScoreBand(v) && <span className={`ml-1.5 text-[10px] font-semibold uppercase tracking-wide ${ScoreColor(v)}`}>{ScoreBand(v)}</span>}
                    </span>
                  </div>
                  <ScoreBar value={v} />
                  <p className="text-xs text-muted leading-relaxed mt-1.5">{METHODOLOGY[k]}</p>
                </div>
              );
            })}
          </div>
        </Card>
      </Reveal>

      {/* Trade Timeline */}
      <Reveal index={3} className="mb-8">
        <SectionHeading step="03" title="Trade Timeline" icon="📈" />
        <Card>
          {rows.length === 0 ? (
            <div className="text-sm text-muted">No trades were made this season.</div>
          ) : (
            <div className="flex flex-col max-h-96 overflow-y-auto">
              {rows.map((row, i) => {
                if (row.kind === 'marker' && row.marker) {
                  const tone = REGIME_TONE[row.marker.tone];
                  return (
                    <div key={`m-${i}`} className={`flex items-center gap-2.5 text-sm py-2 px-2 rounded-lg my-1 ${tone.bg}`}>
                      <span className="text-base leading-none">{row.marker.icon}</span>
                      <span className={`font-semibold ${tone.text}`}>{row.marker.label}</span>
                      <span className="text-xs text-muted ml-auto flex-none">{clockAt(row.day, game.sessionLength.turns)}</span>
                    </div>
                  );
                }
                const t = row.trade!;
                const tone = REGIME_TONE[t.regimeAtTrade];
                return (
                  <div key={`t-${i}`} className={`flex items-center justify-between text-sm py-2 px-2 ${i % 2 === 1 ? 'bg-surface-2/60' : ''}`}>
                    <span className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase rounded-full px-2 py-0.5 ${t.side === 'buy' ? 'bg-good-dim text-good' : 'bg-bad-dim text-bad'}`}>
                        {t.side === 'buy' ? '🟢 Buy' : '🔴 Sell'}
                      </span>
                      {t.qty} {t.ticker} @ ${t.price.toFixed(2)}
                    </span>
                    <span className="flex items-center gap-2 flex-none">
                      <span className={`text-[10px] font-semibold uppercase rounded-full px-2 py-0.5 ${tone.bg} ${tone.text}`}>{REGIME_LABEL[t.regimeAtTrade]}</span>
                      <span className="text-xs text-muted">{clockAt(row.day, game.sessionLength.turns)}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </Reveal>

      {/* Emotion Timeline */}
      <Reveal index={4} className="mb-6">
        <SectionHeading step="04" title="Emotion Timeline" icon="💭" />
        <Card>
          {game.checkIns.length === 0 ? (
            <div className="text-sm text-muted">No check-ins were recorded this season.</div>
          ) : (
            <div className="flex flex-col">
              {game.checkIns.map((c, i) => {
                const emotion = EMOTIONS.find((e) => e.key === c.emotion);
                return (
                  <div key={i} className={`flex items-center justify-between text-sm py-2 px-2 ${i % 2 === 1 ? 'bg-surface-2/60' : ''}`}>
                    <span className="flex items-center gap-2">
                      <span className="text-base leading-none">{emotion?.icon}</span>
                      {emotion?.label} &middot; intensity {c.intensity}/5
                    </span>
                    <span className="flex items-center gap-2 flex-none">
                      <span className="w-16 h-1.5 rounded-full bg-surface-2 overflow-hidden">
                        <span className="block h-full bg-primary rounded-full" style={{ width: `${c.confidence}%` }} />
                      </span>
                      <span className="text-xs text-muted w-16 text-right">{clockAt(c.turn, game.sessionLength.turns)}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </Reveal>

      <Reveal index={5}>
        <Button variant="ghost" onClick={onBack}>
          ← Back to summary
        </Button>
      </Reveal>
    </div>
  );
}
