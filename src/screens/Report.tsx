import type { ReactNode } from 'react';
import {
  BIAS_META,
  computeBiasScores,
  computeEmotionWheel,
  computeSeasonSummary,
  EMOTIONS,
  pickArchetypeBadge,
  type BiasKey,
} from '../engine/scoring';
import { portfolioValue } from '../engine/simulation';
import { useGame } from '../state/GameContext';
import { Button, Card, ScoreBand, ScoreBar, ScoreColor } from '../components/ui';
import { RadarChart } from '../components/RadarChart';
import { downloadShareCard } from '../lib/shareCard';
import { downloadReportPdf } from '../lib/pdfReport';
import { clockAt, SESSION_HOURS_LABEL } from '../engine/marketClock';

function Reveal({ index, children, className = '' }: { index: number; children: ReactNode; className?: string }) {
  return (
    <div className={`anim-fade-up ${className}`} style={{ animationDelay: `${index * 80}ms` }}>
      {children}
    </div>
  );
}

function BiasCard({ biasKey, value }: { biasKey: BiasKey; value: number | null }) {
  const meta = BIAS_META[biasKey];
  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xl mb-1">{meta.icon}</div>
          <div className="font-semibold text-sm">{meta.label}</div>
        </div>
        <div className="text-right">
          <div className={`text-xl font-bold leading-none ${ScoreColor(value)}`}>{value === null ? '—' : Math.round(value)}</div>
          {ScoreBand(value) && <div className={`text-[10px] font-semibold uppercase tracking-wide mt-1 ${ScoreColor(value)}`}>{ScoreBand(value)}</div>}
        </div>
      </div>
      <div className="text-xs text-muted italic mt-2 mb-2">"{meta.question}"</div>
      <ScoreBar value={value} />
      {value === null && <div className="text-xs text-muted mt-2">Not enough data this round.</div>}
    </Card>
  );
}

