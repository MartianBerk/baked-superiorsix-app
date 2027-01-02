import { SvgXml } from 'react-native-svg';

import { colors } from '@/theme';

/** Lucide copy (ISC). */
const COPY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="CURRENT" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;

/** Lucide x (ISC). */
const CLOSE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="CURRENT" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;

const ICONS = {
  copy: COPY,
  close: CLOSE,
} as const;

type Props = {
  name: keyof typeof ICONS;
  size?: number;
  color?: string;
};

/** Compact overlay action icons (copy / close). */
export function OverlayActionIcon({
  name,
  size = 22,
  color = colors.text,
}: Props) {
  const xml = ICONS[name].replaceAll('CURRENT', color);
  return <SvgXml xml={xml} width={size} height={size} />;
}
