import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';

import {
  ApiError,
  listAdminPredictionBoard,
  listAdminSubrounds,
  listBalances,
} from '@/api';
import { useAuth } from '@/auth';
import { colors } from '@/theme';

import { buildChaseMessage } from './chaseMessage';

async function loadChaseSlate(token: string) {
  const open = await listAdminPredictionBoard(token);
  if (open.match_count > 0) {
    return open;
  }
  const subrounds = await listAdminSubrounds(token);
  const withMatches = subrounds.filter((row) => row.match_count > 0);
  const latest = withMatches[withMatches.length - 1];
  if (latest == null) {
    return open;
  }
  return listAdminPredictionBoard(token, { subroundId: latest.id });
}

/**
 * Admin users Chase: generate the weekly group SMS, copy it, and show it
 * in a temporary overlay.
 */
export function AdminChasePanel() {
  const { token } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const generate = async () => {
    if (!token || busy) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const [board, balances] = await Promise.all([
        loadChaseSlate(token),
        listBalances(token),
      ]);
      const text = buildChaseMessage({
        yetToPick: board.players,
        matchCount: board.match_count,
        balances: balances.balances,
        firstKickoff: board.min_kickoff,
      });
      await Clipboard.setStringAsync(text);
      setMessage(text);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not generate the chase message.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.lede}>
        Copy the weekly group SMS for players yet to pick and unpaid buy-ins.
      </Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Generate weekly group SMS"
        disabled={busy}
        onPress={() => {
          void generate();
        }}
        style={({ pressed }) => [
          styles.button,
          (pressed || busy) && styles.pressed,
          busy && styles.buttonDisabled,
        ]}
      >
        {busy ? (
          <ActivityIndicator color={colors.text} />
        ) : (
          <Text style={styles.buttonText}>Generate group SMS</Text>
        )}
      </Pressable>
      <Modal
        visible={message != null}
        transparent
        animationType="fade"
        onRequestClose={() => setMessage(null)}
      >
        {message != null ? (
          <View style={styles.modalRoot} accessibilityViewIsModal>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss chase message"
              onPress={() => setMessage(null)}
              style={styles.backdrop}
            />
            <View style={styles.dialog}>
              <Text style={styles.dialogTitle}>Copied to clipboard</Text>
              <Text style={styles.message} selectable>
                {message}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close chase message"
                onPress={() => setMessage(null)}
                style={({ pressed }) => [
                  styles.button,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.buttonText}>Close</Text>
              </Pressable>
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
  lede: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
    paddingHorizontal: 48,
  },
  error: {
    color: colors.amber,
    fontSize: 13,
    marginBottom: 10,
  },
  button: {
    backgroundColor: colors.fab,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    width: '100%',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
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
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
    zIndex: 1,
  },
  dialogTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  message: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
});
