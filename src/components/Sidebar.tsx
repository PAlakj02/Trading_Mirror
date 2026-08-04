import { motion } from 'framer-motion';

export type GameplayTab = 'terminal' | 'portfolio' | 'trade' | 'journal' | 'insights';

const NAV_ITEMS: { id: GameplayTab; label: string; icon: string }[] = [
  { id: 'terminal', label: 'Terminal', icon: '🖥️' },
  { id: 'portfolio', label: 'Portfolio', icon: '📊' },
  { id: 'trade', label: 'Trade', icon: '⚡' },
  { id: 'journal', label: 'Journal', icon: '📓' },
  { id: 'insights', label: 'Insights', icon: '🧠' },
];

export function Sidebar({
  active,
  onSelect,
  onEndSession,
}: {
  active: GameplayTab;
  onSelect: (tab: GameplayTab) => void;
  onEndSession: () => void;
}) {
  return (
    <aside className="flex w-[220px] flex-none flex-col justify-between border-r border-arcade-border bg-arcade-surface p-4">
      <div>
        <div className="mb-6 px-1">
          <div className="font-display font-extrabold text-lg tracking-tight">🪞 Trading Mirror</div>
          <div className="text-[10px] text-arcade-muted font-semibold mt-0.5 uppercase tracking-wide">Session Active</div>
        </div>

        <nav className="flex flex-col gap-1.5">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelect(item.id)}
                className={`relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left font-semibold text-sm transition-colors ${
                  isActive ? 'text-primary' : 'text-arcade-ink hover:bg-arcade-gray'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    className="absolute inset-0 bg-primary-dim rounded-xl -z-10"
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                  />
                )}
                <span className="text-base leading-none">{item.icon}</span>
                <span className="tracking-wide">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <button
        onClick={onEndSession}
        className="arcade-btn arcade-shadow-sm arcade-press bg-arcade-gray text-arcade-ink py-2.5 px-2 text-sm"
      >
        End Session
      </button>
    </aside>
  );
}
