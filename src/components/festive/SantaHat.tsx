import { SvgXml } from 'react-native-svg';

type Props = {
  /** Visual width; height scales with the hat silhouette. */
  width?: number;
};

/**
 * Gravity-hung Santa hat.
 *
 * Brim midpoint stays at (40, 48) for the ~325° circumference seat. The brim
 * is longer toward local +X (toward 360°). Red cone base overshoots deep under
 * the cream cuff (plus an underlap strip) so no blue gap shows at the join;
 * crown/tip width unchanged.
 *
 * viewBox brim centre ≈ (40, 48) in 92×72.
 */
const HAT_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 92 72">
  <ellipse cx="46" cy="56" rx="36" ry="5" fill="rgba(0,0,0,0.22)"/>
  <!--
    Cone: drop into the brim early, then flat underlap at y=50.
    Crown/tip width kept the same — only the seat edge is pushed deeper.
  -->
  <path d="M 76 50
    L 28 50
    C 20 48 12 50 10 56
    C 6 48 4 34 6 22
    C 8 8 20 0 32 2
    C 46 4 58 16 66 28
    C 70 34 72 42 74 50
    L 76 50 Z" fill="#C62828"/>
  <path d="M 66 50
    L 32 50
    C 26 48 18 48 16 52
    C 14 42 12 32 12 24
    C 12 14 20 6 28 8
    C 40 10 50 20 56 30
    C 60 36 62 44 64 50
    L 66 50 Z" fill="#E53935" opacity="0.42"/>
  <!-- Underlap clipped inside the brim (x≤76, y≥39) — no red past the cuff. -->
  <path d="M 28 39 L 76 39 L 76 54 L 28 54 Z" fill="#C62828"/>
  <!-- Brim on top of all red underlap. -->
  <path d="M 18 48
    C 18 40 26 39 40 39
    L 78 39
    L 78 48
    C 78 56 58 57 40 57
    C 26 57 18 56 18 48 Z" fill="#F2F0E8"/>
  <path d="M 22 47
    C 22 42 28 41 40 41
    L 72 41
    L 72 47
    C 72 51 56 52 40 52
    C 28 52 22 51 22 47 Z" fill="#FFFFFF" opacity="0.35"/>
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
