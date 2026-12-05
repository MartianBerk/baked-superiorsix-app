import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

type FlakeSpec = {
  id: number;
  leftPct: number;
  size: number;
  drift: number;
  durationMs: number;
  delayMs: number;
  opacity: number;
};

const FLAKE_COUNT = 22;

function buildFlakes(seed: number): FlakeSpec[] {
  // Deterministic layout so remounts don't reshuffle mid-session.
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
  return Array.from({ length: FLAKE_COUNT }, (_, id) => {
    const r = rand();
    return {
      id,
      leftPct: rand() * 100,
      size: 2 + rand() * 3.2,
      drift: (rand() - 0.5) * 28,
      durationMs: 9000 + rand() * 9000,
      delayMs: rand() * 6000,
      opacity: 0.28 + r * 0.42,
    };
  });
}

function Snowflake({ flake }: { flake: FlakeSpec }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withDelay(
      flake.delayMs,
      withRepeat(
        withTiming(1, {
          duration: flake.durationMs,
          easing: Easing.linear,
        }),
        -1,
        false,
      ),
    );
    return () => {
      cancelAnimation(progress);
    };
  }, [flake.delayMs, flake.durationMs, progress]);

  const style = useAnimatedStyle(() => {
    const t = progress.value;
    return {
      transform: [
        { translateY: t * 640 - 40 },
        { translateX: Math.sin(t * Math.PI * 2) * flake.drift },
      ],
      opacity: flake.opacity * (t < 0.08 ? t / 0.08 : t > 0.9 ? (1 - t) / 0.1 : 1),
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.flake,
        {
          left: `${flake.leftPct}%`,
          width: flake.size,
          height: flake.size,
          borderRadius: flake.size / 2,
        },
        style,
      ]}
    />
  );
}

/**
 * Light full-shell snowfall — sparse flakes, slow fall, non-interactive.
 */
export function Snowfall() {
  const flakes = useMemo(() => buildFlakes(202612), []);

  return (
    <View pointerEvents="none" style={styles.layer} aria-hidden>
      {flakes.map((flake) => (
        <Snowflake key={flake.id} flake={flake} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    zIndex: 40,
    overflow: 'hidden',
  },
  flake: {
    position: 'absolute',
    top: 0,
    backgroundColor: '#F2F0E8',
  },
});
