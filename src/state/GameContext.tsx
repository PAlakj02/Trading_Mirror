import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { advanceTurn, buy, initGame, sell } from '../engine/simulation';
import { generateCheckInTurns } from '../engine/regimes';
import { pickScenario } from '../engine/scenarios';
import { DEFAULT_STARTING_CASH } from '../engine/types';
import type { CheckIn, EmotionKey, GameState, SessionLength } from '../engine/types';

export type Screen = 'intro' | 'draft' | 'briefing' | 'gameplay' | 'report';

// One saved session per browser (no accounts): the current game, or the last
// finished report, persisted to localStorage so a refresh or a return visit
// can pick up where the player left off. A fresh save overwrites the last one.
const STORAGE_KEY = 'trade-of-mind:session';

function loadSavedSession(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as AppState;
    if (!saved || saved.screen === 'intro') return null;
    return saved;
  } catch {
    return null;
  }
}

function saveSession(state: AppState) {
  try {
    if (state.screen === 'intro') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full / blocked (private mode): autosave is best-effort.
  }
}

// The player's display name lives under its own key so it outlives any one
// game: starting over or dismissing a saved session keeps it.
const NAME_KEY = 'trade-of-mind:name';
/** Longest name we accept, keeps it tidy on the report, PDF and share card. */
export const MAX_NAME_LENGTH = 40;

function loadSavedName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveName(name: string) {
  try {
    if (name.trim()) localStorage.setItem(NAME_KEY, name.trim());
    else localStorage.removeItem(NAME_KEY);
  } catch {
    // ignore
  }
}

function clearSavedSession() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

interface AppState {
  screen: Screen;
  /** Optional display name shown on the report, PDF and share card. No account behind it. */
  playerName: string;
  sessionLength: SessionLength | null;
  startingCash: number;
  draftPicks: string[];
  game: GameState | null;
  /** App-level UI pause, freezes day progression and trading, never touches GameState/engine. */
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
  | { type: 'SET_NAME'; name: string }
  | { type: 'RESTORE_SESSION'; state: AppState }
  | { type: 'RESTART' };

const initialState: AppState = {
  screen: 'intro',
  playerName: '',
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

    case 'SET_NAME':
      return { ...state, playerName: action.name.slice(0, MAX_NAME_LENGTH) };

    case 'RESTORE_SESSION':
      // Sessions saved before names existed have no playerName; keep the current one.
      return { ...action.state, playerName: action.state.playerName || state.playerName, paused: false };

    case 'RESTART':
      return { ...initialState, playerName: state.playerName };

    default:
      return state;
  }
}

interface GameContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  /** A saved session found on load, awaiting the player's choice, null once resumed or dismissed. */
  pendingResume: AppState | null;
  resumeSession: () => void;
  dismissResume: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState, (init) => ({ ...init, playerName: loadSavedName() }));
  // A session left over from a previous visit in this browser, offered once on load.
  const [pendingResume, setPendingResume] = useState<AppState | null>(() => loadSavedSession());
  // Hold off autosaving until the player has resumed or dismissed, so the
  // fresh initialState never overwrites the saved session in the meantime.
  const resumeDecided = useRef(pendingResume === null);

  // Autosave on every change; clears itself once back at the intro screen.
  useEffect(() => {
    if (!resumeDecided.current) return;
    saveSession(state);
  }, [state]);

  useEffect(() => {
    saveName(state.playerName);
  }, [state.playerName]);

  const resumeSession = () => {
    resumeDecided.current = true;
    setPendingResume((saved) => {
      if (saved) dispatch({ type: 'RESTORE_SESSION', state: saved });
      return null;
    });
  };

  const dismissResume = () => {
    resumeDecided.current = true;
    setPendingResume(null);
    clearSavedSession();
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
