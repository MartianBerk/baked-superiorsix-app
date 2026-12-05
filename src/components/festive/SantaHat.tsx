import { SvgXml } from 'react-native-svg';

type Props = {
  /** Visual width; height scales with the hat silhouette. */
  width?: number;
};

/**
 * Floppy Santa hat — brim centred for circumference seating; crown rises
 * then drapes down-left so the tip/pompom hang under gravity (local
 * down-left → screen-down after the 320° seat rotate).
 *
 * viewBox brim centre ≈ (36, 50) in 72×64.
 */
const HAT_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 64">
  <ellipse cx="36" cy="56" rx="28" ry="5" fill="rgba(0,0,0,0.22)"/>
  <!-- Rise from the brim, fold over, hang left so the tip falls with gravity. -->
  <path d="M 54 48
    C 50 26 42 6 28 6
    C 16 6 8 16 10 28
    C 12 38 22 44 34 48
    C 42 50 50 50 54 48 Z" fill="#C62828"/>
  <path d="M 48 46
    C 44 28 36 12 26 12
    C 18 12 14 20 16 28
    C 18 36 28 40 38 44
    C 42 45 46 46 48 46 Z" fill="#E53935" opacity="0.48"/>
  <!-- Brim (seating pivot) -->
  <ellipse cx="36" cy="50" rx="28" ry="9" fill="#F2F0E8"/>
  <ellipse cx="36" cy="48.5" rx="23" ry="5.5" fill="#FFFFFF" opacity="0.35"/>
  <!-- Pompom on the hanging tip -->
  <circle cx="12" cy="26" r="8" fill="#F2F0E8"/>
  <circle cx="10.5" cy="24.5" r="2.6" fill="#FFFFFF" opacity="0.55"/>
</svg>`;

/** Matches the SVG viewBox used for brim → logo seating math. */
export const SANTA_HAT_VIEWBOX = { w: 72, h: 64, brimX: 36, brimY: 50 } as const;

export const SANTA_HAT_ASPECT = SANTA_HAT_VIEWBOX.h / SANTA_HAT_VIEWBOX.w;

/**
 * Santa hat for the header logo — red cone, cream brim + pompom
 * tuned to the Superior Six navy/cream palette.
 */
export function SantaHat({ width = 52 }: Props) {
  const height = width * SANTA_HAT_ASPECT;
  return <SvgXml xml={HAT_XML} width={width} height={height} />;
}
