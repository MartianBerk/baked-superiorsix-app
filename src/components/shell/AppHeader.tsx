import { usePathname } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth';
import {
  isDecemberFestive,
  SANTA_HAT_ASPECT,
  SANTA_HAT_VIEWBOX,
  SantaHat,
} from '@/components/festive';
import { SuperiorSixLogo } from '@/components/icons/SuperiorSixLogo';

import { useUserTabMode } from '@/features/auth/UserTabModeContext';
import { useLeadersTabMode } from '@/features/leaders/LeadersTabModeContext';
import { useScoresTabMode } from '@/features/scores/ScoresTabModeContext';
import { colors } from '@/theme';

import { PotRollAmount } from './PotRollAmount';
import { WeekRollLabel } from './WeekRollLabel';
import {
  formatPotBannerLine,
  formatSplitPotBannerLine,
} from './potBanner';
import { useOweBanner } from './useOweBanner';
import { usePotShouldRoll } from './usePotShouldRoll';
import { parseRoundLabel } from './weekRoll';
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

/** Header logo mark size (matches `<SuperiorSixLogo width={54} />`). */
const LOGO_PX = 54;
/** Hat render width — a little larger than the logo. */
const HAT_W = 58;
const HAT_H = HAT_W * SANTA_HAT_ASPECT;
/** Brim centre in hat local px (maps SVG viewBox brim). */
const BRIM_X =
  (SANTA_HAT_VIEWBOX.brimX / SANTA_HAT_VIEWBOX.w) * HAT_W;
const BRIM_Y =
  (SANTA_HAT_VIEWBOX.brimY / SANTA_HAT_VIEWBOX.h) * HAT_H;
/**
 * Seat brim midpoint on the circular logo edge at ~325° clockwise from
 * 12 o’clock (upper-left arc, slightly toward 12 from ~320°). Slightly
 * inside the rim so the brim overlaps and reads as worn.
 */
const SEAT_DEG = 325;
const SEAT_R = (LOGO_PX / 2) * 0.92;
const SEAT_RAD = (SEAT_DEG * Math.PI) / 180;
const SEAT_X = LOGO_PX / 2 + SEAT_R * Math.sin(SEAT_RAD);
const SEAT_Y = LOGO_PX / 2 - SEAT_R * Math.cos(SEAT_RAD);
/** Tip points radially outward from the seat (320° → −40° from upright). */
const HAT_ROTATE_DEG = SEAT_DEG - 360;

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
  const potShouldRoll = usePotShouldRoll();
  const chromeReady = gamedayHeader.metaLoaded;
  const resolvedRound = (
    roundLabel ?? (chromeReady ? gamedayHeader.roundLabel : '')
  ).trim();
  const weekNumber = parseRoundLabel(resolvedRound);
  // Week 1 never rolls — paint `#1` as soon as meta is ready.
  // Later weeks wait on the same trigger as the pot so a returning
  // player who already predicted does not flash a roll.
  const weekReady =
    resolvedRound.length > 0 && (weekNumber === 1 || potShouldRoll != null);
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
  const oweBanner = useOweBanner(
    isAuthenticated && !hidePotBanner ? potLine : null,
  );
  const bannerLine =
    oweBanner.showOwe && oweBanner.line ? oweBanner.line : potLine;
  const showPotBanner =
    isAuthenticated && !hidePotBanner && bannerLine != null;
  // Perfect → amber; picking split / owe → primary white. No accentBright fill.
  const potBannerTone =
    !oweBanner.showOwe && perfectLine != null
      ? styles.potBannerTextPerfect
      : styles.potBannerTextSplit;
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
            {weekReady ? (
              <WeekRollLabel
                key={`${isAuthenticated ? 'in' : 'out'}:${resolvedRound}`}
                label={resolvedRound}
                play={potShouldRoll === true}
                textStyle={styles.value}
              />
            ) : null}
          </View>

          <View style={styles.logoWrap} pointerEvents="none">
            <View style={styles.logoMark}>
              <SuperiorSixLogo width={54} height={54} />
              {festive ? (
                // Nested pivot: seat View at the 320° circumference point, then
                // offset the hat so the brim centre is the rotate origin.
                <View
                  style={styles.santaSeat}
                  accessibilityLabel="Santa hat"
                  pointerEvents="none"
                >
                  <View
                    style={{
                      transform: [{ rotate: `${HAT_ROTATE_DEG}deg` }],
                    }}
                  >
                    <View style={styles.santaHatOffset}>
                      <SantaHat width={HAT_W} />
                    </View>
                  </View>
                </View>
              ) : null}
            </View>
          </View>

          <View style={[styles.side, styles.sideRight]}>
            {resolvedPrize && potShouldRoll != null ? (
              <PotRollAmount
                key={`${isAuthenticated ? 'in' : 'out'}:${resolvedPrize}`}
                label={resolvedPrize}
                play={potShouldRoll}
                textStyle={styles.value}
              />
            ) : null}
          </View>
        </View>

        {showPotBanner && bannerLine ? (
          <View
            style={styles.potBanner}
            accessibilityRole="summary"
            accessibilityLabel={bannerLine}
          >
            <Text style={[styles.potBannerText, potBannerTone]}>
              {bannerLine}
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
    // Room for the 320°-seated hat tip above the 54px logo.
    paddingTop: 28,
    minHeight: 104,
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
  /** 0×0 anchor on the logo circumference (~320° / 10:40). */
  santaSeat: {
    position: 'absolute',
    left: SEAT_X,
    top: SEAT_Y,
    width: 0,
    height: 0,
    zIndex: 2,
  },
  /** Pull brim centre onto the seat anchor before rotation. */
  santaHatOffset: {
    marginLeft: -BRIM_X,
    marginTop: -BRIM_Y,
    width: HAT_W,
    height: HAT_H,
  },
  value: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
});
