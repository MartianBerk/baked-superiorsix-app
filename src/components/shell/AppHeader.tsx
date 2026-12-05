import { usePathname } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth';
import { isDecemberFestive, SantaHat } from '@/components/festive';
import { SuperiorSixLogo } from '@/components/icons/SuperiorSixLogo';
import { useUserTabMode } from '@/features/auth/UserTabModeContext';
import { useLeadersTabMode } from '@/features/leaders/LeadersTabModeContext';
import { useScoresTabMode } from '@/features/scores/ScoresTabModeContext';
import { colors } from '@/theme';

import {
  formatPotBannerLine,
  formatSplitPotBannerLine,
} from './potBanner';
import { useRoundStatus } from './RoundStatusContext';
import { RoundStatusStrip } from './RoundStatusStrip';
import {
  PLACEHOLDER_ROUND_STATUS,
  type RoundStatus,
} from './roundStatus';

type Props = {
  /** Placeholder until round API is wired */
  roundLabel?: string;
  /** Placeholder until prize pot API is wired */
  prizeLabel?: string;
  /**
   * Thin status strip under the logo row.
   * Omit to use live player picking / correct count on every player tab
   * (and fixtures admin selection count).
   * Hidden in scores / leaders / profile admin modes.
   */
  roundStatus?: RoundStatus;
};

function isScoresPath(pathname: string): boolean {
  return pathname.includes('/scores');
}

function isLeadersPath(pathname: string): boolean {
  return pathname.includes('/leaders');
}

function isProfilePath(pathname: string): boolean {
  return pathname.includes('/profile');
}

function isSideGamePath(pathname: string): boolean {
  return pathname.includes('/euros') || pathname.includes('/worldcup');
}

/**
 * Top shell: round value left (`# n`), logo center, pot value right (`£…`),
 * optional pot banner (perfect X/X live, else picking split-pot), plus thin
 * round-status strip. Player strip + pot banner on player tabs; fixtures
 * admin also shows the strip.
 */
export function AppHeader({
  roundLabel,
  prizeLabel,
  roundStatus,
}: Props) {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const { mode: scoresMode } = useScoresTabMode();
  const { mode: leadersMode } = useLeadersTabMode();
  const { mode: profileMode } = useUserTabMode();
  const {
    playerPickingStatus,
    sideGamePickingStatus,
    gamedayHeader,
  } = useRoundStatus();
  const chromeReady = gamedayHeader.metaLoaded;
  const resolvedRound = (
    roundLabel ?? (chromeReady ? gamedayHeader.roundLabel : '')
  ).trim();
  const resolvedPrize = (
    prizeLabel ?? (chromeReady ? gamedayHeader.prizeLabel : '')
  ).trim();
  const headerA11y = [
    resolvedRound ? `Round ${resolvedRound}` : null,
    resolvedPrize ? `prize pot ${resolvedPrize}` : null,
  ]
    .filter(Boolean)
    .join(', ');
  const onSideGame = isSideGamePath(pathname);
  // Hide when logged out or Scores / Leaders / Profile admin.
  // Euros / World Cup keep the strip (tournament n / total — dedicated channel).
  // Fixtures admin keeps the strip (selection count + slate difficulty pips).
  const hideStatusStrip =
    !isAuthenticated ||
    (scoresMode === 'admin' && isScoresPath(pathname)) ||
    (leadersMode === 'admin' && isLeadersPath(pathname)) ||
    (profileMode === 'admin' && isProfilePath(pathname));

  // Pot banner stays Super Six–only (not tournament perfect-slate).
  const hidePotBanner = hideStatusStrip || onSideGame;

  // Tournament tabs never read Super Six gameday banner counts.
  const status: RoundStatus | null =
    roundStatus ??
    (isAuthenticated && !hideStatusStrip
      ? onSideGame
        ? (sideGamePickingStatus ?? {
            phase: 'picking' as const,
            selectedCount: 0,
            slateSize: 0,
          })
        : (playerPickingStatus ?? PLACEHOLDER_ROUND_STATUS)
      : null);

  const slateSize = status?.slateSize ?? 6;
  const perfectHolders = status?.perfectSix ?? [];
  const perfectLine = formatPotBannerLine(perfectHolders, slateSize);
  // Perfect X/X wins; otherwise picking-stage split-pot (identical pick maps).
  const splitLeaders = perfectLine == null ? status?.splitPot : null;
  const splitLine = formatSplitPotBannerLine(splitLeaders);
  const potLine = perfectLine ?? splitLine;
  const showPotBanner =
    isAuthenticated && !hidePotBanner && potLine != null;
  // Perfect → amber; picking split → primary white. No accentBright fill.
  const potBannerTone =
    perfectLine != null ? styles.potBannerTextPerfect : styles.potBannerTextSplit;
  const festive = isDecemberFestive();

  return (
    <View
      style={[
        styles.outer,
        { paddingTop: Math.max(insets.top, 10) },
      ]}
      accessibilityLabel={headerA11y || 'Superior Six'}
    >
      <View style={[styles.card, festive && styles.cardFestive]}>
        <View style={[styles.bar, festive && styles.barFestive]}>
          <View style={styles.side}>
            {resolvedRound ? (
              <Text style={styles.value}>{resolvedRound}</Text>
            ) : null}
          </View>

          <View style={styles.logoWrap} pointerEvents="none">
            <View style={styles.logoMark}>
              <SuperiorSixLogo width={54} height={54} />
              {festive ? (
                <View style={styles.santaHat} accessibilityLabel="Santa hat">
                  <SantaHat width={40} />
                </View>
              ) : null}
            </View>
          </View>

          <View style={[styles.side, styles.sideRight]}>
            {resolvedPrize ? (
              <Text style={styles.value}>{resolvedPrize}</Text>
            ) : null}
          </View>
        </View>

        {showPotBanner && potLine ? (
          <View
            style={styles.potBanner}
            accessibilityRole="summary"
            accessibilityLabel={potLine}
          >
            <Text style={[styles.potBannerText, potBannerTone]}>
              {potLine}
            </Text>
          </View>
        ) : null}

        {hideStatusStrip || status == null ? null : (
          <RoundStatusStrip status={status} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: '3%',
    // Match wrap/scrubber vertical rhythm on Matches + Scores (12).
    paddingBottom: 12,
    backgroundColor: colors.background,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  /** Let the Santa hat peek above the logo without clipping the cone. */
  cardFestive: {
    overflow: 'visible',
  },
  bar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barFestive: {
    // Room for the hat tip above the 54px logo.
    paddingTop: 18,
    minHeight: 92,
  },
  potBanner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  potBannerText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  /** Live/finished perfect X/X — always amber. */
  potBannerTextPerfect: {
    color: colors.amber,
  },
  /** Picking split-pot — primary white (same as header values). */
  potBannerTextSplit: {
    color: colors.text,
  },
  side: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
    zIndex: 1,
  },
  sideRight: {
    alignItems: 'flex-end',
  },
  logoWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoMark: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  santaHat: {
    position: 'absolute',
    // Brim sits across the top of the circle (worn, not a tilted overlay).
    // Centered on the 54px logo (hat width 40 → left 7).
    top: -18,
    left: 7,
    // Tiny lean only — keep it nearly upright.
    transform: [{ rotate: '-4deg' }],
    zIndex: 2,
  },
  value: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
});
