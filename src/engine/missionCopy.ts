import type { Regime } from './types';

export interface MissionCopy {
  title: string;
  emoji: string;
  brief: string;
  /** 2-4 short narrative lines read top-to-bottom, ending on a rhetorical prompt. Pure flavor text. */
  narrative: string[];
  watchFor: string[];
  tone: string; // tailwind color token class suffix, e.g. 'bad', 'good', 'warn'
}

export const MISSION_COPY: Record<Regime, MissionCopy> = {
  calm: {
    title: 'Mission: Calm Waters',
    emoji: '🌤️',
    brief: 'The market is steady. A good stretch to build a position deliberately, not react to anything.',
    narrative: [
      'The market is quiet. No headlines, no panic, no hype.',
      'Nobody is watching this closely right now -- which is exactly why it\'s a good time to think.',
      'What do you do with a quiet moment?',
    ],
    watchFor: ['Are you trading with a plan, or just because you can?'],
    tone: 'good',
  },
  euphoria: {
    title: 'Mission: The Melt-Up',
    emoji: '🚀',
    brief: 'Everything is ripping higher and it feels like free money. This is exactly when FOMO gets expensive.',
    narrative: [
      'Retail investors are piling in. Every feed is green.',
      'Financial influencers say this rally has only just begun.',
      'Everyone around you seems to be making money.',
      'What do you do?',
    ],
    watchFor: ['Notice if you\'re buying because of the story, or because of the green candles.'],
    tone: 'warn',
  },
  crash: {
    title: 'Mission: The Crash',
    emoji: '🔻',
    brief: 'The floor just fell out. Everyone around you is panicking. What you do in the next few turns is the whole point of this game.',
    narrative: [
      'The floor just fell out.',
      'Headlines are screaming. Group chats are panicking.',
      'Every instinct is telling you to get out, right now.',
      'What do you do?',
    ],
    watchFor: ['Panic-selling here locks in the loss right at the bottom.'],
    tone: 'bad',
  },
  bottom: {
    title: 'Mission: The Volatile Bottom',
    emoji: '🌊',
    brief: 'Choppy, uncertain, fake rallies everywhere. Easy to get whipsawed into decisions you regret.',
    narrative: [
      'Nobody agrees on what happens next.',
      'Every small bounce gets called "the bottom" -- until it isn\'t.',
      'It\'s exhausting to keep watching. What do you do?',
    ],
    watchFor: ['A bounce here isn\'t always the real recovery.'],
    tone: 'muted',
  },
  recovery: {
    title: 'Mission: The Recovery',
    emoji: '🌱',
    brief: 'Things are stabilizing. Conviction from the crash either pays off now, or it doesn\'t.',
    narrative: [
      'Things are stabilizing, slowly, and nobody fully trusts it yet.',
      'This is where conviction from the crash either pays off -- or gets tested one more time.',
      'What do you do?',
    ],
    watchFor: ['Are you still holding what you believed in, or did you already bail?'],
    tone: 'primary',
  },
  rally: {
    title: 'Mission: The Late Rally',
    emoji: '🏁',
    brief: 'One last push. The final stretch always tempts a victory lap -- or a last-minute swing for the fences.',
    narrative: [
      'One last push. The mood has flipped from fear to confidence.',
      'It feels good again -- maybe too good.',
      'This is the exact moment people either lock in a win, or get greedy and give it back.',
      'What do you do?',
    ],
    watchFor: ['Is this a good exit, or a greedy one?'],
    tone: 'accent',
  },
};
