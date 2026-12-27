import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  addAdminPrediction,
  isNoRoundInProgressError,
  listAdminPredictions,
  listGameSubrounds,
  listLiveMatches,
  listPlayers,
  type LiveMatch,
  type PlayerProfile,
  type PredictionChoice,
  type Subround,
} from '@/api/superiorsix';
import { ApiError } from '@/api/errors';
import { useAuth } from '@/auth';
import { useRoundStatus } from '@/components/shell/RoundStatusContext';
import { LoginForm } from '@/features/auth/LoginForm';
import {
  toLegacyDateParam,
  utcDayKey,
} from '@/features/matches/formatMatchDate';
import { SCRUBBER_ROW_TAIL_GAP } from '@/features/matches/scrubberChrome';
import { SubroundScrubber } from '@/features/matches/SubroundScrubber';
import { colors } from '@/theme';

import { AdminPlayerPredictionSection } from './AdminPlayerPredictionSection';
import { KickoffDateDisplay } from './KickoffDateDisplay';
import { isCancelledStatus, isPostponedStatus } from './liveScoreDisplay';
import { playerLabel } from './playerLabel';
import { useScoresTabMode } from './ScoresTabModeContext';

const ADMIN_ROLE = 'admin';

type SlateMatch = LiveMatch;

function sortMatches(matches: SlateMatch[]): SlateMatch[] {
  return [...matches].sort((a, b) => {
    const aNum = a.game_number ?? 99;
    const bNum = b.game_number ?? 99;
    if (aNum !== bNum) {
      return aNum - bNum;
    }
    return a.match_date.localeCompare(b.match_date) || a.id - b.id;
  });
}

/** Prefer open-for-editing with matches; else latest active; else latest. */
function pickAdminSubround(
  list: Subround[],
  preferredId: number | null,
): Subround | null {
  const withMatches = list.filter((row) => row.match_count > 0);
  if (withMatches.length === 0) {
    return null;
  }
  if (preferredId != null) {
    const preferred = withMatches.find((row) => row.id === preferredId);
    if (preferred) {
      return preferred;
    }
  }
  const open = withMatches.find(
    (row) => row.is_open_for_editing && !row.is_over,
  );
  if (open) {
    return open;
  }
  const active = withMatches.filter((row) => !row.is_over);
  if (active.length > 0) {
    return active[active.length - 1];
  }
  return withMatches[withMatches.length - 1];
}

function uniqueMatchDates(matches: LiveMatch[]): string[] {
  const keys = new Set<string>();
  for (const match of matches) {
    keys.add(toLegacyDateParam(utcDayKey(match.match_date)));
  }
  return [...keys];
}

/**
 * Admin Scores mode: expandable per-player prediction editor for the current
 * Super Six slate. Tapping HOME/DRAW/AWAY submits via `/admin/addprediction` (SS-17).
 */
