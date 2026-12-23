import { StyleSheet, type ViewStyle } from 'react-native';

/** Matches `AppHeader` card `borderRadius`. */
const CARD_RADIUS = 20;

/**
 * iOS clips a hairline rounded border when the same view also uses
 * `overflow: 'hidden'`. Keep the card border painted; clip the strip instead.
 * December festive already sets overflow visible so the Santa hat can peek.
 */
export const headerCardPlatformStyle: ViewStyle = {
  overflow: 'visible',
};

/**
 * The selections strip is a darker fill flush with the card bottom.
 * On iOS it otherwise paints square corners through the rounded border.
 */
export const statusStripPlatformStyle: ViewStyle = {
  borderBottomLeftRadius: CARD_RADIUS - StyleSheet.hairlineWidth,
  borderBottomRightRadius: CARD_RADIUS - StyleSheet.hairlineWidth,
  overflow: 'hidden',
};
