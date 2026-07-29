import type { Regime } from './types';

// Each scenario calibrates the SAME six-phase regime skeleton
// (calm -> euphoria -> crash -> bottom -> recovery -> rally) that scoring.ts,
// objectives.ts, and liveAchievements.ts already key off by label -- it never
// replaces or reorders that skeleton. The numbers below are inspired by the
// real magnitude/duration/vibe of each historical episode in
// "US Stock Market Real Scenarios.md", rescaled to fit a short simulated
// session -- no real price chart is ever replayed, and every company/price
// path in the game stays fictional.

export type MechanicType = 'tradingHalt' | 'countdown' | 'hype' | 'newsStorm';

export interface RegimeCalibration {
  mean: number;
  vol: number;
}

export interface ScenarioNarrative {
  title: string;
  lines: string[];
}

export interface ScenarioMechanic {
  type: MechanicType;
  duringRegime: Regime;
  params: Record<string, number>;
}

export interface ScenarioDef {
  id: string;
  name: string;
  icon: string;
  eraLabel: string;
  briefing: { headline: string; lines: string[] };
  regimeShare: Record<Regime, number>;
  regimeCalibration: Record<Regime, RegimeCalibration>;
  narrative: Partial<Record<Regime, ScenarioNarrative>>;
  newsFlavor: string[];
  mechanic: ScenarioMechanic;
}

const REGIMES: Regime[] = ['calm', 'euphoria', 'crash', 'bottom', 'recovery', 'rally'];

