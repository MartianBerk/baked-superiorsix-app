import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SvgXml } from 'react-native-svg';

import type {
  LiveMatch,
  MatchDifficulty,
  PredictionChoice,
} from '@/api/superiorsix';
import { PickOutcomeBadge } from '@/features/scores/PickOutcomeBadge';
import {
  formatAlignedScore,
  formatMatchMinute,
  fixtureStatusMark,
  isPostponedStatus,
} from '@/features/scores/liveScoreDisplay';
import {
  isPickCurrentlyCorrect,
  PICK_BADGE_LABEL,
} from '@/features/scores/pickOutcome';
import { pickBadgeChrome } from '@/features/scores/pickBadgeChrome';
import { scoreListChrome } from '@/features/scores/scoreListChrome';
import { colors } from '@/theme';

import { DifficultyPips } from './DifficultyPips';
import { MatchDetailPanel } from './MatchDetailPanel';
import { PredictionPicker } from './PredictionPicker';

const CHEVRON_DOWN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="CURRENT" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;
const CHEVRON_UP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="CURRENT" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>`;

/** Approx width for team column from longest label (fontSize 12 semibold). */
export function teamColumnWidthForMatches(matches: LiveMatch[]): number {
  let maxChars = 0;
  for (const match of matches) {
    const awayExtra =
      isPostponedStatus(match.status) || match.status === 'CANCELLED' ? 4 : 0;
    maxChars = Math.max(
      maxChars,
      match.home_team.length,
      match.away_team.length + awayExtra,
    );
  }
  // Clamp so short slates still leave room for pick badge / score / minute.
  return Math.min(160, Math.max(72, Math.ceil(maxChars * 7.2)));
}

export type PlayerMatch = LiveMatch & {
  difficulty?: MatchDifficulty | null;
};

type Props = {
  match: PlayerMatch;
  prediction: PredictionChoice | null;
  busy: boolean;
  locked: boolean;
  canPredict: boolean;
  onPredict: (choice: PredictionChoice) => void;
  /** Shared team-name column width (longest name across the slate). */
  teamColumnWidth: number;
  /** Wall clock for lock / score-line / badge timing (defaults to now). */
  now?: Date;
  /** First row in the slate card — omit top rule (Scores list chrome). */
  isFirst?: boolean;
};

/**
 * Player fixture row: #N leftmost, then league code above difficulty pips,
 * home/away stack; tap row to expand for detail / PredictionPicker (Scores-
 * style), except the collapsed pick badge (display-only). Trailing meta is
 * pick badge + score + minute + chevron when unlocked.
 */
export function MatchPredictRow({
  match,
  prediction,
  busy,
  locked,
  canPredict,
  onPredict,
  teamColumnWidth,
  now = new Date(),
  isFirst = false,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  /** Lock forces sections closed without a cascading setState effect. */
  const open = expanded && !locked;
  const postponed = isPostponedStatus(match.status);
  const statusMark = fixtureStatusMark(match.status);
  const leagueCode =
    typeof match.league_code === 'string' && match.league_code.trim()
      ? match.league_code.trim()
      : null;
  const chevron = (open ? CHEVRON_UP : CHEVRON_DOWN).replaceAll(
    'CURRENT',
    colors.textMuted,
  );
  // Show H/D/A whenever this player has a pick (incl. locked live slate).
  const showPick = prediction != null;
  const pickCorrect =
    showPick && isPickCurrentlyCorrect(prediction, match, now);
  const pickLabel =
    showPick && prediction != null ? PICK_BADGE_LABEL[prediction] : null;

  const scoreLine = locked
    ? formatAlignedScore(
        {
          matchDateIso: match.match_date,
          status: match.status,
          homeScore: match.home_score,
          awayScore: match.away_score,
        },
        now,
      )
    : null;

  const minuteLabel = formatMatchMinute(
    match.match_minute,
    match.match_date,
    match.status,
    now,
  );

  const toggleExpand = () => setExpanded((prev) => !prev);

  const expandA11yLabel = open
    ? `Collapse ${match.home_team} vs ${match.away_team}`
    : `Expand ${match.home_team} vs ${match.away_team}`;

  const rowBody = (
    <>
      <View style={styles.leading}>
        <View style={styles.gameAndPips}>
          {match.game_number != null ? (
            <Text style={styles.gameNumber}>#{match.game_number}</Text>
          ) : (
            <View style={styles.gameNumberSpacer} />
          )}
          <View style={styles.leagueAndPips}>
            {leagueCode ? (
              <Text style={styles.leagueCode} numberOfLines={1}>
                {leagueCode}
              </Text>
            ) : null}
            <DifficultyPips difficulty={match.difficulty} />
          </View>
        </View>
        <View style={[styles.teams, { maxWidth: teamColumnWidth }]}>
          <Text style={scoreListChrome.team} numberOfLines={1}>
            {match.home_team}
          </Text>
          <Text style={scoreListChrome.team} numberOfLines={1}>
            {match.away_team}
            {statusMark ? (
              <Text style={styles.postponedMark}>{statusMark}</Text>
            ) : null}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        {showPick && prediction != null ? (
          <Pressable
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            onPress={() => {
              /* Absorb taps — collapsed pick badge is display-only, not expand. */
            }}
            style={styles.pickBadgeHit}
          >
            {busy ? (
              <View style={styles.badgeBusy}>
                <ActivityIndicator
                  size="small"
                  color={pickCorrect ? colors.text : colors.textMuted}
                />
              </View>
            ) : (
              <PickOutcomeBadge
                prediction={prediction}
                correct={pickCorrect}
                accessibilityLabel={
                  pickCorrect
                    ? `Correct pick ${pickLabel} for ${match.home_team} vs ${match.away_team}`
                    : `Pick ${pickLabel} for ${match.home_team} vs ${match.away_team}`
                }
              />
            )}
          </Pressable>
        ) : null}
        {scoreLine ? (
          <Text
            style={styles.score}
            accessibilityLabel={`Score ${scoreLine}`}
          >
            {scoreLine}
          </Text>
        ) : null}
        {minuteLabel ? (
          <Text
            style={styles.minute}
            accessibilityLabel={
              minuteLabel === 'HT'
                ? 'Half-time'
                : minuteLabel === 'FT'
                  ? 'Full-time'
                  : `Minute ${minuteLabel}`
            }
          >
            {minuteLabel}
          </Text>
        ) : null}
        {!locked ? (
          <View style={styles.chevronSlot}>
            <SvgXml xml={chevron} width={18} height={18} />
          </View>
        ) : null}
      </View>
    </>
  );

  const rowChrome = [
    scoreListChrome.row,
    isFirst && scoreListChrome.rowFirst,
  ];

  return (
    <View>
      {locked ? (
        <View style={rowChrome}>{rowBody}</View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={expandA11yLabel}
          onPress={toggleExpand}
          style={({ pressed }) => [
            ...rowChrome,
            pressed && styles.rowPressed,
          ]}
        >
          {rowBody}
        </Pressable>
      )}

      {open ? (
        <MatchDetailPanel matchId={match.id}>
          {canPredict ? (
            <PredictionPicker
              selection={prediction}
              busy={busy}
              disabled={locked || postponed}
              onSelect={onPredict}
            />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              onPress={() => {
                router.push('/profile');
              }}
              style={({ pressed }) => [
                styles.signInButton,
                pressed && styles.signInButtonPressed,
              ]}
            >
              <Text style={styles.signInButtonLabel}>Sign in</Text>
            </Pressable>
          )}
        </MatchDetailPanel>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  leading: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    // Extra air only between pips and team names (#n↔pips stay tighter).
    gap: 16,
    minWidth: 0,
  },
  gameAndPips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 0,
  },
  gameNumber: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
    minWidth: 22,
    textAlign: 'left',
    flexShrink: 0,
  },
  gameNumberSpacer: {
    width: 22,
    flexShrink: 0,
  },
  leagueAndPips: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 2,
    flexShrink: 0,
    minWidth: 28,
  },
  leagueCode: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.3,
    lineHeight: 11,
  },
  teams: {
    flexShrink: 1,
    minWidth: 0,
    gap: 1,
    justifyContent: 'center',
  },
  badgeBusy: {
    ...pickBadgeChrome.badgeSelection,
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  actions: {
    // Keep pick badge + score + minute from being squeezed off by long names.
    flexGrow: 0,
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
  },
  minute: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
    minWidth: 28,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  score: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
    fontVariant: ['tabular-nums'],
    minWidth: 44,
    textAlign: 'center',
  },
  rowPressed: {
    backgroundColor: colors.menuActive,
  },
  pickBadgeHit: {
    flexShrink: 0,
  },
  chevronSlot: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  signInButton: {
    alignSelf: 'flex-end',
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.menuActive,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  signInButtonPressed: {
    opacity: 0.85,
  },
  signInButtonLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  postponedMark: {
    color: colors.resultLose,
    fontWeight: '800',
  },
});
