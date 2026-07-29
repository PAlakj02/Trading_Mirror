import { LogoMark } from './Logo';

export type Section = 'home' | 'play' | 'learn';

export function TopNav({ active, onNavigate }: { active: Section; onNavigate: (section: Section) => void }) {
  return (
    <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur-sm border-b border-border">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <button onClick={() => onNavigate('home')} className="flex items-center gap-2.5">
          <LogoMark size={26} />
          <span className="font-display font-extrabold text-sm tracking-tight">Trading Mirror</span>
          <span className="hidden sm:inline text-[10px] font-semibold text-muted uppercase tracking-wide bg-surface-2 border border-border rounded-full px-2 py-0.5">
            Placeholder
          </span>
        </button>

        <nav className="flex items-center gap-6">
          <button
            onClick={() => onNavigate('home')}
            className={`text-sm font-semibold transition ${active === 'home' ? 'text-ink' : 'text-muted hover:text-ink'}`}
          >
            Home
          </button>
          <button
            onClick={() => onNavigate('learn')}
            className={`text-sm font-semibold transition ${active === 'learn' ? 'text-ink' : 'text-muted hover:text-ink'}`}
          >
            Learn
          </button>
          <button
            onClick={() => onNavigate('play')}
            className={`rounded-full px-5 py-2 text-sm font-bold transition shadow-sm hover:shadow-md hover:-translate-y-px ${
              active === 'play' ? 'bg-primary text-white ring-2 ring-primary/30' : 'bg-primary text-white hover:opacity-90'
            }`}
          >
            Play →
          </button>
        </nav>
      </div>
    </header>
  );
}
