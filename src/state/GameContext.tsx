import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import { advanceTurn, buy, initGame, sell } from '../engine/simulation';
import { generateCheckInTurns } from '../engine/regimes';
import { pickScenario } from '../engine/scenarios';
import { DEFAULT_STARTING_CASH } from '../engine/types';
import type { CheckIn, EmotionKey, GameState, SessionLength } from '../engine/types';

export type Screen = 'intro' | 'draft' | 'briefing' | 'gameplay' | 'report';

// Browser-local autosave -- no accounts/login. Ties progress to this specific
// browser only; clearing site data or switching devices loses it, same as any
// other local-only browser game save.
const STORAGE_KEY = 'trading-mirror-session-v1';

function loadSavedSession(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || parsed.screen === 'intro') return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveSession(state: AppState) {
  try {
    if (state.screen === 'intro') {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // localStorage unavailable (private browsing, quota, etc.) -- resume is a nice-to-have, fail silently
  }
}

interface AppState {
  screen: Screen;
  sessionLength: SessionLength | null;
  startingCash: number;
  draftPicks: string[];
  game: GameState | null;
  /** App-level UI pause -- freezes day progression and trading, never touches GameState/engine. */
  paused: boolean;
}

type Action =
  | { type: 'BEGIN_SETUP'; sessionLength: SessionLength; startingCash: number }
  | { type: 'TOGGLE_PICK'; companyId: string }
  | { type: 'CONFIRM_DRAFT' }
  | { type: 'BEGIN_GAMEPLAY' }
  | { type: 'BUY'; stockId: string; qty: number }
  | { type: 'SELL'; stockId: string; qty: number }
  | { type: 'NEXT_TURN' }
  | { type: 'SUBMIT_CHECKIN'; confidence: number; emotion: EmotionKey; intensity: number }
  | { type: 'SET_PAUSED'; paused: boolean }
  | { type: 'RESTORE_SESSION'; state: AppState }
  | { type: 'RESTART' };

const initialState: AppState = {
  screen: 'intro',
  sessionLength: null,
  startingCash: DEFAULT_STARTING_CASH,
  draftPicks: [],
  game: null,
  paused: false,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'BEGIN_SETUP':
      return {
        ...state,
        screen: 'draft',
        sessionLength: action.sessionLength,
        startingCash: action.startingCash,
        draftPicks: [],
      };

    case 'TOGGLE_PICK': {
      if (!state.sessionLength) return state;
      const exists = state.draftPicks.includes(action.companyId);
      if (exists) {
        return { ...state, draftPicks: state.draftPicks.filter((id) => id !== action.companyId) };
      }
      if (state.draftPicks.length >= state.sessionLength.draftSize) return state;
      return { ...state, draftPicks: [...state.draftPicks, action.companyId] };
    }

    case 'CONFIRM_DRAFT': {
      if (!state.sessionLength || state.draftPicks.length !== state.sessionLength.draftSize) return state;
      const scenario = pickScenario();
      const game = initGame(state.sessionLength, state.draftPicks, state.startingCash, scenario);
      return { ...state, screen: 'briefing', game };
    }

    case 'BEGIN_GAMEPLAY': {
      if (!state.game) return state;
      return { ...state, screen: 'gameplay' };
    }

    case 'BUY': {
      if (!state.game || state.paused) return state;
      return { ...state, game: buy(state.game, action.stockId, action.qty) };
    }

    case 'SELL': {
      if (!state.game || state.paused) return state;
      return { ...state, game: sell(state.game, action.stockId, action.qty) };
    }

    case 'NEXT_TURN': {
      if (!state.game || state.game.pendingCheckIn || state.paused) return state;
      const advanced = advanceTurn(state.game);
      const checkInTurns = generateCheckInTurns(
        advanced.sessionLength.turns,
        advanced.sessionLength.checkInEvery,
        advanced.segments,
      );
      const pendingCheckIn = checkInTurns.includes(advanced.turn) ? { turn: advanced.turn } : null;
      const game = { ...advanced, pendingCheckIn };
      const screen: Screen = game.finished && !pendingCheckIn ? 'report' : state.screen;
      return { ...state, game, screen };
    }

    case 'SUBMIT_CHECKIN': {
      if (!state.game || !state.game.pendingCheckIn) return state;
      const checkIn: CheckIn = {
        turn: state.game.pendingCheckIn.turn,
        confidence: action.confidence,
        emotion: action.emotion,
        intensity: action.intensity,
      };
      const game: GameState = {
        ...state.game,
        checkIns: [...state.game.checkIns, checkIn],
        pendingCheckIn: null,
      };
      const screen: Screen = game.finished ? 'report' : state.screen;
      return { ...state, game, screen };
    }

    case 'SET_PAUSED':
      return { ...state, paused: action.paused };

    case 'RESTORE_SESSION':
      return { ...action.state, paused: false };

    case 'RESTART':
      return initialState;

    default:
      return state;
  }
}

interface GameContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  /** A saved session found on load, awaiting the player's choice -- null once resumed or dismissed. */
  pendingResume: AppState | null;
  resumeSession: () => void;
  dismissResume: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [pendingResume, setPendingResume] = useState<AppState | null>(null);

  // check once on mount for a session left over from a previous visit
  useEffect(() => {
    setPendingResume(loadSavedSession());
  }, []);

  // autosave on every change; clears itself once back at the intro screen (fresh/finished-and-reset)
  useEffect(() => {
    saveSession(state);
  }, [state]);

  const resumeSession = () => {
    setPendingResume((saved) => {
      if (saved) dispatch({ type: 'RESTORE_SESSION', state: saved });
      return null;
    });
  };

  const dismissResume = () => {
    setPendingResume(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const value = useMemo(
    () => ({ state, dispatch, pendingResume, resumeSession, dismissResume }),
    [state, pendingResume],
  );
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within a GameProvider');
  return ctx;
}
