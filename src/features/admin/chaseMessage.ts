import { formatPrizePounds } from '@/features/scores/gamedayHeader';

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
      return `${amount}: ${sortedNames(names).join(', ')}`;
    });
}

/**
 * Weekly group SMS: greeting, players yet to pick, then owed amounts
 * from smallest upward. Amount lines appear only when someone owes that sum.
 */
export function buildChaseMessage(opts: {
  yetToPick: ChasePickSource[];
  matchCount: number;
  balances: ChaseBalanceSource[];
}): string {
  const lines = [
    'Hey Y\u2019all,',
    '',
    `Predictions: ${namesYetToPick(opts.yetToPick, opts.matchCount).join(', ')}`,
    ...owedLines(opts.balances),
  ];
  return lines.join('\n');
}
