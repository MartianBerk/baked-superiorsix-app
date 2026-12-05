import { SvgXml } from 'react-native-svg';

type Props = {
  /** Visual width; height scales with the hat silhouette. */
  width?: number;
};

const HAT_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 52">
  <ellipse cx="32" cy="44" rx="26" ry="5" fill="rgba(0,0,0,0.22)"/>
  <path d="M14 38 C18 22 28 6 46 4 C40 18 42 30 50 38 Z" fill="#C62828"/>
  <path d="M22 36 C26 24 32 12 42 8 C38 18 38 28 44 36 Z" fill="#E53935" opacity="0.55"/>
  <ellipse cx="32" cy="40" rx="26" ry="9" fill="#F2F0E8"/>
  <ellipse cx="32" cy="38.5" rx="22" ry="5.5" fill="#FFFFFF" opacity="0.35"/>
  <circle cx="46" cy="6" r="7" fill="#F2F0E8"/>
  <circle cx="44.5" cy="4.5" r="2.4" fill="#FFFFFF" opacity="0.55"/>
</svg>`;

/**
 * Small Santa hat for the header logo — red cone, cream brim + pompom
 * tuned to the Superior Six navy/cream palette.
 */
export function SantaHat({ width = 42 }: Props) {
  const height = width * 0.82;
  return <SvgXml xml={HAT_XML} width={width} height={height} />;
}
