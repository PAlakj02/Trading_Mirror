import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { advanceTurn, buy, initGame, sell } from '../engine/simulation';
import { generateCheckInTurns } from '../engine/regimes';
import { pickScenario } from '../engine/scenarios';
import { DEFAULT_STARTING_CASH } from '../engine/types';
import type { CheckIn, EmotionKey, GameState, SessionLength } from '../engine/types';
import { db } from '../lib/firebase';
import { useAuth } from './AuthContext';

export type Screen = 'intro' | 'draft' | 'briefing' | 'gameplay' | 'report';

// One session doc per account -- testing-phase scope is one account, one
// active game, one completed report at a time. A fresh save simply overwrites
// the previous one.
const sessionRef = (uid: string) => doc(db, 'sessions', uid);

async function loadSavedSession(uid: string): Promise<AppState | null> {
  try {
    const snap = await getDoc(sessionRef(uid));
    if (!snap.exists()) return null;
    const saved = snap.data() as AppState;
    if (!saved || saved.screen === 'intro') return null;
    return saved;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Trade of Minds: failed to load saved session from Firestore.', err);
    return null;
  }
}

async function saveSession(uid: string, state: AppState) {
  try {
    if (state.screen === 'intro') {
      await deleteDoc(sessionRef(uid));
    } else {
      await setDoc(sessionRef(uid), state);
    }
  } catch (err) {
    // network hiccup, or Firestore not provisioned / rules not published yet --
    // autosave is best-effort and will retry on the next change, but log loudly
    // since a silent failure here looks identical to "nothing to resume."
    // eslint-disable-next-line no-console
    console.error('Trade of Minds: failed to save session to Firestore.', err);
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
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const [state, dispatch] = useReducer(reducer, initialState);
  const [pendingResume, setPendingResume] = useState<AppState | null>(null);
  // Guards autosave until the remote fetch for the *current* uid has resolved,
  // so we never overwrite a real saved session with a fresh local initialState
  // while it's still loading (or write one account's state under another's).
  const loadedForUid = useRef<string | null>(null);

  // On login/logout/account switch: drop any local game state and check
  // Firestore for a session left over from a previous visit on this account.
  useEffect(() => {
    let cancelled = false;
    loadedForUid.current = null;
    dispatch({ type: 'RESTART' });
    setPendingResume(null);

    if (!uid) return;
    loadSavedSession(uid).then((saved) => {
      if (cancelled) return;
      if (saved) setPendingResume(saved);
      loadedForUid.current = uid;
    });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  // Autosave on every change, once loaded for this account; clears itself
  // once back at the intro screen (fresh/finished-and-restarted).
  useEffect(() => {
    if (!uid || loadedForUid.current !== uid) return;
    saveSession(uid, state);
  }, [state, uid]);

  const resumeSession = () => {
    setPendingResume((saved) => {
      if (saved) dispatch({ type: 'RESTORE_SESSION', state: saved });
      return null;
    });
  };

  const dismissResume = () => {
    setPendingResume(null);
    if (uid) deleteDoc(sessionRef(uid)).catch(() => {});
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
