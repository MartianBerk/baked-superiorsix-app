import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ScrubberSidePreview } from '@/features/matches/ScrubberSidePreview';
import { ScrubberSlidingText } from '@/features/matches/ScrubberSlidingText';
import { scrubberChrome } from '@/features/matches/scrubberChrome';
import type { ScrubDirection } from '@/features/matches/scrubberSlide';

export type AdminPerformanceView = 'round' | 'match-data' | 'side-games';

const VIEWS: AdminPerformanceView[] = ['round', 'match-data', 'side-games'];

type Props = {
  mode: AdminPerformanceView;
  onChange: (mode: AdminPerformanceView) => void;
};

function labelFor(mode: AdminPerformanceView): string {
  if (mode === 'round') {
    return 'Round';
  }
  if (mode === 'match-data') {
    return 'Match Data';
  }
  return 'Tournament';
}

function accessibilityFor(mode: AdminPerformanceView): string {
  if (mode === 'round') {
    return 'Show Round admin';
  }
  if (mode === 'match-data') {
    return 'Show Match Data admin';
  }
  return 'Show Tournament admin';
}

/**
 * Admin Performance scrubber: Round ↔ Match Data ↔ Tournament.
 * Same slide/shoot chrome as Super Six / Euros Matches↔Table scrubbers.
 */
export function AdminPerformanceScrubber({ mode, onChange }: Props) {
  const [direction, setDirection] = useState<ScrubDirection | null>(null);
  const index = VIEWS.indexOf(mode);
  const canLeft = index > 0;
  const canRight = index >= 0 && index < VIEWS.length - 1;
  const label = labelFor(mode);
  const leftMode = canLeft ? VIEWS[index - 1] : null;
  const rightMode = canRight ? VIEWS[index + 1] : null;
  const leftLabel = leftMode ? labelFor(leftMode) : null;
  const rightLabel = rightMode ? labelFor(rightMode) : null;

  return (
    <View
      style={[scrubberChrome.row, styles.row]}
      accessibilityRole="adjustable"
      accessibilityLabel={`${label} admin`}
    >
      <ScrubberSidePreview
        label={leftLabel}
        accessibilityLabel={
          leftMode ? accessibilityFor(leftMode) : 'Show Round admin'
        }
        disabled={!canLeft}
        direction={direction}
        density="wide"
        onPress={() => {
          if (!canLeft || leftMode == null) {
            return;
          }
          setDirection('left');
          onChange(leftMode);
        }}
      />

      <View style={scrubberChrome.centerSlot}>
        <ScrubberSlidingText label={label} direction={direction} />
      </View>

      <ScrubberSidePreview
        label={rightLabel}
        accessibilityLabel={
          rightMode ? accessibilityFor(rightMode) : 'Show Tournament admin'
        }
        disabled={!canRight}
        direction={direction}
        density="wide"
        onPress={() => {
          if (!canRight || rightMode == null) {
            return;
          }
          setDirection('right');
          onChange(rightMode);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginBottom: 0,
  },
});
