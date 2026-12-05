import { SvgXml } from 'react-native-svg';

type Props = {
  /** Visual width; height scales with the hat silhouette. */
  width?: number;
};

/**
 * Classic flopped Santa hat — tip / pompom leans upper-left so it reads as
 * worn on the logo rather than a flat centered overlay.
 */
const HAT_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 54">
  <ellipse cx="34" cy="46" rx="26" ry="5" fill="rgba(0,0,0,0.22)"/>
  <path d="M12 40 C16 24 22 10 18 4 C28 8 40 22 56 40 Z" fill="#C62828"/>
  <path d="M20 38 C24 26 30 14 26 8 C32 12 40 24 48 38 Z" fill="#E53935" opacity="0.55"/>
  <ellipse cx="34" cy="42" rx="26" ry="9" fill="#F2F0E8"/>
  <ellipse cx="34" cy="40.5" rx="22" ry="5.5" fill="#FFFFFF" opacity="0.35"/>
  <circle cx="16" cy="6" r="7.5" fill="#F2F0E8"/>
  <circle cx="14.2" cy="4.2" r="2.5" fill="#FFFFFF" opacity="0.55"/>
</svg>`;

/**
 * Santa hat for the header logo — red cone, cream brim + pompom
 * tuned to the Superior Six navy/cream palette.
 */
export function SantaHat({ width = 52 }: Props) {
  const height = width * 0.84;
  return <SvgXml xml={HAT_XML} width={width} height={height} />;
}
