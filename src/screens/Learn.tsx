import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LEARN_TOPICS } from '../content/learnTopics';
import { BIAS_ICONS } from '../components/BiasIcons';
import { Button } from '../components/ui';
import { ScrollReveal } from '../components/ScrollReveal';
import { BackgroundWash, type WashSpot } from '../components/BackgroundWash';
import type { Section } from '../components/TopNav';

const LEARN_WASH_SPOTS: WashSpot[] = [
  { position: '-top-16 -right-32', size: '32rem', color: 'primary' },
  { position: 'top-[70%] -left-32', size: '28rem', color: 'accent', intensity: 15 },
];

/** A single clickable icon tile, the interactive control. Selecting one
 *  doesn't reveal its own text inline; it drives the shared detail panel below,
 *  so the explanation always has room to breathe instead of being squeezed
 *  into a small card. Fixed size so every tile is the same shape regardless
 *  of how long its name is. */
function TopicTile({ index, name, icon, isOpen, onSelect }: { index: number; name: string; icon: keyof typeof BIAS_ICONS; isOpen: boolean; onSelect: () => void }) {
  const Icon = BIAS_ICONS[icon];
  return (
    <ScrollReveal delayMs={index * 70}>
      <motion.button
        layout
        onClick={onSelect}
        aria-pressed={isOpen}
        aria-label={`Show explanation for ${name}`}
        animate={{ y: isOpen ? -4 : 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className={`flex flex-col items-center justify-center gap-2.5 w-32 h-32 rounded-lg border-2 px-3 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          isOpen ? 'border-primary bg-primary-dim shadow-sm' : 'border-border bg-surface hover:border-primary/50'
        }`}
      >
        <Icon width={28} height={28} className={isOpen ? 'text-primary' : 'text-ink/70'} />
        <span className={`text-xs font-semibold text-center leading-snug line-clamp-2 ${isOpen ? 'text-primary' : 'text-ink'}`}>{name}</span>
      </motion.button>
    </ScrollReveal>
  );
}

export function Learn({ onNavigate }: { onNavigate: (section: Section) => void }) {
  const [openName, setOpenName] = useState<string | null>(null);
  const [exploredIds, setExploredIds] = useState<Set<string>>(new Set());

  const select = (name: string) => {
    setOpenName((prev) => (prev === name ? null : name));
    setExploredIds((prev) => (prev.has(name) ? prev : new Set(prev).add(name)));
  };

  const progress = Math.round((exploredIds.size / LEARN_TOPICS.length) * 100);
  const active = LEARN_TOPICS.find((t) => t.name === openName) ?? null;
  const ActiveIcon = active ? BIAS_ICONS[active.icon] : null;

  return (
    <div className="relative overflow-hidden">
      <BackgroundWash spots={LEARN_WASH_SPOTS} />
      <div className="relative z-10 max-w-3xl xl:max-w-4xl 2xl:max-w-5xl mx-auto py-14 px-6">
      <ScrollReveal>
        <h1 className="font-display text-3xl font-semibold tracking-tight mb-2 text-center">Learn the biases</h1>
        <p className="text-muted mb-4 text-center">
          These are the behavioral patterns Trade of Mind looks for while you play, pick an icon to read about it.
        </p>
        <div className="flex items-center gap-3 mb-10 max-w-xs mx-auto">
          <div className="flex-1 h-1.5 rounded-full bg-surface-2 overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-xs font-semibold text-muted whitespace-nowrap">
            {exploredIds.size}/{LEARN_TOPICS.length} explored
          </span>
        </div>
      </ScrollReveal>

      <motion.div layout className="flex flex-wrap justify-center gap-3 mb-8">
        {LEARN_TOPICS.map((topic, i) => (
          <TopicTile key={topic.name} index={i} name={topic.name} icon={topic.icon} isOpen={openName === topic.name} onSelect={() => select(topic.name)} />
        ))}
      </motion.div>

      {/* Detail stage, the selected topic's explanation, centered with room to read.
          Icon sits in the corner like a footnote marker, explanation reads on from it,
          rather than a large centered icon competing with the heading. */}
      <AnimatePresence mode="wait">
        {active && ActiveIcon && (
          <motion.div
            key={active.name}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="bg-surface border border-border rounded-xl p-8 sm:p-10 max-w-2xl mx-auto w-full"
          >
            <div className="flex items-start gap-4">
              <span className="flex-none w-11 h-11 rounded-full bg-primary-dim text-primary flex items-center justify-center">
                <ActiveIcon width={22} height={22} />
              </span>
              <div>
                <h2 className="font-display text-xl font-semibold tracking-tight mb-2 pt-1.5">{active.name}</h2>
                <p className="text-base text-ink/80 leading-relaxed">{active.explanation}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ScrollReveal className="text-center mt-10">
        <Button variant="primary" className="text-base px-8 py-3.5" onClick={() => onNavigate('play')}>
          Try it yourself →
        </Button>
      </ScrollReveal>
      </div>
    </div>
  );
}
