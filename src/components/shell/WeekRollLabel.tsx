import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  parseRoundLabel,
  previousRoundLabel,
  WEEK_ROLL_MS,
} from './weekRoll';

type Props = {
  label: string;
  play: boolean;
  textStyle: TextStyle;
};

/**
 * Ease in and out so the single n-1 → n step reads slower than the pot's
 * fast-start odometer, even though the whole roll is shorter.
 */
const ROLL_EASING = Easing.inOut(Easing.cubic);
const LINE_HEIGHT = 22;

/**
 * Header game week: `#` stays still while the number rolls up from n-1 to n,
 * then the same static `#n` text as the rest of the chrome. Week 1 stays static.
 * Does not change the settled week number.
 */
export function WeekRollLabel({ label, play, textStyle }: Props) {
  const week = useMemo(() => parseRoundLabel(label), [label]);
  const previous = week != null ? previousRoundLabel(week) : '';
  const canRoll = play && week != null && week > 1 && previous.length > 0;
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
      { duration: WEEK_ROLL_MS, easing: ROLL_EASING },
      (finished) => {
        if (finished) {
          runOnJS(setSettled)(true);
        }
      },
    );
  }, [canRoll, label, progress]);

  const reelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -progress.value * LINE_HEIGHT }],
  }));

  if (!canRoll || settled || week == null) {
    return <Text style={textStyle}>{label}</Text>;
  }

  const previousDigits = String(week - 1);
  const settledDigits = String(week);

  return (
    <View
      style={styles.row}
      accessibilityLabel={label}
      accessibilityRole="text"
    >
      <Text style={textStyle}>#</Text>
      <View style={styles.window}>
        {/* Invisible settled digits keep the number slot width stable. */}
        <Text
          style={[
            textStyle,
            styles.sizer,
            { height: LINE_HEIGHT, lineHeight: LINE_HEIGHT },
          ]}
        >
          {settledDigits}
        </Text>
        <Animated.View style={[styles.reel, reelStyle]}>
          <Text
            style={[
              textStyle,
              styles.line,
              { height: LINE_HEIGHT, lineHeight: LINE_HEIGHT },
            ]}
          >
            {previousDigits}
          </Text>
          <Text
            style={[
              textStyle,
              styles.line,
              { height: LINE_HEIGHT, lineHeight: LINE_HEIGHT },
            ]}
          >
            {settledDigits}
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  window: {
    height: LINE_HEIGHT,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  sizer: {
    opacity: 0,
  },
  reel: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  line: {
    textAlign: 'left',
  },
});
