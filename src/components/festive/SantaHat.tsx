import { SvgXml } from 'react-native-svg';

type Props = {
  /** Visual width; height scales with the hat silhouette. */
  width?: number;
};

/** Upright hat — cone tip nearly centred so it reads as sitting on the logo. */
const HAT_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 52">
  <ellipse cx="32" cy="44" rx="26" ry="5" fill="rgba(0,0,0,0.22)"/>
  <path d="M10 38 C16 20 24 6 32 2 C40 6 48 20 54 38 Z" fill="#C62828"/>
  <path d="M18 36 C24 22 28 10 32 6 C36 10 40 22 46 36 Z" fill="#E53935" opacity="0.55"/>
  <ellipse cx="32" cy="40" rx="26" ry="9" fill="#F2F0E8"/>
  <ellipse cx="32" cy="38.5" rx="22" ry="5.5" fill="#FFFFFF" opacity="0.35"/>
  <circle cx="32" cy="5" r="7" fill="#F2F0E8"/>
  <circle cx="30.5" cy="3.5" r="2.4" fill="#FFFFFF" opacity="0.55"/>
</svg>`;

/**
 * Small Santa hat for the header logo — red cone, cream brim + pompom
 * tuned to the Superior Six navy/cream palette.
 */
export function SantaHat({ width = 42 }: Props) {
  const height = width * 0.82;
  return <SvgXml xml={HAT_XML} width={width} height={height} />;
}
