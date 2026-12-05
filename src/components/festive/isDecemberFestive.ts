/**
 * December chrome gate (device-local calendar month).
 *
 * Force ON for screenshots / demos outside December:
 * - set `FORCE_DECEMBER_FESTIVE` below to `true`, or
 * - `EXPO_PUBLIC_FORCE_DECEMBER_FESTIVE=1` in `.env`
 */
export const FORCE_DECEMBER_FESTIVE = false;

export function isDecemberFestive(now: Date = new Date()): boolean {
  if (FORCE_DECEMBER_FESTIVE) return true;
  if (process.env.EXPO_PUBLIC_FORCE_DECEMBER_FESTIVE === '1') return true;
  // getMonth() is 0-based; 11 === December (device local).
  return now.getMonth() === 11;
}
