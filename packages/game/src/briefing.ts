import * as Sound from './sound.ts';
import { M } from './rules.ts';
import * as Art from './art.ts';
import { D } from './story.ts';
import { ARMOUR, callsign, DEFAULT_KITS, KITS, type KitId, type Setup, type Slot } from '@kcb/rules';
import { ask } from './connection.ts';
import { $, TITLE, button, esc, store } from './dom.ts';
import { load, start } from './missions.ts';
import { kitText } from './panels.ts';
import { ui } from './state.ts';

// ---- Briefing, before the mission
export const HOUSE = (lit = true) => {
  const drop = Array.from(
      { length: 60 },
      (_, i) =>
        `<path class="drop" style="animation-duration:${(0.7 + ((i * 37) % 50) / 100).toFixed(2)}s;animation-delay:-${((i * 53) % 100) / 100}s" d="M${(i * 197) % 1600} 0l-5 46" stroke="#9fb6cf" stroke-width="1.5" opacity=".28"/>`,
    ).join(''),
    win = (x: number, y: number, on: boolean, w = 84, h = 104) =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${on ? '#d9a65a' : '#0c1118'}"/>${on ? Array.from({ length: 9 }, (_, i) => `<path d="M${x} ${y + 6 + i * 11}h${w}" stroke="#7d5727" stroke-width="3"/>`).join('') : ''}<path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="#222b36" stroke-width="5"/><rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" fill="none" stroke="#2c3744" stroke-width="7"/>`;
  return `<svg class="art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#07090d"/><stop offset="1" stop-color="#17212d"/></linearGradient><radialGradient id="rr"><stop stop-color="#ff2f2f" stop-opacity=".5"/><stop offset="1" stop-color="#ff2f2f" stop-opacity="0"/></radialGradient><radialGradient id="bb"><stop stop-color="#2f73ff" stop-opacity=".6"/><stop offset="1" stop-color="#2f73ff" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="900" fill="url(#sky)"/><path d="M0 620l90 -90 70 60 120 -120 110 110 60 -40v360H0zM1240 640l80 -110 90 80 80 -60 110 90v260h-360z" fill="#0b1017"/>
  <path d="M250 420L470 220H930L1130 420z" fill="#10161e"/><path d="M820 200h60v120h-60z" fill="#10161e"/><rect x="290" y="416" width="800" height="400" fill="#19222d"/><path d="M290 612h800" stroke="#222d3a" stroke-width="8"/>${win(350, 460, false)}${win(520, 460, false)}${win(690, 460, lit)}${win(900, 460, false)}${win(350, 660, false)}${win(480, 660, false)}<rect x="650" y="652" width="92" height="164" fill="#0d1218"/><rect x="658" y="660" width="76" height="156" fill="#3a2a22"/><circle cx="722" cy="742" r="4" fill="#d6b36a"/><rect x="820" y="664" width="230" height="152" fill="#222c38"/><path d="M820 694h230M820 724h230M820 754h230M820 784h230" stroke="#19222d" stroke-width="4"/>${lit ? '<path transform="translate(170)" d="M556 520a13 13 0 1 1 13 0c14 3 18 14 18 44h-50c0 -30 5 -41 19 -44z" fill="#1c130a"/>' : ''}
  <path d="M0 812h1600v88H0z" fill="#0d1319"/><path d="M640 816l-90 84h260l-60 -84z" fill="#151d26"/><g class="beacon-r"><circle cx="1230" cy="760" r="620" fill="url(#rr)"/></g><g class="beacon-b"><circle cx="1330" cy="760" r="620" fill="url(#bb)"/></g><path d="M1130 850q6 -40 50 -44l44 -46h134l54 48q60 4 64 42v26h-346z" fill="#05070a"/><path d="M1232 772h54v32h-84zM1298 772h50l36 32h-86z" fill="#1d2937"/><rect x="1262" y="746" width="28" height="14" fill="#ff3b3b"/><rect x="1294" y="746" width="28" height="14" fill="#3b7dff"/><circle cx="1204" cy="876" r="25" fill="#020304"/><circle cx="1412" cy="876" r="25" fill="#020304"/>${drop}</svg>`;
};
export const setup: Setup = { start: 0, kits: DEFAULT_KITS.slice(), ...store.get('setup') };
export const WAYS = ['Faces the main stairs', 'Into the kitchen', 'Past the car, side door'];
export async function briefing() {
  const { saves } = await ask({ type: 'saves' });
  $('game').hidden = $('end').hidden = true;
  ui.menu = ui.playing = null;
  ui.panel = null;
  const el = $('brief'),
    more = saves
      .filter((q) => q.slot === 'slot' || !q.over)
      .map((q) => [q.slot, (q.slot === 'auto' ? 'Continue, turn ' : 'Load save, turn ') + q.turn]);
  el.hidden = false;
  el.innerHTML =
    HOUSE(true) +
    `<div class="in"><div><h1>${TITLE}</h1><p class="sub">${esc(D.title)}, ${esc(D.place)}. 02:17, heavy rain.</p><div class="story" style="margin-top:26px">${D.brief.map((b) => `<p>${esc(b)}</p>`).join('')}<p class="fact">Reports: ${D.intel.suspects} armed suspects, ${D.intel.hostages} hostages. We have the floor plan, not their positions.</p><p>Secure every suspect and bring the family out alive. Shoot only if you must.</p></div></div>
    <div class="sheet"><section><h2>Way in</h2><div class="pick" style="margin-top:8px">${M.SPAWNS.squad.map((s, i) => `<button data-start="${i}" class="${setup.start === i ? 'on' : ''}" aria-pressed="${setup.start === i}">${s.name}<small>${WAYS[i]}</small></button>`).join('')}</div></section>
    <section><h2 style="margin-bottom:8px">Equipment</h2>${setup.kits
      .map(
        (q, i) =>
          `<div class="kit ${['', 'blue', 'blue', 'green', 'green'][i]}"><i class="num" style="font-style:normal">${i ? callsign({ n: i + 1 }) : Art.starBadge()}</i><b>${['You', 'Blue', 'Blue', 'Green', 'Green'][i]}</b><div class="pick">${Object.entries(
            KITS,
          )
            .map(
              ([id, x]) =>
                `<button data-kit="${i}:${id}" class="${q === id ? 'on' : ''}" aria-pressed="${q === id}">${x.name}</button>`,
            )
            .join('')}</div></div>`,
      )
      .join('')}
    <div class="kitnote" style="margin-top:10px">${Object.values(KITS)
      .map(
        (x) =>
          `<span><b>${x.name}:</b> ${kitText([x]).toLowerCase()}, ${ARMOUR[x.armour].name.toLowerCase()}${x.armour === 'heavy' ? ' (slower)' : ''}</span>`,
      )
      .join('')}</div></section>
    <div class="btns"><button class="big" data-begin="1" style="flex:1">Start the mission</button>${more.map(([id, t]) => `<button class="alt" data-load="${id}">${t}</button>`).join('')}</div></div></div>`;
}
$('brief').addEventListener('click', async (ev) => {
  const b = button(ev);
  if (!b) return;
  Sound.start();
  const d = b.dataset;
  if (d.start) setup.start = +d.start;
  if (d.kit) {
    const [i, q] = d.kit.split(':');
    setup.kits[+i] = q as KitId;
  }
  if (d.load) return load(d.load as Slot);
  store.set('setup', setup);
  if (d.begin) return start({ type: 'new', map: 'house', setup });
  const sel = d.start ? `[data-start="${d.start}"]` : `[data-kit="${d.kit}"]`;
  await briefing();
  $('brief').querySelector<HTMLElement>(sel)!.focus({ preventScroll: true });
});
