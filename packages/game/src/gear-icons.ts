/* A small line drawing of every piece of equipment. */
import type { ArmourId, ItemId, LaterGear, WeaponId } from '@kcb/rules';

/** Guns in profile, in a box of 48 by 24. Everything else has a box of 24 by 24. */
const GUNS: Record<WeaponId, string> = {
  smg: 'M3 7.5v7M3 9h8M11 7h17v5.5h-3l2.5 7.5h-4L21 12.5h-3l-1.5 6h-4l1-6H11zM28 8h7v3.5h-7M35 9.75h5M15 7V4.5h3V7',
  rifle:
    'M2 8.5h7l2.5 1H14V7.5h14v5h-4.5l1.5 7h-4l-1.5-7H17l-1.5 6H12l1-6h-2L2 15.5zM28 8h9v4h-9M37 10h9M42 10V7M17 7.5V4.5h7v3',
  shotgun: 'M2 11.5l9-4h11v5h-7l-3.5 1.5L2 18zM22 8h24M22 11.5h19M26 11.5h10V15H26zM16 12.5q.5 3.5 4 0',
  pistol: 'M11 6h25v4.5H11zM12.5 10.5L11 20.5h6.5l1.5-6h5q2.5 0 2.5-4M32 6V4.5M15 6v4.5',
  beanbag:
    'M2 11.5l7-4h9v5h-6L9 14l-7 4zM18 8h14M18 11.5h11M20.5 11.5h7V15h-7zM13 12.5q.5 3.5 4 0M38 6.5h6q2 3.25 0 6.5h-6q-2-3.25 0-6.5zM41 6.5V13',
};
const LATER_GUNS = {
  pepperball:
    'M2 9h9V7.5h15v5H18l-1.5 7h-4l1-7H11L2 14zM26 8.5h7v3h-7M17 7.5a4 4 0 1 1 6 0M38 6.5h.01M42 10h.01M38 13.5h.01',
  breachgun:
    'M8 7.5h12v5h-6L11.5 19h-4L10 12.5H8zM20 8h12M20 11.5h9M21.5 11.5h6V15h-6zM38 3v5M38 14v7M35.5 9.5l5 3M40.5 9.5l-5 3',
  quietsmg:
    'M3 7.5v7M3 9h8M11 7h15v5.5h-2l2 7.5h-4l-2-7.5h-2l-1.5 6h-4l1-6H11zM26 7.5h19v4.5H26zM31 7.5V12M36 7.5V12M41 7.5V12',
  launcher: 'M2 9h9v4l-9 2.5zM11 6h13v9H11zM15.3 6v9M19.7 6v9M24 7.5h17v5H24zM12 15l-1.5 5.5h4L16 15M29 12.5v5h4v-5',
};
const VESTS: Record<ArmourId, string> = {
  none: '',
  light: 'M8 3v3.5Q7.5 9 5 10.5V20h14v-9.5Q16.5 9 16 6.5V3M8 3h1.5q2.5 5 5 0H16M5 15h14',
  heavy: 'M8 3L3 5v6h2.5v7.5h13V11H21V5l-5-2M8 3q4 4.5 8 0M8.5 9.5h7V15h-7zM12 9.5V15M8.5 18.5V22h7v-3.5',
};
const ICONS: Record<ItemId, string> = {
  flash: 'M8.5 9h7v11h-7zM10 9V5.5h4V9M14 6l4 1.5v4M8.5 13h7M8.5 16.5h7',
  charge: 'M4 10h16v9H4zM4 14.5h16M12 10V6q0-3 4-3M9 10v9M15 10v9',
  wedge: 'M3 18h18V9zM14 12.5V18',
  camera: 'M2 12q10-12 20 0q-10 12-20 0M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6',
  ram: 'M2 10h15v6H2zM17 8.5h4.5v9H17zM5 10V6h8v4',
  pepper: 'M7 10h6v11H7zM8.5 10V6.5h3V10M15 6l5-2.5M15 8h5.5M15 10l5 2.5',
  taser: 'M13 2.5L5.5 13.5H11L10 21.5L18.5 10H13z',
  sensor:
    'M12 10a2 2 0 1 0 0 4a2 2 0 0 0 0-4M8 7.5a6 6 0 0 0 0 9M16 7.5a6 6 0 0 1 0 9M5 4.5a10.5 10.5 0 0 0 0 15M19 4.5a10.5 10.5 0 0 1 0 15',
  shield: 'M5 3h14v11q0 5-7 7.5Q5 19 5 14zM8.5 6.5h7v4h-7z',
  gas: 'M7 16a4 4 0 0 1 0-8a5.5 5.5 0 0 1 10.5 1A3.5 3.5 0 0 1 17.5 16zM5 20h6M14 20h5',
};
const LATER_ICONS: Record<Exclude<LaterGear, keyof typeof LATER_GUNS>, string> = {
  ammo: 'M5 20V10q0-4 2.5-6Q10 6 10 10v10zM14 20V10q0-4 2.5-6Q19 6 19 10v10zM5 16h5M14 16h5',
  mirror: 'M3 21L13 11M12 5.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 0 0-9 0',
  wallmic: 'M4 3v18M8 9v6h4l4 4V5l-4 4zM19 9q2 3 0 6',
  throwcam: 'M12 5a8 8 0 1 0 0 16a8 8 0 0 0 0-16M12 10a3 3 0 1 0 0 6a3 3 0 0 0 0-6M9 5V2h6v3',
  smoke: 'M8 11h7v10H8zM10 11V8h3v3M4 7q2-3 5-2q2-3 5-1q4-1 5 3',
  sting:
    'M12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19',
  decoy: 'M4 10v5h4l5 4V6L8 10zM16.5 9.5q2 3 0 6M19.5 7q4 5.5 0 11',
  firstaid: 'M3 8h18v12H3zM9 8V5h6v3M12 11v6M9 14h6',
  mask: 'M5 5q7-4 14 0v6q0 5-4 7H9q-4-2-4-7zM8 8.5h3v3H8zM13 8.5h3v3h-3zM9.5 18v3h5v-3',
  bombkit: 'M10 8a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13M14 9.5l2.5-2.5M16 3l5 5M21 3l-5 5',
  barricade: 'M3 6h18v5H3zM6 11v9M18 11v9M3 20h6M15 20h6M7 11l4-5M13 11l4-5',
  pouch: 'M4 9h16v11H4zM4 9l2-4h12l2 4M9 9v4h6V9',
};

const line = (paths: string, width: number, height: number) =>
  `<svg viewBox="0 0 ${width} 24" width="${(width / 24) * height}" height="${height}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths}"/></svg>`;
export const itemIcon = (id: ItemId, height = 24) => line(ICONS[id], 24, height);
export const gunIcon = (id: WeaponId, height = 24) => line(GUNS[id], 48, height);
export const vestIcon = (id: ArmourId, height = 24) => line(VESTS[id], 24, height);
export const laterIcon = (id: LaterGear, height = 24) =>
  id in LATER_GUNS
    ? line(LATER_GUNS[id as keyof typeof LATER_GUNS], 48, height)
    : line(LATER_ICONS[id as keyof typeof LATER_ICONS], 24, height);