export const SCENARIOS: ScenarioDef[] = [
  {
    id: 'crash-1929',
    name: 'The Great Ticker-Tape Blackout',
    icon: '🏙️',
    eraLabel: 'Calibrated on 1929-style crash dynamics',
    briefing: {
      headline: 'Roaring Megacity has been printing effortless wealth for weeks.',
      lines: [
        'Everyone in Roaring Megacity has been getting rich off the same handful of names for weeks straight.',
        "Then the tickers start lagging. Nobody can tell if a price is real or an hour old.",
        'When the real numbers finally show up, the drop is bigger and lasts longer than anyone expects.',
      ],
    },
    regimeShare: { calm: 0.18, euphoria: 0.18, crash: 0.14, bottom: 0.22, recovery: 0.14, rally: 0.14 },
    regimeCalibration: {
      calm: { mean: 0.005, vol: 0.008 },
      euphoria: { mean: 0.012, vol: 0.014 },
      crash: { mean: -0.11, vol: 0.035 },
      bottom: { mean: -0.01, vol: 0.028 },
      recovery: { mean: 0.008, vol: 0.015 },
      rally: { mean: 0.009, vol: 0.014 },
    },
    narrative: {
      calm: {
        title: 'Mission: Roaring Megacity',
        lines: [
          'The whole city is printing money off the same handful of names.',
          "It's quiet for now -- almost too quiet.",
        ],
      },
      crash: {
        title: 'Mission: The Ticker-Tape Blackout',
        lines: [
          'The power grid shudders. Tickers start lagging behind the real price.',
          "Rumors say the market is cratering, but nobody can actually see the numbers.",
          'Every instinct says sell into the fog. What do you do?',
        ],
      },
      bottom: {
        title: 'Mission: The Long Dark',
        lines: [
          'The lights are back on, but the damage is deep and it is not fixing itself quickly.',
          'This grind will outlast most people\'s patience.',
        ],
      },
    },
    newsFlavor: [
      'BREAKING\nThe grid flickers again. {company} shares vanish from the board for several minutes.',
      'BREAKING\nRumor across Roaring Megacity: {company} insiders are dumping shares in the dark.',
      "Ticker delay on {company} now exceeds an hour -- nobody trusts the last printed price.",
    ],
    mechanic: { type: 'countdown', duringRegime: 'crash', params: { seconds: 8 } },
  },
  {
    id: 'crash-1987',
    name: 'Rise of the Rogue Algorithms',
    icon: '🤖',
    eraLabel: 'Calibrated on 1987 Black Monday-style crash dynamics',
    briefing: {
      headline: 'A perfectly normal, sunny day on The Overclock Exchange.',
      lines: [
        'No bad news, no warning -- just an unpatched bug in a fleet of automated trading bots.',
        'The bots start selling to each other in a recursive loop, faster than any human can react.',
        'This one hits without warning and moves faster than anything else you will see this season.',
      ],
    },
    regimeShare: { calm: 0.22, euphoria: 0.18, crash: 0.10, bottom: 0.16, recovery: 0.17, rally: 0.17 },
    regimeCalibration: {
      calm: { mean: 0.006, vol: 0.008 },
      euphoria: { mean: 0.013, vol: 0.013 },
      crash: { mean: -0.16, vol: 0.05 },
      bottom: { mean: 0.005, vol: 0.022 },
      recovery: { mean: 0.014, vol: 0.015 },
      rally: { mean: 0.012, vol: 0.013 },
    },
    narrative: {
      calm: {
        title: 'Mission: The Overclock Exchange',
        lines: ['Trading floor is calm, automated, and humming along.', 'Nothing about today looks unusual. Yet.'],
      },
      crash: {
        title: 'Mission: Rogue Algorithms',
        lines: [
          'No headline. No catalyst. Just a cascade of automated sell orders eating themselves.',
          'The UI is glitching, sell orders are auto-filling, and the countdown to the next tick keeps shrinking.',
          'Is this a virus, or a moment to hold firm?',
        ],
      },
    },
    newsFlavor: [
      'BREAKING\nAutomated trading bots are selling {company} into a recursive feedback loop.',
      'BREAKING\nNo news catalyst found for the {company} sell-off -- engineers suspect a bot malfunction.',
      'Exchange engineers scramble to patch the rogue algorithm before it touches {company} again.',
    ],
    mechanic: { type: 'countdown', duringRegime: 'crash', params: { seconds: 6 } },
  },
  {
    id: 'covid-2020',
    name: 'The Global Freeze',
    icon: '🧊',
    eraLabel: 'Calibrated on 2020-style crash + circuit-breaker dynamics',
    briefing: {
      headline: 'A sudden global cyber-lockdown is spreading fast.',
      lines: [
        'A mystery outage is forcing cyber-lockdowns worldwide, and investors are fleeing into cash.',
        "Automated circuit breakers will freeze trading mid-crash to slow the panic -- you'll just have to watch.",
        'What you do the moment the freeze lifts is the real test.',
      ],
    },
    regimeShare: { calm: 0.18, euphoria: 0.16, crash: 0.14, bottom: 0.18, recovery: 0.18, rally: 0.16 },
    regimeCalibration: {
      calm: { mean: 0.006, vol: 0.009 },
      euphoria: { mean: 0.012, vol: 0.014 },
      crash: { mean: -0.13, vol: 0.04 },
      bottom: { mean: 0.002, vol: 0.026 },
      recovery: { mean: 0.018, vol: 0.018 },
      rally: { mean: 0.012, vol: 0.014 },
    },
    narrative: {
      crash: {
        title: 'Mission: The Global Freeze',
        lines: [
          'Cyber-lockdowns are spreading. Everyone is fleeing into cash at once.',
          'Circuit breakers just slammed shut -- trading is frozen while the red numbers pile up.',
          'You cannot act right now. What will you do the second it reopens?',
        ],
      },
      recovery: {
        title: 'Mission: Reopening',
        lines: [
          'The freeze lifted fast, and so did the bounce -- one of the sharpest reversals anyone has seen.',
          'Are you chasing it, or did you already miss it?',
        ],
      },
    },
    newsFlavor: [
      'BREAKING\nGlobal cyber-lockdown deepens. {company} trading paused by automatic circuit breaker.',
      'BREAKING\n{company} shares halted for 15 minutes as sell orders flood the system.',
      'Circuit breakers trip again -- {company} and the wider market locked out of trading.',
    ],
    mechanic: { type: 'tradingHalt', duringRegime: 'crash', params: { haltDays: 2 } },
  },
  {
    id: 'dotcom',
    name: 'The .Com Cyber-Euphoria',
    icon: '💻',
    eraLabel: 'Calibrated on Dot-Com Bubble-style euphoria dynamics',
    briefing: {
      headline: 'Welcome to the dawn of the Cyber-Net.',
      lines: [
        'Any project with "Quantum" or "Cyber" in its name is surging overnight -- profits optional.',
        'People are quitting their jobs to day-trade from home, certain they have it all figured out.',
        'Expect a long, intoxicating melt-up before the floor gives out.',
      ],
    },
    regimeShare: { calm: 0.16, euphoria: 0.28, crash: 0.12, bottom: 0.18, recovery: 0.14, rally: 0.12 },
    regimeCalibration: {
      calm: { mean: 0.005, vol: 0.008 },
      euphoria: { mean: 0.02, vol: 0.02 },
      crash: { mean: -0.09, vol: 0.032 },
      bottom: { mean: -0.005, vol: 0.026 },
      recovery: { mean: 0.01, vol: 0.015 },
      rally: { mean: 0.009, vol: 0.013 },
    },
    narrative: {
      euphoria: {
        title: 'Mission: Cyber-Euphoria',
        lines: [
          'Every feed is green. Ordinary traders are bragging about becoming overnight geniuses.',
          'Hype pop-ups keep flashing "another millionaire" -- and it is getting hard to ignore.',
          'Are you buying the story, or the fundamentals?',
        ],
      },
    },
    newsFlavor: [
      'BREAKING\n{company} surges again on pure hype -- no earnings to back it up.',
      'Influencers are calling {company} "the next big thing." Retail money is piling in.',
      'BREAKING\n{company} up double digits with zero news catalyst -- just vibes.',
    ],
    mechanic: { type: 'hype', duringRegime: 'euphoria', params: { popupCount: 3 } },
  },
  {
    id: 'meme-mania',
    name: 'The Moon-Shot Rebellion',
    icon: '🚀',
    eraLabel: 'Calibrated on 2020-2021 meme-stock-mania dynamics',
    briefing: {
      headline: 'A rogue crowd is coordinating a short-squeeze.',
      lines: [
        'A beloved, struggling brand becomes the target of a massive coordinated buy-in.',
        'Rocket emojis, streaming hype, and "hold to the moon" chants are everywhere.',
        'The crowd can move a lot faster than fundamentals can catch up.',
      ],
    },
    regimeShare: { calm: 0.18, euphoria: 0.24, crash: 0.14, bottom: 0.16, recovery: 0.14, rally: 0.14 },
    regimeCalibration: {
      calm: { mean: 0.006, vol: 0.009 },
      euphoria: { mean: 0.026, vol: 0.028 },
      crash: { mean: -0.1, vol: 0.038 },
      bottom: { mean: 0, vol: 0.027 },
      recovery: { mean: 0.011, vol: 0.016 },
      rally: { mean: 0.013, vol: 0.017 },
    },
    narrative: {
      euphoria: {
        title: 'Mission: Moon-Shot Rebellion',
        lines: [
          'A digital forum crowd is coordinating a buy-in strike to squeeze the short-sellers.',
          'Group chats are screaming "hold the line" -- breaking off now feels like betrayal.',
          'Are you riding the wave, or thinking for yourself?',
        ],
      },
    },
    newsFlavor: [
      'BREAKING\nA coordinated retail buy-in strike sends {company} soaring.',
      'Social forums are chanting "hold to the moon" for {company} -- FOMO is spiking hard.',
      'BREAKING\nShort-sellers are getting squeezed out of {company} as the crowd piles in.',
    ],
    mechanic: { type: 'hype', duringRegime: 'euphoria', params: { popupCount: 4 } },
  },
  {
    id: 'lost-decade',
    name: 'The Deadwood Market Churn',
    icon: '⏳',
    eraLabel: 'Calibrated on 2000-2012 "Lost Decade"-style churn',
    briefing: {
      headline: 'Every recovery here gets wiped out before it means anything.',
      lines: [
        "You're in the Deadwood Market -- every time a multi-turn recovery builds real momentum, a fresh shock resets it.",
        'It is designed to grind you down, not knock you out in one hit.',
        'The real test here is whether you keep a clear head after the fifth fake-out.',
      ],
    },
    regimeShare: { calm: 0.16, euphoria: 0.16, crash: 0.12, bottom: 0.28, recovery: 0.14, rally: 0.14 },
    regimeCalibration: {
      calm: { mean: 0.004, vol: 0.01 },
      euphoria: { mean: 0.009, vol: 0.016 },
      crash: { mean: -0.08, vol: 0.032 },
      bottom: { mean: -0.004, vol: 0.03 },
      recovery: { mean: 0.006, vol: 0.02 },
      rally: { mean: 0.006, vol: 0.018 },
    },
    narrative: {
      bottom: {
        title: 'Mission: The Deadwood Churn',
        lines: [
          'Every small bounce gets called "the real recovery" -- until it isn\'t, again.',
          "It's exhausting to keep watching. Are you still trading with a plan, or just to feel like you're doing something?",
        ],
      },
    },
    newsFlavor: [
      'Another false recovery for {company} unwinds just as fast as it started.',
      'BREAKING\n{company} stages a rally -- analysts warn it looks like the last three that failed.',
      "Investors are giving up on {company} entirely after another round-trip to nowhere.",
    ],
    mechanic: { type: 'newsStorm', duringRegime: 'bottom', params: { densityMultiplier: 2.5 } },
  },
  {
    id: 'stagflation',
    name: 'The Jagged Badlands',
    icon: '⛰️',
    eraLabel: 'Calibrated on 1970s stagflation-style volatility',
    briefing: {
      headline: 'A shortage crisis has thrown the market into chaotic instability.',
      lines: [
        'Sharp, sudden drops are followed immediately by glittering "relief rallies" that turn out to be mirages.',
        'It rewards patience and punishes chasing every jagged swing.',
        'Nothing here trends cleanly in either direction for long.',
      ],
    },
    regimeShare: { calm: 0.14, euphoria: 0.16, crash: 0.16, bottom: 0.24, recovery: 0.16, rally: 0.14 },
    regimeCalibration: {
      calm: { mean: 0.003, vol: 0.012 },
      euphoria: { mean: 0.01, vol: 0.02 },
      crash: { mean: -0.12, vol: 0.04 },
      bottom: { mean: -0.006, vol: 0.032 },
      recovery: { mean: 0.009, vol: 0.024 },
      rally: { mean: 0.008, vol: 0.02 },
    },
    narrative: {
      bottom: {
        title: 'Mission: The Jagged Badlands',
        lines: [
          'Wild drops, fake relief rallies, and constant whiplash -- nothing here trends cleanly.',
          'Are you chasing every jagged swing out of frustration, or holding your actual plan?',
        ],
      },
    },
    newsFlavor: [
      'BREAKING\n{company} spikes on a "relief rally" that fades within days.',
      'Whiplash continues for {company} -- another sharp drop follows the latest fake recovery.',
      'Analysts call {company} "un-tradeable" this week after a third violent reversal.',
    ],
    mechanic: { type: 'newsStorm', duringRegime: 'bottom', params: { densityMultiplier: 2.5 } },
  },
  {
    id: 'rate-hikes',
    name: "The Oracle's Whisper",
    icon: '🔮',
    eraLabel: 'Calibrated on 2022-style rate-hike-pivot volatility',
    briefing: {
      headline: 'A council of policymakers is moving the market with a single word.',
      lines: [
        'The market does not trend up or down for long -- it just reacts, hard, to every headline.',
        'One word from a policy speech can send prices swinging several percent within the same day.',
        'The real test is whether you can keep making decisions once the noise never stops.',
      ],
    },
    regimeShare: { calm: 0.18, euphoria: 0.14, crash: 0.1, bottom: 0.3, recovery: 0.14, rally: 0.14 },
    regimeCalibration: {
      calm: { mean: 0.004, vol: 0.014 },
      euphoria: { mean: 0.007, vol: 0.018 },
      crash: { mean: -0.05, vol: 0.03 },
      bottom: { mean: -0.002, vol: 0.034 },
      recovery: { mean: 0.006, vol: 0.02 },
      rally: { mean: 0.006, vol: 0.018 },
    },
    narrative: {
      bottom: {
        title: "Mission: The Oracle's Whisper",
        lines: [
          'Every headline swings the market a few percent in either direction.',
          'The noise never really stops -- do you stay locked in, or tune it all out?',
        ],
      },
    },
    newsFlavor: [
      'BREAKING\nA single policy speech sends {company} swinging hard within minutes.',
      'BREAKING\nConflicting headlines about {company} hit every few minutes -- nobody can keep up.',
      'Another rate-path rumor moves {company} sharply before being walked back an hour later.',
    ],
    mechanic: { type: 'newsStorm', duringRegime: 'bottom', params: { densityMultiplier: 3 } },
  },
];

if (import.meta.env?.DEV) {
  SCENARIOS.forEach((s) => {
    const shareSum = REGIMES.reduce((acc, r) => acc + s.regimeShare[r], 0);
    if (Math.abs(shareSum - 1) > 1e-6) {
      // eslint-disable-next-line no-console
      console.warn(`Scenario ${s.id} regimeShare sums to ${shareSum}, expected 1`);
    }
  });
}

export function pickScenario(): ScenarioDef {
  return SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];
}
