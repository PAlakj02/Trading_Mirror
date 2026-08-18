import { Button } from '../components/ui';

/** Shown once per login if a saved session was found on this account in
 *  Firestore. Copy adapts depending on whether that session is a finished
 *  report or a round still in progress. */
export function ResumePrompt({
  finished,
  onResume,
  onDismiss,
}: {
  finished: boolean;
  onResume: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="anim-overlay-in fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-5">
      <div className="anim-modal-in bg-surface rounded-2xl p-6 max-w-sm w-full border-2 border-primary shadow-xl text-center">
        <div className="text-3xl mb-2">🪞</div>
        <h3 className="font-display font-bold text-lg mb-1">Welcome back</h3>
        <p className="text-sm text-muted mb-6">
          {finished
            ? 'We found your last completed report. Want to view it again?'
            : "We found a round you didn't finish. Want to pick up where you left off?"}
        </p>
        <div className="flex flex-col gap-2">
          <Button variant="primary" className="w-full" onClick={onResume}>
            {finished ? 'View my report' : 'Resume my round'}
          </Button>
          <Button variant="ghost" className="w-full" onClick={onDismiss}>
            {finished ? 'Start a new round instead' : 'Start fresh instead'}
          </Button>
        </div>
      </div>
    </div>
  );
}
