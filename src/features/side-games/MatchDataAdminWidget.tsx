import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SvgXml } from 'react-native-svg';

import {
  finishRoundMatchData,
  getLiveScores,
  listMatchData,
  syncMatchData,
  type AdminMatch,
  type MatchDataLeague,
} from '@/api/superiorsix';
import { ApiError } from '@/api/errors';
import { useAuth } from '@/auth';
import { LoginForm } from '@/features/auth/LoginForm';
import { useLeadersTabMode } from '@/features/leaders/LeadersTabModeContext';
import {
  formatKickoffDateLabels,
  utcDayKey,
} from '@/features/matches/formatMatchDate';
import { scoreListChrome } from '@/features/scores/scoreListChrome';
import { colors } from '@/theme';

const ADMIN_ROLE = 'admin';
const VISIBLE_UNFINISHED = 5;

const CHEVRON_DOWN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="CURRENT" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;
const CHEVRON_UP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="CURRENT" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>`;

function formatApiError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    if (err.status === 403) {
      return `${err.message} Match Data needs the superiorsix admin role.`;
    }
    return err.message;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return fallback;
}

function collapsedDate(league: MatchDataLeague): string {
  if (!league.min_match_date) {
    return '—';
  }
  return utcDayKey(league.min_match_date);
}

function matchName(match: AdminMatch): string {
  return `${match.home_team} v ${match.away_team}`;
}

function matchDate(match: AdminMatch): string {
  return formatKickoffDateLabels(match.match_date).full;
}

/**
 * Admin Match Data: per-league unfinished fixtures and CLI-equivalent sync.
 * Finish Round appears only while `/game/livescores` reports live mode.
 */
export function MatchDataAdminWidget() {
  const { status, isAuthenticated, token, hasRole } = useAuth();
  const { setMode } = useLeadersTabMode();

  const [leagues, setLeagues] = useState<MatchDataLeague[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [roundLive, setRoundLive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busyLeague, setBusyLeague] = useState<string | null>(null);
  const [finishBusy, setFinishBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const canManage = isAuthenticated && hasRole(ADMIN_ROLE);

  const load = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (!token) {
        return;
      }
      if (mode === 'initial') {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);
      try {
        const [rows, board] = await Promise.all([
          listMatchData(token),
          getLiveScores(),
        ]);
        setLeagues(rows);
        setRoundLive(board.live === true);
      } catch (err) {
        setError(formatApiError(err, 'Could not load match data.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token],
  );

  useEffect(() => {
    if (status === 'loading' || !canManage || !token) {
      return;
    }
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        void load('initial');
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot on auth; refresh via pull
  }, [status, canManage, token]);

  const onSync = async (league: MatchDataLeague) => {
    if (!token || !league.min_match_date || busyLeague || finishBusy) {
      return;
    }
    setBusyLeague(league.code);
    setError(null);
    setNote(null);
    try {
      const result = await syncMatchData(token, league.code);
      setNote(
        `${result.league} synced ${result.date_from} +${result.days_ahead}d (${result.count} fixtures).`,
      );
      await load('refresh');
    } catch (err) {
      setError(formatApiError(err, 'Could not sync match data.'));
    } finally {
      setBusyLeague(null);
    }
  };

  const onFinishRound = async () => {
    if (!token || !roundLive || finishBusy || busyLeague) {
      return;
    }
    setFinishBusy(true);
    setError(null);
    setNote(null);
    try {
      const result = await finishRoundMatchData(token);
      const summary = result.leagues
        .map(
          (row) =>
            `${row.league} ${row.date_from} +${row.days_ahead}d (${row.count})`,
        )
        .join('; ');
      setNote(summary ? `Finish Round: ${summary}.` : 'Finish Round ran.');
      await load('refresh');
    } catch (err) {
      setError(formatApiError(err, 'Could not finish round.'));
    } finally {
      setFinishBusy(false);
    }
  };

  if (status === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.textMuted} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.center}>
        <LoginForm />
      </View>
    );
  }

  if (!canManage) {
    return (
      <View style={styles.center}>
        <View style={styles.wrap}>
          <Text style={styles.heading}>Admin required</Text>
          <Text style={styles.lede}>
            Match Data needs the superiorsix admin role.
          </Text>
          <Text
            accessibilityRole="link"
            onPress={() => setMode('normal')}
            style={styles.link}
          >
            Back to leaders
          </Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.textMuted} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            void load('refresh');
          }}
          tintColor={colors.textMuted}
        />
      }
    >
      <View style={styles.wrap}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {note ? <Text style={styles.saved}>{note}</Text> : null}

        {leagues.map((league) => {
          const open = !!expanded[league.code];
          const shown = league.matches.slice(0, VISIBLE_UNFINISHED);
          const overflow = Math.max(
            0,
            league.unfinished_count - shown.length,
          );
          const syncDisabled =
            !league.min_match_date ||
            busyLeague != null ||
            finishBusy;
          const chevron = (open ? CHEVRON_UP : CHEVRON_DOWN).replaceAll(
            'CURRENT',
            colors.textMuted,
          );
          return (
            <View key={league.code} style={scoreListChrome.sectionCard}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                accessibilityLabel={`${league.code} ${collapsedDate(league)}`}
                onPress={() =>
                  setExpanded((prev) => ({
                    ...prev,
                    [league.code]: !prev[league.code],
                  }))
                }
                style={({ pressed }) => [
                  styles.header,
                  pressed && styles.headerPressed,
                ]}
              >
                <Text style={styles.leagueCode}>{league.code}</Text>
                <View style={styles.headerRight}>
                  <Text style={styles.minDate}>{collapsedDate(league)}</Text>
                  <View style={styles.chevronSlot}>
                    <SvgXml xml={chevron} width={18} height={18} />
                  </View>
                </View>
              </Pressable>
              {open ? (
                <View>
                  {shown.length === 0 ? (
                    <Text style={styles.emptyList}>No unfinished matches</Text>
                  ) : (
                    <View>
                      <View style={[styles.gridRow, styles.gridHeader]}>
                        <Text style={[styles.gridMatch, styles.gridHeaderText]}>
                          Match
                        </Text>
                        <Text style={[styles.gridDate, styles.gridHeaderText]}>
                          Date
                        </Text>
                        <Text style={[styles.gridStatus, styles.gridHeaderText]}>
                          Status
                        </Text>
                      </View>
                      {shown.map((match) => (
                        <View key={match.id} style={styles.gridRow}>
                          <Text style={styles.gridMatch} numberOfLines={2}>
                            {matchName(match)}
                          </Text>
                          <Text style={styles.gridDate}>{matchDate(match)}</Text>
                          <Text style={styles.gridStatus}>{match.status}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  {overflow > 0 ? (
                    <Text style={styles.overflow}>+{overflow}</Text>
                  ) : null}
                  <View style={styles.buttonRow}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Sync Match Data ${league.code}`}
                      disabled={syncDisabled}
                      onPress={() => {
                        void onSync(league);
                      }}
                      style={({ pressed }) => [
                        styles.button,
                        syncDisabled && styles.buttonDisabled,
                        pressed && !syncDisabled && styles.pressed,
                      ]}
                    >
                      {busyLeague === league.code ? (
                        <ActivityIndicator size="small" color={colors.text} />
                      ) : (
                        <Text style={styles.buttonText}>Sync Match Data</Text>
                      )}
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          );
        })}

        {roundLive ? (
          <View style={[styles.buttonRow, styles.finishRow]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Finish Round"
              disabled={finishBusy || busyLeague != null}
              onPress={() => {
                void onFinishRound();
              }}
              style={({ pressed }) => [
                styles.button,
                (finishBusy || busyLeague != null) && styles.buttonDisabled,
                pressed && !finishBusy && busyLeague == null && styles.pressed,
              ]}
            >
              {finishBusy ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                <Text style={styles.buttonText}>Finish Round</Text>
              )}
            </Pressable>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    paddingVertical: 24,
  },
  scrollView: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flexGrow: 1,
    paddingVertical: 12,
    backgroundColor: colors.background,
  },
  wrap: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    paddingHorizontal: 16,
  },
  heading: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 8,
  },
  lede: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  link: {
    color: colors.accentBright,
    fontSize: 15,
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: colors.menuBar,
  },
  headerPressed: {
    backgroundColor: colors.menuActive,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  leagueCode: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  minDate: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  chevronSlot: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  gridHeader: {
    paddingVertical: 4,
  },
  gridHeaderText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  gridMatch: {
    flex: 1,
    minWidth: 0,
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  gridDate: {
    width: 108,
    color: colors.text,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'right',
  },
  gridStatus: {
    width: 84,
    color: colors.text,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'right',
  },
  emptyList: {
    color: colors.textMuted,
    fontSize: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  overflow: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    paddingHorizontal: 12,
    paddingBottom: 4,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 12,
  },
  finishRow: {
    paddingHorizontal: 0,
    paddingBottom: 0,
  },
  button: {
    minWidth: 88,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
  error: {
    color: '#E8A0A0',
    fontSize: 13,
    marginBottom: 12,
  },
  saved: {
    color: colors.accentBright,
    fontSize: 13,
    marginBottom: 12,
  },
});
