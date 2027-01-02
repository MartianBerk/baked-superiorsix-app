import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/theme';

type Props = {
  line: string;
  /** Live/finished perfect X/X uses amber; split-pot and owe stay white. */
  perfect?: boolean;
  style?: StyleProp<ViewStyle>;
};

const SLIDE_MS = 420;
const SLIDE_EASING = Easing.out(Easing.cubic);

/**
 * Header pot / owe line. When the copy changes, the incoming message slides
 * down over the outgoing one. A line that stays the same does not animate.
 */
export function PotBanner({ line, perfect = false, style }: Props) {
  const [displayed, setDisplayed] = useState(line);
  const [displayedPerfect, setDisplayedPerfect] = useState(perfect);
  const [outgoing, setOutgoing] = useState<string | null>(null);
  const [outgoingPerfect, setOutgoingPerfect] = useState(perfect);
  const displayedRef = useRef(line);
  const displayedPerfectRef = useRef(perfect);
  const progress = useSharedValue(1);
  const height = useSharedValue(0);

  useEffect(() => {
    if (line === displayedRef.current) {
      return;
    }

    const previous = displayedRef.current;
    const previousPerfect = displayedPerfectRef.current;
    displayedRef.current = line;
    displayedPerfectRef.current = perfect;
    setOutgoing(previous);
    setOutgoingPerfect(previousPerfect);
    setDisplayed(line);
    setDisplayedPerfect(perfect);

    cancelAnimation(progress);
    progress.value = 0;
    progress.value = withTiming(
      1,
      { duration: SLIDE_MS, easing: SLIDE_EASING },
      (finished) => {
        if (finished) {
          runOnJS(setOutgoing)(null);
        }
      },
    );
  }, [line, perfect, progress]);

  const incomingSlide = useAnimatedStyle(() => ({
    transform: [{ translateY: (progress.value - 1) * height.value }],
  }));

  return (
    <View
      style={[styles.banner, style]}
      accessibilityRole="summary"
      accessibilityLabel={displayed}
      onLayout={(event) => {
        height.value = event.nativeEvent.layout.height;
      }}
    >
      <Text
        style={[
          styles.text,
          displayedPerfect ? styles.perfect : styles.split,
          outgoing != null ? styles.sizerHidden : null,
        ]}
      >
        {displayed}
      </Text>
      {outgoing != null ? (
        <>
          <View style={styles.layer} pointerEvents="none">
            <Text
              style={[
                styles.text,
                outgoingPerfect ? styles.perfect : styles.split,
              ]}
            >
              {outgoing}
            </Text>
          </View>
          <Animated.View
            style={[styles.layer, styles.incoming, incomingSlide]}
            pointerEvents="none"
          >
            <Text
              style={[
                styles.text,
                displayedPerfect ? styles.perfect : styles.split,
              ]}
            >
              {displayed}
            </Text>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    overflow: 'hidden',
  },
  text: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  perfect: {
    color: colors.amber,
  },
  split: {
    color: colors.text,
  },
  sizerHidden: {
    opacity: 0,
  },
  layer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  incoming: {
    backgroundColor: colors.surface,
  },
});
