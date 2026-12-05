import { SvgXml } from 'react-native-svg';

type Props = {
  /** Visual width; height scales with the hat silhouette. */
  width?: number;
};

/**
 * Floppy Santa hat — brim centred for circumference seating; crown drapes
 * down-left in local coords so after the 320° seat rotate it hangs with
 * gravity (tip falls downward on screen).
 *
 * viewBox brim centre ≈ (32, 44) in 64×56.
 */
const HAT_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 56">
  <ellipse cx="32" cy="50" rx="26" ry="5" fill="rgba(0,0,0,0.22)"/>
  <!-- Cone rises from the brim, then folds and hangs down-left (gravity). -->
  <path d="M12 42
    C 16 22 26 4 42 5
    C 52 6 54 16 48 24
    C 42 32 30 30 20 28
    C 14 27 9 30 10 36
    C 11 40 11 42 12 42 Z" fill="#C62828"/>
  <path d="M20 40
    C 26 24 34 10 42 10
    C 48 12 48 18 44 24
    C 38 30 28 30 22 34 Z" fill="#E53935" opacity="0.5"/>
  <ellipse cx="32" cy="44" rx="26" ry="9" fill="#F2F0E8"/>
  <ellipse cx="32" cy="42.5" rx="22" ry="5.5" fill="#FFFFFF" opacity="0.35"/>
  <!-- Pompom at the hanging tip -->
  <circle cx="12" cy="30" r="7.5" fill="#F2F0E8"/>
  <circle cx="10.5" cy="28.5" r="2.5" fill="#FFFFFF" opacity="0.55"/>
</svg>`;

/** Matches the SVG viewBox used for brim → logo seating math. */
export const SANTA_HAT_VIEWBOX = { w: 64, h: 56, brimX: 32, brimY: 44 } as const;

export const SANTA_HAT_ASPECT = SANTA_HAT_VIEWBOX.h / SANTA_HAT_VIEWBOX.w;

/**
 * Santa hat for the header logo — red cone, cream brim + pompom
 * tuned to the Superior Six navy/cream palette.
 */
export function SantaHat({ width = 52 }: Props) {
  const height = width * SANTA_HAT_ASPECT;
  return <SvgXml xml={HAT_XML} width={width} height={height} />;
}
