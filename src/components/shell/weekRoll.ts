/**
 * Parse the header round label (`#n`) for the game-week roll.
 * Settled output must match `formatRoundLabel`.
 */

import { formatRoundLabel } from '@/features/scores/gamedayHeader';

const ROUND_RE = /^#(\d+)$/;

/** Whole animation budget — slower than the pot roll, exactly 0.5s. */
export const WEEK_ROLL_MS = 500;

export function parseRoundLabel(label: string): number | null {
  const match = ROUND_RE.exec(label.trim());
  if (!match) {
    return null;
  }
  const week = Number(match[1]);
  if (!Number.isFinite(week) || week < 1) {
    return null;
  }
  return Math.trunc(week);
}

/** Previous week label for the upward roll (`#n-1`). Empty when week is 1. */
export function previousRoundLabel(week: number): string {
  if (!Number.isFinite(week) || week <= 1) {
    return '';
  }
  return formatRoundLabel(week - 1);
}
