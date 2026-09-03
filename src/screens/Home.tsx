import { motion } from 'framer-motion';
import { LogoIcon } from '../components/Logo';
import { Button } from '../components/ui';
import { ScrollReveal } from '../components/ScrollReveal';
import { BackgroundWash, type WashSpot } from '../components/BackgroundWash';
import { useInView } from '../hooks/useInView';
import { useCountUp } from '../hooks/useCountUp';
import type { Section } from '../components/TopNav';

const HOME_WASH_SPOTS: WashSpot[] = [
  { position: '-top-24 -right-24', size: '36rem', color: 'primary' },
  { position: 'top-40 -left-28', size: '30rem', color: 'accent', intensity: 15 },
  { position: 'top-[55%] -right-40', size: '34rem', color: 'primary' },
  { position: 'top-[85%] -left-32', size: '30rem', color: 'primary' },
];

/** Wraps a Button (or any inline element) with a subtle, fast hover/tap scale --
 *  additive motion only, the wrapped element's own styling is untouched. */
function HoverScale({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.span
      className={`inline-block ${className}`}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      {children}
    </motion.span>
  );
}

// Placeholder content, the stakeholder will replace title/copy later.

const WHAT_YOU_DO: string[] = [
  'Simulate real market situations: calm, hype, a crash, and a recovery',
  'Make trading decisions with real, familiar companies',
  'Track your portfolio and reactions turn by turn',
  'Discover your own behavioral biases in a personal report',
];

const STEPS: {
  step: string;
  icon: string;
  tone: 'primary' | 'accent' | 'good';
  title: string;
  text: string;
}[] = [
  {
    step: '01',
    icon: '📈',
    tone: 'primary',
    title: 'Play a simulated market',
    text: 'Draft a few real, familiar companies and trade through a full market cycle. No real money, ever.',
  },
  {
    step: '02',
    icon: '🧠',
    tone: 'accent',
    title: 'Learn investing basics',
    text: 'Short explainers on the biases that quietly steer most first-time investors: FOMO, panic selling, and more.',
  },
  {
    step: '03',
    icon: '🪞',
    tone: 'good',
    title: 'Get your behavior report',
    text: 'A personal report on how you decided, not how much you made, plus a downloadable PDF.',
  },
];

const STATS: { value: number; suffix: string; label: string }[] = [
  { value: 6, suffix: '', label: 'behavioral biases tracked' },
  { value: 6, suffix: '', label: 'market chapters, calm to crash' },
  { value: 0, suffix: '', label: 'real money ever at risk' },
];

const TONE_BG: Record<string, string> = { primary: 'bg-primary-dim text-primary', accent: 'bg-accent-dim text-accent', good: 'bg-good-dim text-good' };

function HeroChart() {
  return (
    <svg className="w-full max-w-md mx-auto" height="90" viewBox="0 0 400 90" fill="none">
      <polyline
        className="anim-draw-line"
        style={{ ['--draw-length' as string]: 900 }}
        strokeDasharray="900"
        points="0,60 40,55 80,68 120,30 160,45 200,15 240,50 280,35 320,60 360,20 400,40"
        stroke="var(--color-primary)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="400" cy="40" r="5" fill="var(--color-primary)" className="anim-marker-pulse" />
    </svg>
  );
}

/** Hero-only decorative line pattern, the color washes now live at the page
 *  level (BackgroundWash) so they can span the whole page, not just the hero. */
function HeroLinePattern() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute top-24 left-0 w-full opacity-[0.07]"
        height="180"
        viewBox="0 0 1200 180"
        preserveAspectRatio="none"
      >
        <polyline
          points="0,120 100,110 200,140 300,60 400,90 500,40 600,100 700,70 800,130 900,50 1000,80 1100,30 1200,70"
          fill="none"
          stroke="var(--color-primary)"
          strokeWidth="3"
        />
      </svg>
    </div>
  );
}

/** Purely informational, no onClick, so no hover-lift/shadow affordance that
 *  would make it look clickable. A quiet, bordered block, not a card-button. */
