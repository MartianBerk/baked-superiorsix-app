import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  ApiError,
  listBalances,
  setBalancePaid,
  type PlayerBalance,
} from '@/api';
import { useAuth } from '@/auth';
import { formatPrizePounds } from '@/features/scores/gamedayHeader';
import { scoreListChrome } from '@/features/scores/scoreListChrome';
import { colors } from '@/theme';

function playerLabel(row: PlayerBalance): string {
  const base = `${row.first_name} ${row.last_name}`.trim();
  if (row.nickname) {
    return base ? `${base} · ${row.nickname}` : row.nickname;
  }
  return base || row.email || row.auth_id;
}

function formatOwed(pence: number): string {
  return formatPrizePounds(pence) || '£0';
}

/**
 * Admin users Balances: current-round buy-in owed / paid, with paid toggle.
 */
export function AdminBalancesPanel() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [buyInPence, setBuyInPence] = useState(0);
  const [roundId, setRoundId] = useState<number | null>(null);
  const [rows, setRows] = useState<PlayerBalance[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!token) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const payload = await listBalances(token);
      setRoundId(payload.round_id);
      setBuyInPence(payload.buy_in_pence);
      setRows(payload.balances);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load balances.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onTogglePaid = async (row: PlayerBalance) => {
    if (!token || busyId) {
      return;
    }
    setBusyId(row.auth_id);
    setError(null);
    try {
      const updated = await setBalancePaid(token, row.auth_id, !row.paid);
      setRows((prev) =>
        prev.map((item) => (item.auth_id === updated.auth_id ? updated : item)),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update paid state.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.lede}>
          {roundId == null
            ? 'No round in progress.'
            : `Buy-in ${formatOwed(buyInPence)} per player`}
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={() => {
            void refresh();
          }}
        >
          <Text style={styles.reload}>{loading ? 'Loading…' : 'Reload'}</Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {loading && rows.length === 0 ? (
        <ActivityIndicator color={colors.textMuted} style={styles.spinner} />
      ) : null}
      {roundId != null && rows.length === 0 && !loading && !error ? (
        <Text style={styles.empty}>No players on the roster.</Text>
      ) : null}
      {rows.map((row) => {
        const busy = busyId === row.auth_id;
        return (
          <View key={row.auth_id} style={scoreListChrome.sectionCard}>
            <View style={styles.row}>
              <View style={styles.leading}>
                <Text style={styles.name} numberOfLines={2}>
                  {playerLabel(row)}
                </Text>
                <Text style={styles.meta}>
                  {row.paid
                    ? 'Paid'
                    : `Owes ${formatOwed(row.owed_pence)}`}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  row.paid
                    ? `Mark ${playerLabel(row)} unpaid`
                    : `Mark ${playerLabel(row)} paid`
                }
                disabled={busyId != null}
                onPress={() => {
                  void onTogglePaid(row);
                }}
                style={({ pressed }) => [
                  styles.button,
                  (pressed || busy) && styles.pressed,
                  busyId != null && styles.buttonDisabled,
                ]}
              >
                {busy ? (
                  <ActivityIndicator color={colors.text} />
                ) : (
                  <Text style={styles.buttonText}>
                    {row.paid ? 'Mark unpaid' : 'Mark paid'}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 12,
  },
  lede: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  reload: {
    color: colors.accentBright,
    fontSize: 14,
    fontWeight: '500',
  },
  error: {
    color: colors.amber,
    fontSize: 13,
    marginBottom: 10,
  },
  spinner: {
    marginVertical: 16,
  },
  empty: {
    color: colors.textMuted,
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.menuBar,
  },
  leading: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  meta: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
  },
  button: {
    backgroundColor: colors.fab,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: 108,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
  },
});
