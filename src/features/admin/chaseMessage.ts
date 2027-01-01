import { formatPrizePounds } from '@/features/scores/gamedayHeader';

const LONDON_TZ = 'Europe/London';

export type ChaseNameSource = {
  nickname: string | null;
  first_name: string;
};

export type ChaseBalanceSource = ChaseNameSource & {
  owed_pence: number;
};

export type ChasePickSource = ChaseNameSource & {
  prediction_count: number;
};

/** Nickname when present, otherwise first name only. */
export function chaseDisplayName(player: ChaseNameSource): string {
  const nick = player.nickname?.trim();
  if (nick) {
    return nick;
  }
  return player.first_name.trim();
}

function sortedNames(names: string[]): string[] {
  return [...names]
    .filter((name) => name.length > 0)
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

/** One name alone; two names with “ & ”; three or more with commas and a final “ & ”. */
export function joinChaseNames(names: string[]): string {
  const sorted = sortedNames(names);
  if (sorted.length <= 1) {
    return sorted[0] ?? '';
  }
  if (sorted.length === 2) {
    return `${sorted[0]} & ${sorted[1]}`;
  }
  return `${sorted.slice(0, -1).join(', ')} & ${sorted[sorted.length - 1]}`;
}

function namesYetToPick(
  players: ChasePickSource[],
  matchCount: number,
): string[] {
  if (matchCount <= 0) {
    return [];
  }
  return sortedNames(
    players
      .filter((player) => player.prediction_count < matchCount)
      .map(chaseDisplayName),
  );
}

function owedLines(balances: ChaseBalanceSource[]): string[] {
  const byAmount = new Map<number, string[]>();
  for (const row of balances) {
    if (row.owed_pence <= 0) {
      continue;
    }
    const names = byAmount.get(row.owed_pence) ?? [];
    names.push(chaseDisplayName(row));
    byAmount.set(row.owed_pence, names);
  }
  return [...byAmount.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([pence, names]) => {
      const amount = formatPrizePounds(pence) || `£${pence / 100}`;
      return `${amount}: ${joinChaseNames(names)}`;
    });
}

function londonDayKey(value: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: LONDON_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(value);
}

function utcDayMs(dayKey: string): number | null {
  const [year, month, day] = dayKey.split('-').map(Number);
  if (!year || !month || !day) {
    return null;
  }
  return Date.UTC(year, month - 1, day);
}

/**
 * Whole calendar days until kickoff in Europe/London.
 * Kickoff today is 0; a past kickoff is also 0.
 */
export function daysUntilKickoffLondon(
  kickoffIso: string | null,
  now: Date = new Date(),
): number | null {
  if (!kickoffIso) {
    return null;
  }
  const kickoff = new Date(kickoffIso);
  if (Number.isNaN(kickoff.getTime())) {
    return null;
  }
  const kickoffDay = utcDayMs(londonDayKey(kickoff));
  const today = utcDayMs(londonDayKey(now));
  if (kickoffDay == null || today == null) {
    return null;
  }
  return Math.max(0, Math.round((kickoffDay - today) / 86_400_000));
}

/**
 * Weekly group SMS: greeting, days to kickoff, players yet to pick,
 * owed amounts from smallest upward, then a thanks line.
 */
export function buildChaseMessage(opts: {
  yetToPick: ChasePickSource[];
  matchCount: number;
  balances: ChaseBalanceSource[];
  firstKickoff: string | null;
  now?: Date;
}): string {
  const days = daysUntilKickoffLondon(opts.firstKickoff, opts.now);
  const dayWord = days === 1 ? 'day' : 'days';
  const greeting =
    days == null
      ? 'Hey Y\u2019all'
      : `Hey Y\u2019all, ${days} ${dayWord} to go\u2026`;
  const lines = [
    greeting,
    '',
    `Predictions: ${joinChaseNames(namesYetToPick(opts.yetToPick, opts.matchCount))}`,
    ...owedLines(opts.balances),
    '',
    'Thanks everyone & good luck',
  ];
  return lines.join('\n');
}
