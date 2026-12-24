import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import {
  parsePrizeLabel,
  POT_ROLL_MS,
  prizeDigitPlaces,
} from './prizeRoll';

type Props = {
  label: string;
  play: boolean;
  textStyle: TextStyle;
};

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;
/** Fast through most of the count, then ease into the final pot. */
const ROLL_EASING = Easing.out(Easing.cubic);
const LINE_HEIGHT = 22;

function DigitReel({
  place,
  targetMinor,
  progress,
  textStyle,
}: {
  place: number;
  targetMinor: number;
  progress: SharedValue<number>;
  textStyle: TextStyle;
}) {
  const reelStyle = useAnimatedStyle(() => {
    const value = progress.value * targetMinor;
    const unit = value / place;
    const digit = Math.floor(unit) % 10;
    const lower = value % place;
    // Mechanical odometer: this wheel only rolls while the wheel below wraps.
    const wrap = place === 1 ? unit % 1 : lower > place - 1 ? lower - (place - 1) : 0;
    const offset = (digit + wrap) % 10;
    return {
      transform: [{ translateY: -offset * LINE_HEIGHT }],
    };
  });

  return (
    <View style={styles.reelWindow}>
      <Animated.View style={reelStyle}>
        {DIGITS.map((digit, index) => (
          <Text
            key={`${digit}-${index}`}
            style={[textStyle, styles.digit, { height: LINE_HEIGHT, lineHeight: LINE_HEIGHT }]}
          >
            {digit}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

/**
 * Header pot: optional upward odometer roll, then the same static `£…` text
 * as the rest of the chrome. Does not change the settled amount.
 */
export function PotRollAmount({ label, play, textStyle }: Props) {
  const parsed = useMemo(() => parsePrizeLabel(label), [label]);
  const places = useMemo(
    () => (parsed ? prizeDigitPlaces(parsed) : []),
    [parsed],
  );
  const canRoll = play && parsed != null && parsed.minor > 0;
  const [settled, setSettled] = useState(!canRoll);
  const progress = useSharedValue(canRoll ? 0 : 1);

  useEffect(() => {
    if (!canRoll) {
      progress.value = 1;
      return;
    }

    progress.value = 0;
    progress.value = withTiming(
      1,
      { duration: POT_ROLL_MS, easing: ROLL_EASING },
      (finished) => {
        if (finished) {
          runOnJS(setSettled)(true);
        }
      },
    );
  }, [canRoll, label, progress]);

  if (!canRoll || settled || parsed == null) {
    return <Text style={textStyle}>{label}</Text>;
  }

  const showDecimal = parsed.decimals === 2;
  const poundDigits = showDecimal
    ? String(Math.floor(parsed.minor / 100)).length
    : places.length;

  return (
    <View
      style={styles.row}
      accessibilityLabel={label}
      accessibilityRole="text"
    >
      <Text style={[textStyle, styles.tabular]}>£</Text>
      {places.map((place, index) => (
        <View key={`d-${place}`} style={styles.digitGroup}>
          {showDecimal && index === poundDigits ? (
            <Text style={[textStyle, styles.tabular]}>.</Text>
          ) : null}
          <DigitReel
            place={place}
            targetMinor={parsed.minor}
            progress={progress}
            textStyle={textStyle}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  digitGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reelWindow: {
    height: LINE_HEIGHT,
    overflow: 'hidden',
    width: 12,
  },
  digit: {
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    width: 12,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
});
