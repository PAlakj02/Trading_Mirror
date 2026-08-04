import { useGame } from '../state/GameContext';
import { Button, Card } from '../components/ui';
import { ScrollReveal } from '../components/ScrollReveal';

const MECHANIC_CALLOUT: Record<string, { icon: string; text: string }> = {
  tradingHalt: { icon: '⛔', text: 'Circuit breakers may freeze trading mid-session -- you may have to just watch for a stretch.' },
  countdown: { icon: '⏱️', text: 'One moment in this season moves fast, with no warning. Stay ready.' },
  hype: { icon: '📣', text: 'Expect escalating hype call-outs when the crowd gets loud -- it\'s designed to feel contagious.' },
  newsStorm: { icon: '🔔', text: 'One stretch of this season bombards you with rapid-fire headlines. Notice how you handle the noise.' },
};

export function Briefing() {
  const { state, dispatch } = useGame();
  const game = state.game;
  if (!game) return null;
  const scenario = game.scenario;
  const callout = MECHANIC_CALLOUT[scenario.mechanic.type];

  return (
    <div className="max-w-2xl xl:max-w-3xl mx-auto py-16 px-6">
      <ScrollReveal>
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-primary-dim text-4xl mb-5">
            {scenario.icon}
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-primary bg-primary-dim rounded-full px-3 py-1 mb-4">
            Season Briefing
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mb-2">{scenario.name}</h1>
          <p className="text-xs text-muted uppercase tracking-wide font-semibold">{scenario.eraLabel}</p>
        </div>
      </ScrollReveal>

      <ScrollReveal delayMs={100}>
        <Card className="mb-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted mb-3">What's happening</div>
          <p className="font-semibold text-sm mb-3">{scenario.briefing.headline}</p>
          <div className="flex flex-col gap-2">
            {scenario.briefing.lines.map((line, i) => (
              <p key={i} className="text-sm text-ink/80 leading-relaxed">
                {line}
              </p>
            ))}
          </div>
        </Card>
      </ScrollReveal>

      {callout && (
        <ScrollReveal delayMs={180}>
          <Card className="mb-8 bg-surface-2 flex items-start gap-3">
            <div className="text-xl leading-none">{callout.icon}</div>
            <p className="text-sm text-ink/80 leading-relaxed">{callout.text}</p>
          </Card>
        </ScrollReveal>
      )}

      <ScrollReveal delayMs={240} className="text-center">
        <Button
          variant="primary"
          className="text-base px-10 py-4 rounded-2xl shadow-md hover:scale-[1.02] active:scale-[0.99] transition-transform"
          onClick={() => dispatch({ type: 'BEGIN_GAMEPLAY' })}
        >
          Begin Trading →
        </Button>
      </ScrollReveal>
    </div>
  );
}
