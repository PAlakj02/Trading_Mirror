import { useState } from 'react';
import { LEARN_TOPICS } from '../content/learnTopics';
import { Button } from '../components/ui';
import { ScrollReveal } from '../components/ScrollReveal';
import type { Section } from '../components/TopNav';

function TopicCard({ index, name, icon, explanation, isOpen, onToggle }: { index: number; name: string; icon: string; explanation: string; isOpen: boolean; onToggle: () => void }) {
  return (
    <ScrollReveal delayMs={index * 90}>
      <button
        onClick={onToggle}
        className={`w-full text-left bg-surface border rounded-2xl p-5 transition-all duration-200 ${
          isOpen ? 'border-primary shadow-md' : 'border-border shadow-sm hover:shadow-md hover:-translate-y-0.5'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className={`text-2xl leading-none transition-transform duration-300 ${isOpen ? 'scale-110' : ''}`}>{icon}</div>
          <div className="font-display font-bold text-base flex-1">{name}</div>
          <div className={`text-muted text-sm transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>⌄</div>
        </div>
        <div
          className={`grid transition-all duration-300 ease-out ${isOpen ? 'grid-rows-[1fr] opacity-100 mt-3' : 'grid-rows-[0fr] opacity-0'}`}
        >
          <div className="overflow-hidden">
            <p className="text-sm text-ink/80 leading-relaxed pl-9">{explanation}</p>
          </div>
        </div>
      </button>
    </ScrollReveal>
  );
}

export function Learn({ onNavigate }: { onNavigate: (section: Section) => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [exploredIds, setExploredIds] = useState<Set<string>>(new Set());

  const toggle = (name: string) => {
    setOpenId((prev) => (prev === name ? null : name));
    setExploredIds((prev) => {
      if (prev.has(name)) return prev;
      const next = new Set(prev);
      next.add(name);
      return next;
    });
  };

  const progress = Math.round((exploredIds.size / LEARN_TOPICS.length) * 100);

  return (
    <div className="max-w-3xl mx-auto py-14 px-6">
      <ScrollReveal>
        <h1 className="font-display text-3xl font-extrabold tracking-tight mb-2">Learn the biases</h1>
        <p className="text-muted mb-4">
          These are the behavioral patterns The Trading Mirror looks for while you play -- tap a card to expand it.
        </p>
        <div className="flex items-center gap-3 mb-8">
          <div className="flex-1 h-2 rounded-full bg-surface-2 overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-xs font-semibold text-muted whitespace-nowrap">
            {exploredIds.size}/{LEARN_TOPICS.length} explored
          </span>
        </div>
      </ScrollReveal>

      <div className="flex flex-col gap-3 mb-10">
        {LEARN_TOPICS.map((topic, i) => (
          <TopicCard
            key={topic.name}
            index={i}
            name={topic.name}
            icon={topic.icon}
            explanation={topic.explanation}
            isOpen={openId === topic.name}
            onToggle={() => toggle(topic.name)}
          />
        ))}
      </div>

      <ScrollReveal delayMs={LEARN_TOPICS.length * 90} className="mb-10">
        <div className="border border-dashed border-border rounded-2xl p-5 text-center bg-surface-2">
          <div className="text-2xl mb-2">🧩</div>
          <div className="font-display font-bold text-sm mb-1">More topics coming soon</div>
          <p className="text-xs text-muted max-w-sm mx-auto leading-relaxed">
            This library is still growing -- deeper dives on individual biases and real-world case studies are on the way.
          </p>
        </div>
      </ScrollReveal>

      <ScrollReveal className="text-center">
        <Button variant="primary" className="text-base px-8 py-3.5" onClick={() => onNavigate('play')}>
          Try it yourself →
        </Button>
      </ScrollReveal>
    </div>
  );
}
