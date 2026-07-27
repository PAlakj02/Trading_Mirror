import type { Regime } from './types';

// Pure flavor text -- these prompts exist only to make the player FEEL an
// impulse before they click Buy/Sell. They are never wired to price, cash,
// or scoring in any way; dismissing either option does nothing mechanically.

export interface BehavioralPrompt {
  id: string;
  text: string;
  options: [string, string];
}

const PROMPT_POOL: Record<Regime, BehavioralPrompt[]> = {
  calm: [],
  euphoria: [
    { id: 'friend-doubled', text: "Your friend says they doubled their money today.", options: ['Increase my position', "I'll stick to my plan"] },
    { id: 'everyone-buying', text: 'Everyone on social media is buying. Are you joining?', options: ['Jump in', 'Wait and watch'] },
  ],
  crash: [
    { id: 'get-out-now', text: 'A voice in your head is screaming: get out now.', options: ['Sell something', 'Sit on my hands'] },
  ],
  bottom: [
    { id: 'is-this-it', text: 'Someone online swears this is finally the bottom.', options: ['Buy the dip', "I don't believe it"] },
  ],
  recovery: [
    { id: 'still-worth-it', text: 'You wonder if what you\'re holding is still worth believing in.', options: ['Hold firm', 'Trim it down'] },
  ],
  rally: [
    { id: 'lock-in-win', text: 'You\'re up. A voice says: take the win before it disappears.', options: ['Cash out now', 'Let it ride'] },
  ],
};

export function pickBehavioralPrompt(regime: Regime): BehavioralPrompt | null {
  const pool = PROMPT_POOL[regime];
  if (!pool || pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}
