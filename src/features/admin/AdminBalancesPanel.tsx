import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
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

function formatPounds(pence: number): string {
  return formatPrizePounds(pence) || '£0';
}

function defaultAmountPounds(owedPence: number): string {
  if (owedPence <= 0) {
    return '0';
  }
  const pounds = owedPence / 100;
  return Number.isInteger(pounds) ? String(pounds) : pounds.toFixed(2);
}

function parsePoundsToPence(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  return Math.round(value * 100);
}

function rowMeta(row: PlayerBalance): string {
  const parts: string[] = [];
  if (row.owed_pence > 0) {
    parts.push(`Owes ${formatPounds(row.owed_pence)}`);
  } else {
    parts.push('Paid');
  }
  if (row.bank_pence > 0) {
    parts.push(`bank ${formatPounds(row.bank_pence)}`);
  }
  return parts.join(' · ');
}

/**
 * Admin users Balances: cumulative buy-in owed, with an amount widget on Mark paid.
 */
export function AdminBalancesPanel() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [buyInPence, setBuyInPence] = useState(0);
  const [roundId, setRoundId] = useState<number | null>(null);
  const [rows, setRows] = useState<PlayerBalance[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [amountText, setAmountText] = useState('');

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

  const openPayment = (row: PlayerBalance) => {
    setPayingId(row.auth_id);
    setAmountText(defaultAmountPounds(row.owed_pence));
    setError(null);
  };

  const cancelPayment = () => {
    setPayingId(null);
    setAmountText('');
  };

  const savePayment = async (row: PlayerBalance) => {
    if (!token || busyId) {
      return;
    }
    const amountPence = parsePoundsToPence(amountText);
    if (amountPence == null) {
      setError('Enter a payment amount greater than zero.');
      return;
    }
    setBusyId(row.auth_id);
    setError(null);
    try {
      const updated = await setBalancePaid(token, row.auth_id, amountPence);
      setRows((prev) =>
        prev.map((item) => (item.auth_id === updated.auth_id ? updated : item)),
      );
      setPayingId(null);
      setAmountText('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not record payment.');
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
            : `Buy-in ${formatPounds(buyInPence)} per player each week`}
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
        const paying = payingId === row.auth_id;
        return (
          <View key={row.auth_id} style={scoreListChrome.sectionCard}>
            <View style={styles.row}>
              <View style={styles.leading}>
                <Text style={styles.name} numberOfLines={2}>
                  {playerLabel(row)}
                </Text>
                <Text style={styles.meta}>{rowMeta(row)}</Text>
              </View>
              {paying ? null : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Mark ${playerLabel(row)} paid`}
                  disabled={busyId != null}
                  onPress={() => {
                    openPayment(row);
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
                    <Text style={styles.buttonText}>Mark paid</Text>
                  )}
                </Pressable>
              )}
            </View>
            {paying ? (
              <View style={styles.widget}>
                <Text style={styles.widgetLabel}>Amount (£)</Text>
                <TextInput
                  style={styles.input}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="decimal-pad"
                  editable={busyId == null}
                  value={amountText}
                  onChangeText={setAmountText}
                  placeholder={defaultAmountPounds(row.owed_pence)}
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel={`Payment amount for ${playerLabel(row)}`}
                />
                <View style={styles.widgetActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Cancel payment for ${playerLabel(row)}`}
                    disabled={busyId != null}
                    onPress={cancelPayment}
                    style={({ pressed }) => [
                      styles.secondaryButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.secondaryButtonText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Save payment for ${playerLabel(row)}`}
                    disabled={busyId != null}
                    onPress={() => {
                      void savePayment(row);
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
                      <Text style={styles.buttonText}>Save</Text>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : null}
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
  widget: {
    paddingHorizontal: 12,
    paddingBottom: 10,
    gap: 8,
    backgroundColor: colors.menuBar,
  },
  widgetLabel: {
    color: colors.textMuted,
    fontSize: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: colors.text,
    fontSize: 14,
    maxWidth: 160,
  },
  widgetActions: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  button: {
    backgroundColor: colors.fab,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: 108,
    alignItems: 'center',
  },
  secondaryButton: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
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
