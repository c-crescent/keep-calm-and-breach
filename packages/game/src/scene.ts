/* The night scene behind a briefing and a debrief: sky, rain and a waiting police car. Each map draws its own building. */
/** A window with the blind down, lit from inside or dark. */
export const windowPane = (x: number, y: number, on: boolean, w = 84, h = 104) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${on ? '#d9a65a' : '#0c1118'}"/>${on ? Array.from({ length: 9 }, (_, i) => `<path d="M${x} ${y + 6 + i * 11}h${w}" stroke="#7d5727" stroke-width="3"/>`).join('') : ''}<path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="#222b36" stroke-width="5"/><rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" fill="none" stroke="#2c3744" stroke-width="7"/>`;
/** building is SVG on a 1600 by 900 drawing. weather is what falls. The ground starts at y = 812, and the police car stands on the right.
    path is the outline of the way to the door. */
export function night(building: string, path: string, weather: 'rain' | 'snow' = 'rain') {
  const snow = weather === 'snow';
  const drop = Array.from({ length: 60 }, (_, i) =>
    snow
      ? `<circle class="drop" style="animation-duration:${(6 + ((i * 37) % 50) / 10).toFixed(1)}s;animation-delay:-${((i * 53) % 100) / 10}s" cx="${(i * 197) % 1600}" r="${2 + (i % 3)}" fill="#e4ecf4" opacity=".5"/>`
      : `<path class="drop" style="animation-duration:${(0.7 + ((i * 37) % 50) / 100).toFixed(2)}s;animation-delay:-${((i * 53) % 100) / 100}s" d="M${(i * 197) % 1600} 0l-5 46" stroke="#9fb6cf" stroke-width="1.5" opacity=".28"/>`,
  ).join('');
  return `<svg class="art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#07090d"/><stop offset="1" stop-color="#17212d"/></linearGradient><radialGradient id="rr"><stop stop-color="#ff2f2f" stop-opacity=".5"/><stop offset="1" stop-color="#ff2f2f" stop-opacity="0"/></radialGradient><radialGradient id="bb"><stop stop-color="#2f73ff" stop-opacity=".6"/><stop offset="1" stop-color="#2f73ff" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="900" fill="url(#sky)"/><path d="M0 620l90 -90 70 60 120 -120 110 110 60 -40v360H0zM1240 640l80 -110 90 80 80 -60 110 90v260h-360z" fill="#0b1017"/>${building}<path d="M0 812h1600v88H0z" fill="${snow ? '#6f8296' : '#0d1319'}"/><path d="${path}" fill="${snow ? '#8296aa' : '#151d26'}"/><g class="beacon-r"><circle cx="1230" cy="760" r="620" fill="url(#rr)"/></g><g class="beacon-b"><circle cx="1330" cy="760" r="620" fill="url(#bb)"/></g><path d="M1130 850q6 -40 50 -44l44 -46h134l54 48q60 4 64 42v26h-346z" fill="#05070a"/><path d="M1232 772h54v32h-84zM1298 772h50l36 32h-86z" fill="#1d2937"/><rect x="1262" y="746" width="28" height="14" fill="#ff3b3b"/><rect x="1294" y="746" width="28" height="14" fill="#3b7dff"/><circle cx="1204" cy="876" r="25" fill="#020304"/><circle cx="1412" cy="876" r="25" fill="#020304"/>${drop}</svg>`;
}
