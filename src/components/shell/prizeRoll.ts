/**
 * Parse / format the header prize label for the money-counter roll.
 * Settled output must match `formatPrizePounds` (`£28` / `£14.50`).
 */

export type ParsedPrize = {
  /** Amount in the smallest displayed unit (pounds, or pence when decimals). */
  minor: number;
  decimals: 0 | 2;
};

const PRIZE_RE = /^£(\d+)(?:\.(\d{2}))?$/;

/** Whole animation budget — stay under the 1.5s cap with settle margin. */
export const POT_ROLL_MS = 1200;

export function parsePrizeLabel(label: string): ParsedPrize | null {
  const match = PRIZE_RE.exec(label.trim());
  if (!match) {
    return null;
  }
  const whole = Number(match[1]);
  if (!Number.isFinite(whole) || whole < 0) {
    return null;
  }
  if (match[2] != null) {
    const frac = Number(match[2]);
    if (!Number.isFinite(frac)) {
      return null;
    }
    return { minor: whole * 100 + frac, decimals: 2 };
  }
  return { minor: whole, decimals: 0 };
}

/** Intermediate counter text — same glyph set as the settled header pot. */
export function formatPrizeMinor(minor: number, decimals: 0 | 2): string {
  const clamped = Math.max(0, minor);
  if (decimals === 0) {
    return `£${Math.round(clamped)}`;
  }
  const pence = Math.round(clamped);
  const pounds = Math.floor(pence / 100);
  const rest = pence % 100;
  return `£${pounds}.${rest.toString().padStart(2, '0')}`;
}

/**
 * Digit places for a fixed-width odometer matching the settled amount
 * (no leading-zero padding beyond the final digit count).
 */
export function prizeDigitPlaces(parsed: ParsedPrize): number[] {
  const settled = formatPrizeMinor(parsed.minor, parsed.decimals).slice(1);
  const digits = settled.replace('.', '');
  const places: number[] = [];
  for (let i = 0; i < digits.length; i += 1) {
    const power = digits.length - 1 - i;
    places.push(10 ** power);
  }
  return places;
}
