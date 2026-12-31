import { formatPrizePounds } from '@/features/scores/gamedayHeader';

const WINDOW_MS = 24 * 60 * 60 * 1000;
export const OWE_BANNER_CYCLE_MS = 30_000;

/** True in the 24 hours before first kickoff; stops at kickoff. */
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
  return kickoff - WINDOW_MS <= nowMs && nowMs < kickoff;
}

export function formatOweBannerLine(owedPence: number): string | null {
  const amount = formatPrizePounds(owedPence);
  if (!amount) {
    return null;
  }
  return `You owe ${amount}`;
}
