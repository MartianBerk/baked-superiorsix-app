import { SvgXml } from 'react-native-svg';

type Props = {
  /** Visual width; height scales with the hat silhouette. */
  width?: number;
};

/**
 * Upright hat asset — tip at 12 o’clock in local coords so AppHeader can
 * rotate around the brim and seat it on the logo circumference.
 *
 * viewBox brim centre ≈ (32, 42) in 64×54.
 */
const HAT_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 54">
  <ellipse cx="32" cy="46" rx="26" ry="5" fill="rgba(0,0,0,0.22)"/>
  <path d="M12 40 C18 22 26 6 32 2 C38 6 46 22 52 40 Z" fill="#C62828"/>
  <path d="M20 38 C26 24 30 12 32 6 C34 12 38 24 44 38 Z" fill="#E53935" opacity="0.55"/>
  <ellipse cx="32" cy="42" rx="26" ry="9" fill="#F2F0E8"/>
  <ellipse cx="32" cy="40.5" rx="22" ry="5.5" fill="#FFFFFF" opacity="0.35"/>
  <circle cx="32" cy="5" r="7.5" fill="#F2F0E8"/>
  <circle cx="30.5" cy="3.5" r="2.5" fill="#FFFFFF" opacity="0.55"/>
</svg>`;

/** Matches the SVG viewBox used for brim → logo seating math. */
export const SANTA_HAT_VIEWBOX = { w: 64, h: 54, brimX: 32, brimY: 42 } as const;

export const SANTA_HAT_ASPECT = SANTA_HAT_VIEWBOX.h / SANTA_HAT_VIEWBOX.w;

/**
 * Santa hat for the header logo — red cone, cream brim + pompom
 * tuned to the Superior Six navy/cream palette.
 */
export function SantaHat({ width = 52 }: Props) {
  const height = width * SANTA_HAT_ASPECT;
  return <SvgXml xml={HAT_XML} width={width} height={height} />;
}
