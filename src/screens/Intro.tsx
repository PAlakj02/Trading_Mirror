import { useMemo, useState } from 'react';
import { SESSION_LENGTHS } from '../engine/regimes';
import { DEFAULT_STARTING_CASH, MAX_STARTING_CASH, MIN_STARTING_CASH, STARTING_CASH_PRESETS } from '../engine/types';
import type { SessionLengthId } from '../engine/types';
import { MAX_NAME_LENGTH, useGame } from '../state/GameContext';
import { Button, Card, Stepper } from '../components/ui';
import { LogoIcon } from '../components/Logo';
import { sessionLengthLabel } from '../engine/marketClock';

const PACE_ICON: Record<SessionLengthId, string> = { quick: '⚡', standard: '🎯', full: '🏆' };

const STEPS = [
  { icon: '🎯', title: 'Draft', text: 'Pick a few real, familiar companies to build your lineup.' },
  { icon: '📈', title: 'Trade', text: 'Ride a full market cycle: calm, hype, a crash, a recovery.' },
  { icon: '🪞', title: 'Reflect', text: 'Get a report on how you decided, not just what it paid off.' },
];

export function Intro() {
  const { state, dispatch } = useGame();
  const [sessionId, setSessionId] = useState<SessionLengthId | null>(null);
  const [cashChoice, setCashChoice] = useState<number>(DEFAULT_STARTING_CASH);
  const [customCash, setCustomCash] = useState('');

  const effectiveCash = useMemo(() => {
    if (customCash.trim() !== '') {
      const n = Number(customCash);
      if (!Number.isNaN(n)) return Math.min(MAX_STARTING_CASH, Math.max(MIN_STARTING_CASH, Math.round(n)));
    }
    return cashChoice;
  }, [customCash, cashChoice]);

  const canBegin = sessionId !== null;

  const begin = () => {
    const sessionLength = SESSION_LENGTHS.find((s) => s.id === sessionId);
    if (!sessionLength) return;
    dispatch({ type: 'BEGIN_SETUP', sessionLength, startingCash: effectiveCash });
  };

  return (
    <div className="max-w-3xl xl:max-w-4xl mx-auto py-10 sm:py-16 px-4 sm:px-6">
      {/* Hero */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-xl bg-primary-dim mb-5">
          <LogoIcon size={40} />
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight mb-3">
          Trade of <span className="text-primary italic">Mind</span>
        </h1>
        <p className="text-muted max-w-md mx-auto text-base leading-relaxed">
          A short investing mission that reflects how you make decisions under pressure, not just what happened to your money.
        </p>
      </div>

      <div className="mb-10">
        <Stepper steps={['Draft', 'Trade', 'Reflect']} activeIndex={0} />
      </div>

      {/* How it works, informational only, not clickable, so no hover affordance */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10">
        {STEPS.map((step, i) => (
          <Card key={step.title} className="text-center">
            <div className="text-2xl mb-2">{step.icon}</div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted mb-1">Step {i + 1}</div>
            <div className="font-display font-bold text-sm mb-1">{step.title}</div>
            <div className="text-xs text-muted leading-relaxed">{step.text}</div>
          </Card>
        ))}
      </div>

      {/* Name, optional, no account: just goes on the report */}
      <div className="mb-8">
        <label htmlFor="player-name" className="block text-xs font-semibold uppercase tracking-wide text-muted mb-3">
          Your name <span className="normal-case tracking-normal font-normal">(optional)</span>
        </label>
        <input
          id="player-name"
          type="text"
          autoComplete="given-name"
          maxLength={MAX_NAME_LENGTH}
          placeholder="e.g. Aarav"
          value={state.playerName}
          onChange={(e) => dispatch({ type: 'SET_NAME', name: e.target.value })}
          className="w-full sm:w-80 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary transition"
        />
        <p className="text-xs text-muted mt-2">Shown on your report. Saved on this device only, no email or account needed.</p>
      </div>

      {/* Starting cash */}
      <div className="mb-8">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted mb-3">Starting cash</div>
        <div className="flex flex-wrap gap-2 mb-3">
          {STARTING_CASH_PRESETS.map((amount) => {
            const selected = customCash.trim() === '' && cashChoice === amount;
            return (
              <button
                key={amount}
                onClick={() => {
                  setCashChoice(amount);
                  setCustomCash('');
                }}
                className={`rounded-full px-4 py-2 text-sm font-semibold border transition ${
                  selected ? 'border-primary bg-primary-dim text-primary' : 'border-border bg-surface text-ink hover:border-primary'
                }`}
              >
                ${amount.toLocaleString()}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted">Custom:</span>
          <div className="flex items-center rounded-xl border border-border bg-surface px-3 py-1.5">
            <span className="text-muted text-sm mr-1">$</span>
            <input
              type="number"
              min={MIN_STARTING_CASH}
              max={MAX_STARTING_CASH}
              placeholder={String(DEFAULT_STARTING_CASH)}
              value={customCash}
              onChange={(e) => setCustomCash(e.target.value)}
              className="w-28 text-sm outline-none bg-transparent"
            />
          </div>
          <span className="text-xs text-muted">
            (${MIN_STARTING_CASH.toLocaleString()}–${MAX_STARTING_CASH.toLocaleString()})
          </span>
        </div>
      </div>

      {/* Session length */}
      <div className="mb-8">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted mb-3">Pace</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {SESSION_LENGTHS.map((sl) => {
            const selected = sessionId === sl.id;
            return (
              <button
                key={sl.id}
                onClick={() => setSessionId(sl.id)}
                className={`relative text-left rounded-lg p-5 border-2 transition ${
                  selected ? 'border-primary bg-primary-dim' : 'border-border bg-surface hover:border-primary/50'
                }`}
              >
                <div className="text-2xl mb-2">{PACE_ICON[sl.id]}</div>
                <div className="font-display font-bold text-lg">{sl.label}</div>
                <div className="text-sm text-muted mt-1">{sl.minutesHint}</div>
                <div className="text-xs text-muted mt-3">
                  {sessionLengthLabel(sl.turns)} &middot; {sl.draftSize} stocks
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <Card className="text-center py-8">
        <div className="text-sm text-muted mb-4">
          {canBegin ? `Starting with $${effectiveCash.toLocaleString()}. Ready when you are.` : 'Pick a pace above to continue.'}
        </div>
        <Button
          variant="primary"
          disabled={!canBegin}
          onClick={begin}
          className="text-lg px-12 py-4 rounded-lg shadow-sm hover:scale-[1.02] active:scale-[0.99] transition-transform"
        >
          Begin Round →
        </Button>
      </Card>
    </div>
  );
}