function StepBlock({ feature, index }: { feature: (typeof STEPS)[number]; index: number }) {
  return (
    <ScrollReveal delayMs={index * 120}>
      <div className="bg-surface border border-border rounded-lg p-6">
        <div className="text-[11px] font-bold text-muted tracking-wide mb-4">{feature.step}</div>
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-2xl mb-4 ${TONE_BG[feature.tone]}`}>
          {feature.icon}
        </div>
        <div className="font-display font-bold text-base mb-1.5">{feature.title}</div>
        <p className="text-sm text-muted leading-relaxed">{feature.text}</p>
      </div>
    </ScrollReveal>
  );
}

function StatBlock({ stat, index }: { stat: (typeof STATS)[number]; index: number }) {
  const { ref, inView } = useInView<HTMLDivElement>();
  const count = useCountUp(stat.value, inView, 800 + index * 150);
  return (
    <div ref={ref} className="text-center">
      <div className="font-display text-3xl font-extrabold text-primary tabular-nums">
        {count}
        {stat.suffix}
      </div>
      <div className="text-xs text-muted mt-1 max-w-[140px] mx-auto leading-snug">{stat.label}</div>
    </div>
  );
}

export function Home({ onNavigate }: { onNavigate: (section: Section) => void }) {
  return (
    <div className="relative overflow-hidden">
      <BackgroundWash spots={HOME_WASH_SPOTS} />

      {/* Hero */}
      <section className="relative z-10 overflow-hidden">
        <HeroLinePattern />
        <ScrollReveal className="relative max-w-3xl xl:max-w-4xl 2xl:max-w-5xl mx-auto py-24 px-6 text-center">
          <div className="flex justify-center mb-6">
            <div className="anim-float-slow">
              <LogoIcon size={64} />
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-primary bg-primary-dim rounded-full px-3 py-1 mb-5">
            A Behavioral Investing Platform
          </div>

          <h1 className="font-display text-5xl sm:text-6xl font-semibold tracking-tight leading-[1.05] mb-4">
            Discover how you <span className="text-primary italic">really</span> invest
          </h1>
          <p className="text-muted max-w-xl mx-auto text-lg leading-relaxed mb-8">
            Trade of Mind is a short, simulated market that reflects your own decision-making back at you, whether
            you panic, chase the hype, or hold steady, with zero real money on the line.
          </p>

          <HeroChart />

          <div className="flex items-center justify-center gap-3 flex-wrap mb-4 mt-6">
            <HoverScale>
              <Button
                variant="primary"
                className="text-base px-9 py-4 rounded-lg shadow-sm hover:shadow-md"
                onClick={() => onNavigate('play')}
              >
                Play now →
              </Button>
            </HoverScale>
            <HoverScale>
              <Button
                variant="ghost"
                className="text-base px-9 py-4 rounded-lg"
                onClick={() => onNavigate('learn')}
              >
                Learn the basics
              </Button>
            </HoverScale>
          </div>
          <p className="text-xs text-muted">Free &middot; No real money &middot; Takes about 5-20 minutes</p>
        </ScrollReveal>
      </section>

      {/* Trust stats */}
      <ScrollReveal className="relative z-10 max-w-2xl xl:max-w-3xl mx-auto px-6 pb-16">
        <div className="grid grid-cols-3 gap-4">
          {STATS.map((s, i) => (
            <StatBlock key={s.label} stat={s} index={i} />
          ))}
        </div>
      </ScrollReveal>

      {/* What you'll do, short, scannable points, not paragraphs-as-buttons */}
      <ScrollReveal className="relative z-10 max-w-2xl mx-auto px-6 pb-20">
        <div className="text-xs font-bold uppercase tracking-wide text-muted mb-4 text-center">What you'll do</div>
        <ul className="flex flex-col gap-3">
          {WHAT_YOU_DO.map((point) => (
            <li key={point} className="flex items-start gap-3 text-ink">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary flex-none" aria-hidden="true" />
              <span className="text-base leading-relaxed">{point}</span>
            </li>
          ))}
        </ul>
      </ScrollReveal>

      {/* How it works */}
      <section className="relative z-10 max-w-5xl xl:max-w-6xl 2xl:max-w-7xl mx-auto px-6 pb-24">
        <ScrollReveal className="text-center mb-10">
          <div className="text-xs font-bold uppercase tracking-wide text-muted mb-2">How it works</div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Three steps, one honest mirror</h2>
        </ScrollReveal>
        <div className="grid sm:grid-cols-3 gap-5">
          {STEPS.map((f, i) => (
            <StepBlock key={f.step} feature={f} index={i} />
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <ScrollReveal className="relative z-10 max-w-3xl xl:max-w-4xl mx-auto px-6 pb-24 text-center">
        <div
          className="border border-primary/15 rounded-xl p-10 shadow-[0_20px_45px_-25px_rgba(47,90,130,0.35)]"
          style={{ background: 'linear-gradient(155deg, var(--color-primary-dim) 0%, var(--color-surface) 78%)' }}
        >
          <div className="font-display text-xl font-semibold mb-2">Ready to see your patterns?</div>
          <p className="text-sm text-muted mb-6 max-w-md mx-auto">
            One short round is all it takes to get your first behavior report.
          </p>
          <HoverScale>
            <Button
              variant="primary"
              className="text-base px-9 py-4 rounded-lg shadow-sm hover:shadow-md"
              onClick={() => onNavigate('play')}
            >
              Play now →
            </Button>
          </HoverScale>
        </div>
      </ScrollReveal>
    </div>
  );
}
