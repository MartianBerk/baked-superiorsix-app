import { SvgXml } from 'react-native-svg';

type Props = {
  /** Visual width; height scales with the hat silhouette. */
  width?: number;
};

/**
 * Gravity-hung Santa hat.
 *
 * Local silhouette: brim at bottom-centre; crown rises, then drapes left and
 * **past** the brim so the pompom sits lower than the brim in local Y. After
 * the 320° seat rotate (−40°), that maps to screen-down (pompom below the
 * brim seat on the logo).
 *
 * viewBox brim centre ≈ (40, 48) in 80×72.
 */
const HAT_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 72">
  <ellipse cx="40" cy="56" rx="28" ry="5" fill="rgba(0,0,0,0.22)"/>
  <!--
    Rise from brim → fold at top → hang left and DOWN past the brim line.
    Tip/pompom ends below the brim (local +Y), so gravity reads on-screen.
  -->
  <path d="M 60 46
    C 56 24 48 4 32 2
    C 20 0 8 8 6 22
    C 4 34 8 48 16 56
    C 22 62 36 58 48 52
    C 54 50 58 48 60 46 Z" fill="#C62828"/>
  <path d="M 52 44
    C 48 26 40 10 28 8
    C 20 6 12 14 12 24
    C 12 34 16 46 24 52
    C 30 56 40 50 48 46
    C 50 45 52 44 52 44 Z" fill="#E53935" opacity="0.42"/>
  <!-- Brim (circumference seating pivot) -->
  <ellipse cx="40" cy="48" rx="28" ry="9.5" fill="#F2F0E8"/>
  <ellipse cx="40" cy="46.5" rx="23" ry="5.5" fill="#FFFFFF" opacity="0.35"/>
  <!-- Pompom: left of + below brim → hangs down after seat rotate -->
  <circle cx="10" cy="58" r="9" fill="#F2F0E8"/>
  <circle cx="8.5" cy="56.5" r="3" fill="#FFFFFF" opacity="0.55"/>
</svg>`;

/** Matches the SVG viewBox used for brim → logo seating math. */
export const SANTA_HAT_VIEWBOX = { w: 80, h: 72, brimX: 40, brimY: 48 } as const;

export const SANTA_HAT_ASPECT = SANTA_HAT_VIEWBOX.h / SANTA_HAT_VIEWBOX.w;

/**
 * Santa hat for the header logo — red cone, cream brim + pompom
 * tuned to the Superior Six navy/cream palette.
 */
export function SantaHat({ width = 56 }: Props) {
  const height = width * SANTA_HAT_ASPECT;
  return <SvgXml xml={HAT_XML} width={width} height={height} />;
}
