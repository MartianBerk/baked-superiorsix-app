import { formatPrizePounds } from '@/features/scores/gamedayHeader';

const WINDOW_MS = 24 * 60 * 60 * 1000;
export const OWE_BANNER_CYCLE_MS = 15_000;
/** How often the logged-in player's own balance is reloaded. */
export const OWE_BALANCE_POLL_MS = 30_000;

/** True from 24 hours before first kickoff, including after kickoff. */
export function oweBannerWindowOpen(
  firstKickoffIso: string | null | undefined,
  nowMs = Date.now(),
): boolean {
  if (!firstKickoffIso) {
    return false;
  }
  const kickoff = Date.parse(firstKickoffIso);
  if (!Number.isFinite(kickoff)) {
    return false;
  }
  return nowMs >= kickoff - WINDOW_MS;
}

export function formatOweBannerLine(owedPence: number): string | null {
  const amount = formatPrizePounds(owedPence);
  if (!amount) {
    return null;
  }
  return `You owe ${amount}`;
}

/**
 * Current-week-only debt shows from 24 hours before kickoff, and after
 * kickoff while still unpaid. More than 24 hours before kickoff it stays
 * hidden unless the player has rolled-over debt from an earlier week.
 */
export function oweBannerEligible(options: {
  owedPence: number;
  rolledOver: boolean;
  firstKickoffIso: string | null | undefined;
  nowMs?: number;
}): boolean {
  if (options.owedPence <= 0) {
    return false;
  }
  if (options.rolledOver) {
    return true;
  }
  return oweBannerWindowOpen(options.firstKickoffIso, options.nowMs);
}