export function AdminPredictionsWidget() {
  const { status, isAuthenticated, token, hasRole } = useAuth();
  const { refreshGameMeta } = useRoundStatus();
  const { setMode } = useScoresTabMode();

  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [subrounds, setSubrounds] = useState<Subround[]>([]);
  const [matchesBySubround, setMatchesBySubround] = useState<
    Record<number, SlateMatch[]>
  >({});
  const [selectedSubroundId, setSelectedSubroundId] = useState<number | null>(
    null,
  );
  const selectedSubroundIdRef = useRef<number | null>(null);
  const matchesBySubroundRef = useRef<Record<number, SlateMatch[]>>({});

  /** authId → matchId → prediction */
  const [draft, setDraft] = useState<
    Record<string, Record<number, PredictionChoice | null>>
  >({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  /** `${authId}:${matchId}` while a save is in flight. */
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [predictionsLoading, setPredictionsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);

  const canManage = isAuthenticated && hasRole(ADMIN_ROLE);

  useEffect(() => {
    selectedSubroundIdRef.current = selectedSubroundId;
  }, [selectedSubroundId]);

  useEffect(() => {
    matchesBySubroundRef.current = matchesBySubround;
  }, [matchesBySubround]);

  const selectedSubround = useMemo(
    () => subrounds.find((row) => row.id === selectedSubroundId) ?? null,
    [subrounds, selectedSubroundId],
  );

  const matches = useMemo(
    () =>
      selectedSubroundId != null
        ? (matchesBySubround[selectedSubroundId] ?? [])
        : [],
    [selectedSubroundId, matchesBySubround],
  );

  const sortedPlayers = useMemo(() => {
    return [...players].sort((a, b) =>
      playerLabel(a).localeCompare(playerLabel(b), undefined, {
        sensitivity: 'base',
      }),
    );
  }, [players]);

  const loadPredictions = useCallback(
    async (slateMatches: LiveMatch[]) => {
      if (!token || !canManage || slateMatches.length === 0) {
        setDraft({});
        return;
      }
      setPredictionsLoading(true);
      try {
        const dates = uniqueMatchDates(slateMatches);
        const batches = await Promise.all(
          dates.map(async (matchDate) => {
            try {
              return await listAdminPredictions(token, { matchDate });
            } catch (err) {
              if (err instanceof ApiError && err.status === 501) {
                return [];
              }
              throw err;
            }
          }),
        );
        const matchIds = new Set(slateMatches.map((m) => m.id));
        const next: Record<string, Record<number, PredictionChoice | null>> =
          {};
        for (const batch of batches) {
          for (const row of batch) {
            if (!matchIds.has(row.match_id)) {
              continue;
            }
            const byMatch = next[row.auth_id] ?? {};
            byMatch[row.match_id] = row.prediction;
            next[row.auth_id] = byMatch;
          }
        }
        setDraft(next);
      } catch (err) {
        setDraft({});
        setRowError(
          err instanceof ApiError
            ? err.message
            : 'Could not load admin predictions.',
        );
      } finally {
        setPredictionsLoading(false);
      }
    },
    [token, canManage],
  );

  /**
   * Fetch slate fixtures for one subround only (lazy). Caches in
   * `matchesBySubround`; predictions load after the slate resolves.
   */
  const loadSubroundSlate = useCallback(
    async (
      subroundId: number | null,
      opts?: { force?: boolean; quiet?: boolean },
    ) => {
      if (subroundId == null) {
        setDraft({});
        return;
      }
      if (!opts?.force) {
        const cached = matchesBySubroundRef.current[subroundId];
        if (cached) {
          await loadPredictions(cached);
          return;
        }
      }
      if (!opts?.quiet) {
        setPredictionsLoading(true);
      }
      try {
        const slate = sortMatches(
          await listLiveMatches({ subroundId }),
        );
        setMatchesBySubround((prev) => {
          const next = { ...prev, [subroundId]: slate };
          matchesBySubroundRef.current = next;
          return next;
        });
        if (slate.length === 0) {
          setDraft({});
          if (!opts?.quiet) {
            setPredictionsLoading(false);
          }
          return;
        }
        await loadPredictions(slate);
      } catch (err) {
        setMatchesBySubround((prev) => {
          const next = { ...prev };
          delete next[subroundId];
          matchesBySubroundRef.current = next;
          return next;
        });
        setDraft({});
        setError(
          err instanceof ApiError
            ? err.message
            : 'Could not load admin predictions.',
        );
        if (!opts?.quiet) {
          setPredictionsLoading(false);
        }
      }
    },
    [loadPredictions],
  );

  const loadCatalog = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (mode === 'initial') {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);
      setRowError(null);
      try {
        if (mode === 'refresh') {
          await refreshGameMeta({ preserveChrome: true });
        }
        if (!token || !canManage) {
          setPlayers([]);
          setSubrounds([]);
          setMatchesBySubround({});
          setSelectedSubroundId(null);
          setDraft({});
          return;
        }

        let listed: Subround[] = [];
        let noRound = false;
        try {
          listed = await listGameSubrounds();
        } catch (err) {
          if (isNoRoundInProgressError(err)) {
            noRound = true;
          } else {
            throw err;
          }
        }

        const roster = await listPlayers(token, true);
        const navigable = listed
          .filter((row) => row.match_count > 0)
          .sort((a, b) => a.sequence - b.sequence);

        setPlayers(roster.filter((p) => p.active && !p.retired));
        setSubrounds(navigable);
        // Drop cached slates so refresh re-fetches the visible subround only.
        matchesBySubroundRef.current = {};
        setMatchesBySubround({});

        if (noRound) {
          setSelectedSubroundId(null);
          setDraft({});
          return;
        }

        const next = pickAdminSubround(navigable, selectedSubroundIdRef.current);
        setSelectedSubroundId(next?.id ?? null);
        await loadSubroundSlate(next?.id ?? null, { force: true });
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Could not load admin predictions.',
        );
        setPlayers([]);
        setSubrounds([]);
        setMatchesBySubround({});
        setSelectedSubroundId(null);
        setDraft({});
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, canManage, loadSubroundSlate, refreshGameMeta],
  );

  useEffect(() => {
    if (status === 'loading') {
      return;
    }
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        void loadCatalog('initial');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [status, loadCatalog]);

  const onSelectSubround = useCallback(
    (next: Subround) => {
      setSelectedSubroundId(next.id);
      setError(null);
      setRowError(null);
      void loadSubroundSlate(next.id);
    },
    [loadSubroundSlate],
  );

  const onPredict = useCallback(
    async (
      player: PlayerProfile,
      match: LiveMatch,
      choice: PredictionChoice,
    ) => {
      if (!token || !canManage) {
        return;
      }
      const previous = draft[player.auth_id]?.[match.id] ?? null;
      if (previous === choice) {
        return;
      }
      if (isPostponedStatus(match.status) || isCancelledStatus(match.status)) {
        setRowError(
          isCancelledStatus(match.status)
            ? 'This match is cancelled.'
            : 'This match is postponed.',
        );
        return;
      }
      const key = `${player.auth_id}:${match.id}`;
      setBusyKey(key);
      setRowError(null);
      setDraft((prev) => ({
        ...prev,
        [player.auth_id]: {
          ...(prev[player.auth_id] ?? {}),
          [match.id]: choice,
        },
      }));
      try {
        const saved = await addAdminPrediction(token, {
          authId: player.auth_id,
          matchId: match.id,
          prediction: choice,
        });
        setDraft((prev) => ({
          ...prev,
          [saved.authId]: {
            ...(prev[saved.authId] ?? {}),
            [saved.matchId]: saved.prediction,
          },
        }));
      } catch (err) {
        setDraft((prev) => ({
          ...prev,
          [player.auth_id]: {
            ...(prev[player.auth_id] ?? {}),
            [match.id]: previous,
          },
        }));
        setRowError(
          err instanceof ApiError
            ? err.message
            : 'Could not save admin prediction.',
        );
      } finally {
        setBusyKey(null);
      }
    },
    [token, canManage, draft],
  );

  if (status === 'loading' || loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.textMuted} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.wrap}>
          <Text style={styles.lede}>
            Sign in with a superiorsix admin account to enter predictions on
            behalf of players.
          </Text>
          <LoginForm />
          <Text
            style={styles.backLink}
            onPress={() => setMode('normal')}
            accessibilityRole="link"
          >
            Back to Scores
          </Text>
        </View>
      </ScrollView>
    );
  }

  if (!canManage) {
    return (
      <View style={styles.center}>
        <Text style={styles.lede}>
          Entering player predictions needs the superiorsix admin role.
        </Text>
        <Text
          style={styles.backLink}
          onPress={() => setMode('normal')}
          accessibilityRole="link"
        >
          Back to Scores
        </Text>
      </View>
    );
  }

  const showSubroundScrubber =
    subrounds.length > 0 && selectedSubroundId != null;

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            void loadCatalog('refresh');
          }}
          tintColor={colors.textMuted}
        />
      }
    >
      <View style={styles.wrap}>
        <View style={styles.scrubberRow}>
          {showSubroundScrubber ? (
            <View style={styles.subroundCol}>
              <SubroundScrubber
                subrounds={subrounds}
                selectedId={selectedSubroundId}
                onChange={onSelectSubround}
                labelMode="sequence"
                style={styles.scrubberFlush}
              />
            </View>
          ) : null}
          <View
            style={showSubroundScrubber ? styles.dateCol : styles.dateColFull}
          >
            <KickoffDateDisplay
              kickoffIso={selectedSubround?.min_kickoff}
              style={styles.scrubberFlush}
            />
          </View>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {rowError ? <Text style={styles.error}>{rowError}</Text> : null}

        {predictionsLoading && matches.length > 0 ? (
          <View style={styles.listLoading}>
            <ActivityIndicator color={colors.textMuted} />
          </View>
        ) : null}

        {matches.length === 0 ? (
          <Text style={styles.lede}>
            No Super Six selections for this slate yet. Pick matches on
            Fixtures (admin).
          </Text>
        ) : sortedPlayers.length === 0 ? (
          <Text style={styles.lede}>No active rostered players.</Text>
        ) : (
          sortedPlayers.map((player) => (
            <AdminPlayerPredictionSection
              key={player.auth_id}
              playerName={playerLabel(player)}
              matches={matches}
              predictions={draft[player.auth_id] ?? {}}
              expanded={!!expanded[player.auth_id]}
              onToggleExpand={() =>
                setExpanded((prev) => ({
                  ...prev,
                  [player.auth_id]: !prev[player.auth_id],
                }))
              }
              busyMatchId={(() => {
                if (!busyKey?.startsWith(`${player.auth_id}:`)) {
                  return null;
                }
                const id = Number(busyKey.slice(player.auth_id.length + 1));
                return Number.isFinite(id) ? id : null;
              })()}
              disabled={!canManage}
              onSelect={(match, choice) => {
                void onPredict(player, match, choice);
              }}
            />
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flexGrow: 1,
    paddingBottom: 28,
  },
  wrap: {
    paddingHorizontal: '3%',
    paddingTop: 12,
  },
  scrubberRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: SCRUBBER_ROW_TAIL_GAP,
  },
  /** Left subround scrubber — 40% of scrubber row. */
  subroundCol: {
    flexGrow: 2,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  /** Right date chip — 60% of scrubber row. */
  dateCol: {
    flexGrow: 3,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  dateColFull: {
    flex: 1,
    minWidth: 0,
  },
  scrubberFlush: {
    marginBottom: 0,
  },
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 8,
  },
  lede: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    marginBottom: 12,
  },
  error: {
    color: colors.resultLose,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  listLoading: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  backLink: {
    marginTop: 16,
    color: colors.accentBright,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
