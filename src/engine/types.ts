// Core domain types for the Trade of Mind simulation engine.
// Written fresh for this project, not derived from any reference implementation.

import type { GameEvent } from './events';
import type { ScenarioDef } from './scenarios';

export type Sector =
  | 'Tech'
  | 'Retail'
  | 'Food & Bev'
  | 'Auto'
  | 'Entertainment'
  | 'Finance';

export interface Company {
  id: string;
  name: string;
  ticker: string;
  sector: Sector;
  /** 1 (very stable) to 5 (very volatile), reflects real-world reputation, not a spoiler. */
  tier: 1 | 2 | 3 | 4 | 5;
  color: string;
}

/** A per-session behavioral "story arc" applied to a drafted stock, reshuffled every session. */
export type Archetype =
  | 'steady'
  | 'momentum'
  | 'valueDip'
  | 'lateSurge'
  | 'volatileChop'
  | 'fakeRecovery';

export interface Stock {
  company: Company;
  archetype: Archetype;
  price: number;
  priceHistory: number[];
  sentiment: number; // 0-100, crowd sentiment gauge
  qty: number;
  avgCost: number;
  firstBuyTurn: number | null;
}

export type Regime =
  | 'calm'
  | 'euphoria'
  | 'crash'
  | 'bottom'
  | 'recovery'
  | 'rally';

export interface RegimeSegment {
  regime: Regime;
  fromTurn: number; // inclusive
  toTurn: number; // inclusive
}

export type EmotionKey =
  | 'fear'
  | 'anger'
  | 'joy'
  | 'sadness'
  | 'anticipation'
  | 'surprise';

export interface Trade {
  turn: number;
  stockId: string;
  side: 'buy' | 'sell';
  qty: number;
  price: number;
  amount: number;
  sentimentAtTrade: number;
  regimeAtTrade: Regime;
}

export interface ClosedPosition {
  stockId: string;
  qty: number;
  entryTurn: number;
  exitTurn: number;
  holdingLength: number;
  wasWinner: boolean;
  entryPrice: number;
  exitPrice: number;
}

export interface CheckIn {
  turn: number;
  confidence: number; // 0-100 self-report
  emotion: EmotionKey;
  intensity: number; // 1-5
}

export type SessionLengthId = 'quick' | 'standard' | 'full';

export interface SessionLength {
  id: SessionLengthId;
  label: string;
  minutesHint: string;
  turns: number;
  draftSize: number;
  checkInEvery: number; // schedule a check-in roughly every N turns
}

export interface GameState {
  sessionLength: SessionLength;
  startingCash: number;
  scenario: ScenarioDef;
  segments: RegimeSegment[];
  turn: number;
  cash: number;
  stocks: Stock[];
  indexValue: number;
  indexHistory: number[];
  volState: 'Calm' | 'Normal' | 'Turbulent';
  trades: Trade[];
  closedPositions: ClosedPosition[];
  checkIns: CheckIn[];
  pendingCheckIn: { turn: number } | null;
  finished: boolean;
  earningsTurns: number[];
  newsSlots: { turn: number; stockId: string }[];
  /** Events fired on the most recently advanced turn, purely cosmetic, never read by scoring. */
  turnEvents: GameEvent[];
}

export const DEFAULT_STARTING_CASH = 10_000;
export const STARTING_CASH_PRESETS = [1_000, 5_000, 10_000, 25_000, 50_000];
export const MIN_STARTING_CASH = 500;
export const MAX_STARTING_CASH = 1_000_000;
