import { SvgXml } from 'react-native-svg';

type Props = {
  /** Visual width; height scales with the hat silhouette. */
  width?: number;
};

/**
 * Floppy Santa hat — brim centred for circumference seating; crown rises
 * then drapes hard down-left so the tip/pompom hang under gravity (local
 * down-left → screen-down after the 320° seat rotate).
 *
 * viewBox brim centre ≈ (38, 52) in 76×68.
 */
const HAT_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 68">
  <ellipse cx="38" cy="60" rx="28" ry="5" fill="rgba(0,0,0,0.22)"/>
  <!-- Tall rise, then a clear overhang so the tip falls with gravity. -->
  <path d="M 58 50
    C 54 28 46 8 32 4
    C 22 2 12 8 10 20
    C 8 32 14 44 24 50
    C 32 54 46 54 58 50 Z" fill="#C62828"/>
  <path d="M 50 48
    C 46 30 38 14 28 10
    C 22 8 16 14 16 22
    C 16 30 22 40 32 46
    C 38 48 46 49 50 48 Z" fill="#E53935" opacity="0.45"/>
  <!-- Brim (seating pivot) -->
  <ellipse cx="38" cy="52" rx="28" ry="9.5" fill="#F2F0E8"/>
  <ellipse cx="38" cy="50.5" rx="23" ry="5.5" fill="#FFFFFF" opacity="0.35"/>
  <!-- Pompom on the hanging tip — low, left of the fold -->
  <circle cx="12" cy="22" r="8.5" fill="#F2F0E8"/>
  <circle cx="10.5" cy="20.5" r="2.8" fill="#FFFFFF" opacity="0.55"/>
</svg>`;

/** Matches the SVG viewBox used for brim → logo seating math. */
export const SANTA_HAT_VIEWBOX = { w: 76, h: 68, brimX: 38, brimY: 52 } as const;

export const SANTA_HAT_ASPECT = SANTA_HAT_VIEWBOX.h / SANTA_HAT_VIEWBOX.w;

/**
 * Santa hat for the header logo — red cone, cream brim + pompom
 * tuned to the Superior Six navy/cream palette.
 */
export function SantaHat({ width = 54 }: Props) {
  const height = width * SANTA_HAT_ASPECT;
  return <SvgXml xml={HAT_XML} width={width} height={height} />;
}
