import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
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

const AMOUNT_STEP_POUNDS = 2;

function parseAmountPounds(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 0;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
}

function formatAmountPounds(pounds: number): string {
  const clamped = Math.max(0, pounds);
  return Number.isInteger(clamped) ? String(clamped) : clamped.toFixed(2);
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

function sortedBalances(rows: PlayerBalance[]): PlayerBalance[] {
  return [...rows].sort((a, b) => {
    if (b.owed_pence !== a.owed_pence) {
      return b.owed_pence - a.owed_pence;
    }
    return playerLabel(a).localeCompare(playerLabel(b));
  });
}

function owedSummary(rows: PlayerBalance[]): string {
  const owing = rows.filter((row) => row.owed_pence > 0);
  const totalPence = owing.reduce((sum, row) => sum + row.owed_pence, 0);
  if (owing.length === 0) {
    return 'Nothing owed';
  }
  const playerWord = owing.length === 1 ? 'player' : 'players';
  return `${formatPounds(totalPence)} owed across ${owing.length} ${playerWord}`;
}

/**
 * Admin users Balances: cumulative buy-in owed, with a centered payment
 * overlay on Mark paid.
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

  const payingRow = rows.find((row) => row.auth_id === payingId) ?? null;
  const payingBusy = payingRow != null && busyId === payingRow.auth_id;
  const listedRows = sortedBalances(rows);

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
    if (busyId) {
      return;
    }
    setPayingId(null);
    setAmountText('');
    setError(null);
  };

  const stepAmount = (deltaPounds: number) => {
    if (busyId) {
      return;
    }
    const next = Math.max(0, parseAmountPounds(amountText) + deltaPounds);
    setAmountText(formatAmountPounds(next));
    setError(null);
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
      {error && payingRow == null ? <Text style={styles.error}>{error}</Text> : null}
      {loading && rows.length === 0 ? (
        <ActivityIndicator color={colors.textMuted} style={styles.spinner} />
      ) : null}
      {roundId != null && rows.length === 0 && !loading && !error ? (
        <Text style={styles.empty}>No players on the roster.</Text>
      ) : null}
      {roundId != null && listedRows.length > 0 ? (
        <Text style={styles.summary}>{owedSummary(listedRows)}</Text>
      ) : null}
      {listedRows.map((row) => {
        const busy = busyId === row.auth_id;
        return (
          <View key={row.auth_id} style={scoreListChrome.sectionCard}>
            <View style={styles.row}>
              <View style={styles.leading}>
                <Text style={styles.name} numberOfLines={2}>
                  {playerLabel(row)}
                </Text>
                <Text style={styles.meta}>{rowMeta(row)}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Mark ${playerLabel(row)} paid`}
                disabled={busyId != null || payingId != null}
                onPress={() => {
                  openPayment(row);
                }}
                style={({ pressed }) => [
                  styles.button,
                  (pressed || busy) && styles.pressed,
                  (busyId != null || payingId != null) && styles.buttonDisabled,
                ]}
              >
                {busy ? (
                  <ActivityIndicator color={colors.text} />
                ) : (
                  <Text style={styles.buttonText}>Mark paid</Text>
                )}
              </Pressable>
            </View>
          </View>
        );
      })}
      <Modal
        visible={payingRow != null}
        transparent
        animationType="fade"
        onRequestClose={cancelPayment}
      >
        {payingRow ? (
          <View style={styles.modalRoot} accessibilityViewIsModal>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss payment"
              disabled={busyId != null}
              onPress={cancelPayment}
              style={styles.backdrop}
            />
            <View style={styles.dialog}>
              <Text style={styles.dialogTitle} numberOfLines={2}>
                {playerLabel(payingRow)}
              </Text>
              <Text style={styles.dialogMeta}>{rowMeta(payingRow)}</Text>
              {error ? <Text style={styles.dialogError}>{error}</Text> : null}
              <Text style={styles.widgetLabel}>Amount (£)</Text>
              <View style={styles.amountRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Decrease payment amount for ${playerLabel(payingRow)}`}
                  disabled={busyId != null || parseAmountPounds(amountText) <= 0}
                  onPress={() => {
                    stepAmount(-AMOUNT_STEP_POUNDS);
                  }}
                  style={({ pressed }) => [
                    styles.stepButton,
                    pressed && styles.pressed,
                    (busyId != null || parseAmountPounds(amountText) <= 0) &&
                      styles.buttonDisabled,
                  ]}
                >
                  <Text style={styles.stepButtonText}>−</Text>
                </Pressable>
                <TextInput
                  style={styles.input}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoFocus
                  keyboardType="decimal-pad"
                  editable={busyId == null}
                  value={amountText}
                  onChangeText={setAmountText}
                  placeholder={defaultAmountPounds(payingRow.owed_pence)}
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel={`Payment amount for ${playerLabel(payingRow)}`}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Increase payment amount for ${playerLabel(payingRow)}`}
                  disabled={busyId != null}
                  onPress={() => {
                    stepAmount(AMOUNT_STEP_POUNDS);
                  }}
                  style={({ pressed }) => [
                    styles.stepButton,
                    pressed && styles.pressed,
                    busyId != null && styles.buttonDisabled,
                  ]}
                >
                  <Text style={styles.stepButtonText}>+</Text>
                </Pressable>
              </View>
              <View style={styles.widgetActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Cancel payment for ${playerLabel(payingRow)}`}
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
                  accessibilityLabel={`Save payment for ${playerLabel(payingRow)}`}
                  disabled={busyId != null}
                  onPress={() => {
                    void savePayment(payingRow);
                  }}
                  style={({ pressed }) => [
                    styles.button,
                    (pressed || payingBusy) && styles.pressed,
                    busyId != null && styles.buttonDisabled,
                  ]}
                >
                  {payingBusy ? (
                    <ActivityIndicator color={colors.text} />
                  ) : (
                    <Text style={styles.buttonText}>Save</Text>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        ) : null}
      </Modal>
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
  summary: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginBottom: 12,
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
  modalRoot: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(7, 21, 37, 0.72)',
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 8,
    zIndex: 1,
  },
  dialogTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  dialogMeta: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 4,
  },
  dialogError: {
    color: colors.amber,
    fontSize: 13,
    lineHeight: 18,
  },
  widgetLabel: {
    color: colors.textMuted,
    fontSize: 12,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepButton: {
    backgroundColor: colors.fab,
    borderRadius: 10,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonText: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 22,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: colors.text,
    fontSize: 14,
    width: 88,
    textAlign: 'center',
  },
  widgetActions: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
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
