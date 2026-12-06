import { SvgXml } from 'react-native-svg';

type Props = {
  /** Visual width; height scales with the hat silhouette. */
  width?: number;
};

/**
 * Gravity-hung Santa hat.
 *
 * Brim midpoint stays at (40, 48) for the ~325° circumference seat. The brim
 * is longer toward local +X, which after the seat rotate covers more of the
 * logo’s upper arc toward 360° / 12 o’clock. Red cone base is a flat edge on
 * the brim top (y=39); crown/tip width unchanged.
 *
 * viewBox brim centre ≈ (40, 48) in 92×72.
 */
const HAT_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 92 72">
  <!-- Shadow under the widened brim (extra length toward +X / 360°). -->
  <ellipse cx="46" cy="56" rx="36" ry="5" fill="rgba(0,0,0,0.22)"/>
  <!--
    Flat base along brim top (y=39), then same crown width → hang tip.
    Tip/crown control points kept tight; only the seat edge is extended.
  -->
  <path d="M 78 39
    L 30 39
    C 22 42 12 48 10 56
    C 6 48 4 34 6 22
    C 8 8 20 0 32 2
    C 48 4 62 18 72 30
    C 76 34 78 37 78 39 Z" fill="#C62828"/>
  <path d="M 64 39
    L 34 39
    C 28 42 20 46 16 50
    C 14 42 12 32 12 24
    C 12 14 20 6 28 8
    C 40 10 52 22 60 32
    C 62 35 64 37 64 39 Z" fill="#E53935" opacity="0.42"/>
  <!--
    Brim: midpoint still (40, 48). Short toward −X (~9 o’clock), long toward
    +X (~360° / 12 o’clock on the logo rim after seat rotate).
  -->
  <path d="M 18 48
    C 18 40 26 39 40 39
    C 58 39 78 40 78 48
    C 78 56 58 57 40 57
    C 26 57 18 56 18 48 Z" fill="#F2F0E8"/>
  <path d="M 22 47
    C 22 42 28 41 40 41
    C 56 41 72 42 72 47
    C 72 51 56 52 40 52
    C 28 52 22 51 22 47 Z" fill="#FFFFFF" opacity="0.35"/>
  <!-- Pompom: left of + below brim → hangs down after seat rotate -->
  <circle cx="10" cy="58" r="9" fill="#F2F0E8"/>
  <circle cx="8.5" cy="56.5" r="3" fill="#FFFFFF" opacity="0.55"/>
</svg>`;

/** Matches the SVG viewBox used for brim → logo seating math. */
export const SANTA_HAT_VIEWBOX = { w: 92, h: 72, brimX: 40, brimY: 48 } as const;

export const SANTA_HAT_ASPECT = SANTA_HAT_VIEWBOX.h / SANTA_HAT_VIEWBOX.w;

/**
 * Santa hat for the header logo — red cone, cream brim + pompom
 * tuned to the Superior Six navy/cream palette.
 */
export function SantaHat({ width = 58 }: Props) {
  const height = width * SANTA_HAT_ASPECT;
  return <SvgXml xml={HAT_XML} width={width} height={height} />;
}
