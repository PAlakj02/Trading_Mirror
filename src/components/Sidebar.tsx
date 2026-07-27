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
    <aside className="hidden md:flex md:w-[76px] lg:w-[220px] flex-none flex-col justify-between border-r-2 border-arcade-border bg-arcade-surface p-3 lg:p-4">
      <div>
        <div className="mb-6 px-1">
          <div className="font-display font-extrabold text-sm lg:text-lg tracking-tight">
            <span className="hidden lg:inline">🪞 TRADING_MIRROR</span>
            <span className="lg:hidden text-xl">🪞</span>
          </div>
          <div className="hidden lg:block text-[10px] text-arcade-muted font-semibold mt-0.5">SESSION: ACTIVE</div>
        </div>

        <nav className="flex flex-col gap-2">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelect(item.id)}
                className={`arcade-press flex items-center gap-2.5 rounded-lg border-2 px-3 py-2.5 text-left font-bold text-xs lg:text-sm transition-colors ${
                  isActive
                    ? 'border-arcade-border bg-arcade-neon text-arcade-neon-text arcade-shadow-sm'
                    : 'border-transparent text-arcade-ink hover:bg-arcade-gray'
                }`}
              >
                <span className="text-base leading-none">{item.icon}</span>
                <span className="hidden lg:inline uppercase tracking-wide">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <button
        onClick={onEndSession}
        className="arcade-btn arcade-shadow arcade-press bg-arcade-purple text-arcade-purple-ink py-3 px-2 text-xs lg:text-sm uppercase"
      >
        <span className="hidden lg:inline">End Session</span>
        <span className="lg:hidden">⏹</span>
      </button>
    </aside>
  );
}
