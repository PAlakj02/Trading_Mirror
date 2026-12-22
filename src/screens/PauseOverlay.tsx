import { useState } from 'react';
import { useGame } from '../state/GameContext';
import { Button } from '../components/ui';

/** Freezes day progression + trading (enforced in the reducer, not just here)
 *  while staying visually light, toast notifications render at a higher
 *  z-index than this overlay so news can still be read and dismissed while paused. */
export function PauseOverlay() {
  const { dispatch } = useGame();
  const [confirmingExit, setConfirmingExit] = useState(false);

  return (
    <div className="anim-overlay-in fixed inset-0 z-40 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-5">
      <div className="anim-modal-in bg-surface border border-border shadow-xl rounded-2xl p-6 max-w-sm w-full text-center">
        {!confirmingExit ? (
          <>
            <div className="text-3xl mb-2">⏸️</div>
            <h3 className="font-display font-extrabold text-lg mb-1">Game Paused</h3>
            <p className="text-xs text-muted mb-6">
              The market clock is frozen. Nothing moves until you hit Resume. Take your time reading the news.
            </p>
            <div className="flex flex-col gap-2">
              <Button variant="primary" className="w-full" onClick={() => dispatch({ type: 'SET_PAUSED', paused: false })}>
                Resume Game
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => setConfirmingExit(true)}>
                Exit Session
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="text-3xl mb-2">⚠️</div>
            <h3 className="font-display font-extrabold text-lg mb-1">End this round?</h3>
            <p className="text-xs text-muted mb-6">
              Exiting now ends the season and your progress this round will be lost. This can't be undone.
            </p>
            <div className="flex flex-col gap-2">
              <Button variant="danger" className="w-full" onClick={() => dispatch({ type: 'RESTART' })}>
                Yes, exit and lose progress
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => setConfirmingExit(false)}>
                Cancel, keep playing
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
