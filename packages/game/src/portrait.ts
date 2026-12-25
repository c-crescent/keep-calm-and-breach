/* An officer's portrait, drawn from their look. */
import { LOOKS, type Profile } from './squad.ts';

const shade = (hex: string, by: number) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * by)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const at = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;

/** Head and shoulders, in a box of 80 by 80. band is the colour of the officer's pair. */
export function portrait({ look }: Profile, band: string, size = 48) {
  const uniform = LOOKS.uniform.of[look.uniform],
    skin = LOOKS.skin.of[look.skin],
    tint = LOOKS.tint.of[look.tint],
    dark = shade(skin, 0.78),
    beard = look.face === 'beard' || look.face === 'both',
    glasses = look.face === 'glasses' || look.face === 'both',
    covered = look.head === 'helmet' || look.head === 'cap';
  const behind =
    look.hair === 'long'
      ? at('M22 34q0 -20 18 -20t18 20l3 25q-21 9 -42 0z', shade(tint, 0.8))
      : look.hair === 'bun'
        ? covered
          ? at('M54 40q9 1 8 9q-2 6 -9 4z', shade(tint, 0.85))
          : `<circle cx="40" cy="10" r="8" fill="${shade(tint, 0.85)}"/>`
        : look.hair === 'curly'
          ? [
              [24, 30],
              [24, 38],
              [56, 30],
              [56, 38],
            ]
              .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="${shade(tint, 0.85)}"/>`)
              .join('')
          : '';
  const body =
    at('M6 84q0 -24 22 -27h24q22 3 22 27z', uniform) +
    // Vest, its straps and the band of the pair
    at('M23 84v-19q4 -6 5 -8h4q8 7 16 0h4q1 2 5 8v19z', shade(uniform, 0.62)) +
    at('M8 74q1 -7 5 -11l8 5q-4 4 -4 10z', band) +
    `<rect x="45" y="68" width="9" height="5" rx="1" fill="#e8e6df" opacity=".85"/>`;
  const head =
    at('M33 46h14v12q-7 7 -14 0z', dark) +
    `<circle cx="24.5" cy="36" r="3.5" fill="${dark}"/><circle cx="55.5" cy="36" r="3.5" fill="${dark}"/>` +
    at('M25 31q0 -15 15 -15t15 15q0 23 -15 23t-15 -23z', skin);
  const features =
    (look.face === 'stubble'
      ? at('M25.5 37q3 5 9 4.500h11q6 .5 9 -4.500q-2 17 -14.5 17t-14.5 -17z', shade(tint, 0.9), 'opacity=".32"')
      : '') +
    (beard ? at('M25.3 35q2 6 8 5.500q6.7 -2 13.4 0q6 .5 8 -5.500q-.5 21 -14.7 21t-14.7 -21z', tint) : '') +
    `<path d="M36.5 45.500q3.5 2 7 0" stroke="${beard ? shade(skin, 0.6) : shade(skin, 0.55)}" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
    `<path d="M30.5 30.500q3 -1.8 6 0M43.5 30.500q3 -1.8 6 0" stroke="${look.hair === 'bald' ? shade(skin, 0.5) : shade(tint, 0.8)}" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
    `<circle cx="33.7" cy="35" r="1.7" fill="#17181b"/><circle cx="46.3" cy="35" r="1.7" fill="#17181b"/>` +
    `<path d="M40 35.500l-1.5 5h2.5" stroke="${dark}" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
    (glasses
      ? `<g fill="#dfe9f022" stroke="#111316" stroke-width="1.7"><rect x="28.3" y="31.3" width="10" height="7.6" rx="2.5"/><rect x="41.7" y="31.3" width="10" height="7.6" rx="2.5"/><path d="M38.3 34h3.400M28.3 33.500l-3 -.8M51.7 33.500l3 -.8"/></g>`
      : '');
  const hair = {
    bald: '',
    shaved: at(
      'M25 31q-1 -16.5 15 -16.500t15 16.500q-2 -9 -6 -9.500q-9 -2 -18 0q-4 .5 -6 9.500z',
      tint,
      'opacity=".8"',
    ),
    short: at('M24.5 32q-2 -20 15.5 -20t15.5 20q-2 -6 -4 -9q-10 1 -15 -3q-5 6 -9 5q-2 3 -3 7z', tint),
    long: at('M23.5 38q-3 -26 16.5 -26t16.5 26q-2 -10 -5 -15q-8 0 -12 -5q-4 6 -11 7q-3 5 -5 13z', tint),
    bun: at('M24.5 32q-1 -19 15.5 -19t15.5 19q-3 -11 -15.5 -12q-12.5 1 -15.5 12z', tint),
    curly: [
      [27, 24],
      [31, 17.5],
      [38, 14],
      [45, 14.5],
      [51, 19],
      [54, 25],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.2" fill="${tint}"/>`)
      .join(''),
  }[look.hair];
  // Under a helmet or a cap only the sides show
  const sides =
    look.hair === 'bald'
      ? ''
      : at(
          'M25 29h3.500l-1.5 8q-2 -2 -2 -8zM55 29h-3.500l1.5 8q2 -2 2 -8z',
          tint,
          look.hair === 'shaved' ? 'opacity=".6"' : '',
        );
  const worn = {
    helmet:
      at(
        'M22 31q-1 -21.5 18 -21.500t18 21.500l1 8q-3 1 -5 -1l-1.5 -8.500h-25l-1.5 8.500q-2 2 -5 1z',
        shade(uniform, 1.15),
      ) +
      at('M26 26.500q14 -4 28 0v3.500h-28z', shade(uniform, 0.7)) +
      `<rect x="35.5" y="13" width="9" height="7" rx="1.5" fill="${shade(uniform, 0.55)}"/><path d="M26 38q2 14 9 16.500h10q7 -2.5 9 -16.5" stroke="#15171a" stroke-width="1.7" fill="none"/>`,
    cap:
      at('M24 28q-1 -17 16 -17t16 17z', shade(uniform, 1.15)) +
      at('M22.5 28q17.5 -7 35 0q-2 3.5 -5 3q-12.5 -4 -25 0q-3 .5 -5 -3z', shade(uniform, 0.65)),
    headset:
      `<path d="M24 35q-2 -25 16 -25t16 25" stroke="#15171a" stroke-width="3" fill="none"/>` +
      `<rect x="20.5" y="30.5" width="6" height="11" rx="2.5" fill="#15171a"/><rect x="53.5" y="30.5" width="6" height="11" rx="2.5" fill="#15171a"/><path d="M24 41q1 8 11 8" stroke="#15171a" stroke-width="1.8" fill="none"/><circle cx="35.5" cy="49" r="1.9" fill="#15171a"/>`,
    none: '',
  }[look.head];
  return `<svg class="face" viewBox="0 0 80 80" width="${size}" height="${size}" aria-hidden="true"><rect width="80" height="80" fill="#343a43"/><g>${behind}${body}${head}${features}${covered ? sides : hair}${worn}</g></svg>`;
}