export function Report({ onViewDetailed }: { onViewDetailed: () => void }) {
  const { state, dispatch } = useGame();
  if (!state.game) return null;
  const game = state.game;
  const playerName = state.playerName?.trim() ?? '';

  const scores = computeBiasScores(game);
  const wheel = computeEmotionWheel(game.checkIns);
  const badge = pickArchetypeBadge(scores);
  const summary = computeSeasonSummary(game, portfolioValue);

  const entries = (Object.entries(scores) as [BiasKey, number | null][]).filter(([, v]) => v !== null) as [BiasKey, number][];
  const sorted = entries.slice().sort((a, b) => a[1] - b[1]);
  const growth = sorted.slice(0, 2);
  const strengths = sorted.slice(-2).reverse();
  const usedKeys = new Set([...growth.map((g) => g[0]), ...strengths.map((s) => s[0])]);
  const rest = (Object.entries(scores) as [BiasKey, number | null][]).filter(([k]) => !usedKeys.has(k));

  const radarAxes = EMOTIONS.map((e) => ({ key: e.key, label: `${e.icon} ${e.label}`, value: wheel[e.key] }));

  const share = () => {
    downloadShareCard({
      playerName,
      badge,
      tradeCount: summary.tradeCount,
      turns: game.sessionLength.turns,
      strengths: strengths.map(([k, v]) => ({ label: BIAS_META[k].label, icon: BIAS_META[k].icon, value: v })),
      growth: growth.map(([k, v]) => ({ label: BIAS_META[k].label, icon: BIAS_META[k].icon, value: v })),
    });
  };

  const downloadPdf = () => {
    downloadReportPdf({
      playerName,
      badge,
      sessionLabel: `one trading session (${SESSION_HOURS_LABEL})`,
      tradeCount: summary.tradeCount,
      finalValue: summary.finalValue,
      portfolioReturnPct: summary.portfolioReturn * 100,
      marketReturnPct: summary.indexReturn * 100,
      scores: (Object.entries(scores) as [BiasKey, number | null][]).map(([k, v]) => ({
        key: k,
        label: BIAS_META[k].label,
        icon: BIAS_META[k].icon,
        value: v,
      })),
      trades: game.trades.map((t) => ({
        time: clockAt(t.turn, game.sessionLength.turns),
        side: t.side,
        qty: t.qty,
        ticker: game.stocks.find((s) => s.company.id === t.stockId)?.company.ticker ?? t.stockId,
        price: t.price,
      })),
    });
  };

  return (
    <div className="max-w-4xl xl:max-w-5xl mx-auto py-10 px-6">
      <Reveal index={0}>
        <h1 className="font-display text-2xl font-semibold mb-1">{playerName ? `${playerName}’s Behavior Report` : 'Your Behavior Report'}</h1>
        <p className="text-muted mb-6">
          {summary.tradeCount} trades in one trading session, {SESSION_HOURS_LABEL}. This report is about how you played, not how much you made.
        </p>
      </Reveal>

      <div className="grid sm:grid-cols-2 gap-4 mb-4">
        <Reveal index={1}>
          <Card className="flex items-center gap-4 h-full">
            <div className="w-14 h-14 rounded-lg bg-primary-dim flex items-center justify-center text-3xl flex-none">
              {badge.icon}
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-primary mb-1">Trading Personality</div>
              <div className="font-display font-bold">{badge.name}</div>
              <div className="text-xs text-muted mt-1">{badge.description}</div>
            </div>
          </Card>
        </Reveal>

        <Reveal index={2}>
          <Card className="opacity-80 h-full">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-2">
              Season summary &middot; informational only
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-muted text-xs">Final value</div>
                <div className="font-semibold">${Math.round(summary.finalValue).toLocaleString()}</div>
              </div>
              <div>
                <div className="text-muted text-xs">Your return</div>
                <div className="font-semibold">{(summary.portfolioReturn * 100).toFixed(1)}%</div>
              </div>
              <div>
                <div className="text-muted text-xs">Market return</div>
                <div className="font-semibold">{(summary.indexReturn * 100).toFixed(1)}%</div>
              </div>
              <div>
                <div className="text-muted text-xs">Trades made</div>
                <div className="font-semibold">{summary.tradeCount}</div>
              </div>
            </div>
          </Card>
        </Reveal>
      </div>

      <Reveal index={3} className="mb-4">
        <Card>
          <div className="text-xs font-semibold uppercase tracking-wide text-muted mb-3">Emotion check-ins this round</div>
          <div className="flex justify-center">
            <RadarChart axes={radarAxes} />
          </div>
        </Card>
      </Reveal>

      <Reveal index={4} className="mb-4">
        <Card>
          <div className="text-xs font-semibold uppercase tracking-wide text-good mb-3">Strengths</div>
          <div className="grid sm:grid-cols-2 gap-3 mb-5">
            {strengths.map(([k, v], i) => (
              <Reveal key={k} index={5 + i}>
                <BiasCard biasKey={k} value={v} />
              </Reveal>
            ))}
          </div>
          <div className="text-xs font-semibold uppercase tracking-wide text-bad mb-3">Growth areas</div>
          <div className="grid sm:grid-cols-2 gap-3 mb-5">
            {growth.map(([k, v], i) => (
              <Reveal key={k} index={7 + i}>
                <BiasCard biasKey={k} value={v} />
              </Reveal>
            ))}
          </div>
          <div className="text-xs font-semibold uppercase tracking-wide text-muted mb-3">Everything else</div>
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
            {rest.map(([k, v], i) => (
              <Reveal key={k} index={9 + i} className="bg-surface-2 rounded-lg p-3">
                <div className="text-lg">{BIAS_META[k].icon}</div>
                <div className="text-xs font-semibold mt-1">{BIAS_META[k].label}</div>
                <div className={`text-lg font-bold ${ScoreColor(v)}`}>{v === null ? '—' : Math.round(v)}</div>
              </Reveal>
            ))}
          </div>
        </Card>
      </Reveal>

      <Reveal index={12} className="flex gap-3 flex-wrap">
        <Button variant="primary" onClick={() => dispatch({ type: 'RESTART' })}>
          Play Another Round →
        </Button>
        <Button variant="ghost" onClick={share}>
          Download Result Card ⬇
        </Button>
        <Button variant="ghost" onClick={downloadPdf}>
          Download PDF ⬇
        </Button>
        <Button variant="ghost" onClick={onViewDetailed}>
          View Detailed Analysis →
        </Button>
      </Reveal>
    </div>
  );
}
