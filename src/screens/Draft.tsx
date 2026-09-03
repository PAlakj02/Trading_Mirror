import { pickDraftPool } from '../engine/simulation';
import { useGame } from '../state/GameContext';
import { Button, Card } from '../components/ui';
import type { Sector } from '../engine/types';

const MISSION_BRIEF_POINTS = ['Calm', 'Hype', 'Crash', 'Recovery'];

/** Some company brand colors (e.g. McDonald's yellow) are too light for white
 *  ticker text to stay readable on a white card, pick dark or light text
 *  by the swatch's own relative luminance instead of assuming white always works. */
function readableBadgeText(hex: string): string {
  const n = hex.replace('#', '');
  const r = parseInt(n.slice(0, 2), 16) / 255;
  const g = parseInt(n.slice(2, 4), 16) / 255;
  const b = parseInt(n.slice(4, 6), 16) / 255;
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return luminance > 0.55 ? '#1c1b18' : '#ffffff';
}

export function Draft() {
  const { state, dispatch } = useGame();
  const sessionLength = state.sessionLength!;
  const pool = pickDraftPool();

  const bySector = pool.reduce<Record<string, typeof pool>>((acc, c) => {
    (acc[c.sector] ||= []).push(c);
    return acc;
  }, {});

  const canConfirm = state.draftPicks.length === sessionLength.draftSize;
  const pickedCompanies = state.draftPicks
    .map((id) => pool.find((c) => c.id === id))
    .filter((c): c is (typeof pool)[number] => Boolean(c));

  return (
    <div className="max-w-6xl 2xl:max-w-7xl mx-auto py-10 px-6">
      <h1 className="font-display text-2xl font-bold mb-1">Assemble your squad</h1>
      <p className="text-muted mb-6">
        Pick {sessionLength.draftSize} real companies to build this round's tradable universe. Buy what you know.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6">
        {/* left: company pool */}
        <div>
          {(Object.keys(bySector) as Sector[]).map((sector) => (
            <div key={sector} className="mb-6">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">{sector}</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {bySector[sector].map((c) => {
                  const picked = state.draftPicks.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      onClick={() => dispatch({ type: 'TOGGLE_PICK', companyId: c.id })}
                      aria-pressed={picked}
                      className={`relative text-left rounded-lg p-3 border-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                        picked
                          ? 'border-primary bg-primary-dim anim-pop shadow-sm'
                          : 'border-border bg-surface hover:border-primary/50'
                      }`}
                    >
                      {picked && (
                        <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                          ✓
                        </span>
                      )}
                      <div
                        className="w-8 h-8 rounded-lg ring-1 ring-inset ring-black/10 flex items-center justify-center text-xs font-bold mb-2"
                        style={{ backgroundColor: c.color, color: readableBadgeText(c.color) }}
                      >
                        {c.ticker.slice(0, 2)}
                      </div>
                      <div className={`text-sm ${picked ? 'font-bold text-ink' : 'font-medium text-ink/80'}`}>{c.name}</div>
                      <div className="text-xs text-muted">{c.ticker}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* right: lineup + mission brief */}
        <div className="flex flex-col gap-4">
          <Card className="sticky top-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted mb-3">
              Your Lineup &middot; {state.draftPicks.length}/{sessionLength.draftSize} Selected
            </div>
            {pickedCompanies.length === 0 ? (
              <div className="text-sm text-muted italic">Nobody drafted yet. Tap a company to add them.</div>
            ) : (
              <div className="flex flex-col gap-2 mb-2">
                {pickedCompanies.map((c) => (
                  <div key={c.id} className="anim-fade-up flex items-center gap-2 bg-surface-2 rounded-lg px-3 py-2">
                    <div
                      className="w-6 h-6 rounded-md ring-1 ring-inset ring-black/10 flex items-center justify-center text-[10px] font-bold flex-none"
                      style={{ backgroundColor: c.color, color: readableBadgeText(c.color) }}
                    >
                      {c.ticker.slice(0, 2)}
                    </div>
                    <span className="text-sm font-medium flex-1 truncate">{c.name}</span>
                    <button
                      onClick={() => dispatch({ type: 'TOGGLE_PICK', companyId: c.id })}
                      className="text-muted hover:text-bad text-xs"
                      aria-label={`Remove ${c.name}`}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
            <Button variant="primary" disabled={!canConfirm} onClick={() => dispatch({ type: 'CONFIRM_DRAFT' })} className="w-full mt-2">
              Start Round →
            </Button>
          </Card>

          <Card className="bg-surface-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Mission Brief</div>
            <p className="text-sm mb-2">You'll experience:</p>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {MISSION_BRIEF_POINTS.map((p) => (
                <span key={p} className="text-xs font-semibold bg-surface border border-border rounded-full px-2.5 py-1">
                  {p}
                </span>
              ))}
            </div>
            <p className="text-xs text-muted leading-relaxed">
              Choose companies you already know. This game is about how you react, not stock-picking skill.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
