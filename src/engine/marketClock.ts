// Display-only market clock. The engine still counts in turns; every screen
// shows those turns as times inside one trading session, 9:30 AM -> 4:00 PM.
// A 7-turn Quick Round moves one hour per turn (9:30, 10:30 ... 3:30, 4:00),
// longer seasons split the same session into shorter steps.

const OPEN = 9 * 60 + 30; // 9:30 AM
const CLOSE = 16 * 60; // 4:00 PM
const SESSION = CLOSE - OPEN; // 390 minutes

/** Minutes the clock moves per turn. */
export function stepMinutes(totalTurns: number): number {
  if (totalTurns <= 7) return 60;
  return Math.max(5, Math.round(SESSION / totalTurns / 5) * 5);
}

/** True when each turn is a full hour (the Quick Round). */
export function isHourly(totalTurns: number): boolean {
  return stepMinutes(totalTurns) === 60;
}

function minutesAt(turn: number, totalTurns: number): number {
  if (turn >= totalTurns) return CLOSE;
  return Math.min(CLOSE, OPEN + Math.max(0, turn) * stepMinutes(totalTurns));
}

function format(mins: number, compact = false): string {
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const h = ((h24 + 11) % 12) + 1;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  return compact ? `${h}:${String(m).padStart(2, '0')}` : `${h}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** Market time at a turn, e.g. "11:30 AM". Turn 0 is the opening bell. */
export function clockAt(turn: number, totalTurns: number): string {
  return format(minutesAt(turn, totalTurns));
}

/** Same as clockAt without AM/PM, for tight axis labels. */
export function clockShort(turn: number, totalTurns: number): string {
  return format(minutesAt(turn, totalTurns), true);
}

export const SESSION_HOURS_LABEL = '9:30 AM – 4:00 PM';

/** How long the session lasts, e.g. "7 hours" or "6.5 hours · 15 updates". */
export function sessionLengthLabel(totalTurns: number): string {
  return isHourly(totalTurns) ? `${totalTurns} hours` : `6.5 hours · ${totalTurns} updates`;
}
