import { useState } from 'react';
import { EMOTIONS } from '../engine/scoring';
import type { EmotionKey } from '../engine/types';
import { useGame } from '../state/GameContext';
import { Button } from '../components/ui';

export function CheckInModal() {
  const { dispatch } = useGame();
  const [confidence, setConfidence] = useState(50);
  const [emotion, setEmotion] = useState<EmotionKey | null>(null);
  const [intensity, setIntensity] = useState(3);

  const submit = () => {
    dispatch({ type: 'SUBMIT_CHECKIN', confidence, emotion: emotion ?? 'anticipation', intensity });
    setConfidence(50);
    setEmotion(null);
    setIntensity(3);
  };

  return (
    <div className="anim-overlay-in fixed inset-0 bg-ink/40 flex items-center justify-center p-5 z-50">
      <div className="anim-modal-in bg-surface rounded-2xl p-6 max-w-md w-full border-2 border-primary shadow-xl">
        <div className="inline-flex items-center gap-1.5 bg-primary-dim text-primary text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full mb-3">
          🧠 Mission Check-in
        </div>
        <h3 className="font-display font-bold text-lg mb-1">Pause for ten seconds</h3>
        <p className="text-xs text-muted mb-5">This won't be shown to you again until your report at the end -- just answer honestly.</p>

        <div className="mb-5">
          <div className="text-sm mb-2">How confident do you feel about your picks right now?</div>
          <input
            type="range"
            min={0}
            max={100}
            value={confidence}
            onChange={(e) => setConfidence(Number(e.target.value))}
            className="w-full accent-primary"
          />
          <div className="text-xs text-muted text-right">{confidence}%</div>
        </div>

        <div className="mb-6">
          <div className="text-sm mb-2">Which feeling is strongest right now?</div>
          <div className="flex gap-2 flex-wrap">
            {EMOTIONS.map((e) => (
              <button
                key={e.key}
                onClick={() => setEmotion(e.key)}
                className={`flex-1 min-w-[70px] rounded-xl border p-2 text-center transition ${
                  emotion === e.key ? 'border-primary bg-primary-dim' : 'border-border bg-surface-2'
                }`}
              >
                <div className="text-xl">{e.icon}</div>
                <div className="text-[10px] text-muted mt-1">{e.label}</div>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 mt-3">
            <span className="text-xs text-muted">Intensity</span>
            <input
              type="range"
              min={1}
              max={5}
              value={intensity}
              onChange={(e) => setIntensity(Number(e.target.value))}
              className="flex-1 accent-primary"
            />
          </div>
        </div>

        <Button variant="primary" className="w-full" onClick={submit}>
          Continue
        </Button>
      </div>
    </div>
  );
}
