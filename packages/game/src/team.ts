/* The roster: every officer's place, service record, name and look. Every change is kept at once. */
import * as Art from './art.ts';
import { callsign } from '@kcb/rules';
import { $, button, esc } from './dom.ts';
import { portrait } from './portrait.ts';
import { showScreen } from './screens.ts';
import { missionSelect } from './select.ts';
import { assign, placeOf, recordOf, setup } from './roster.ts';
import {
  BANDS,
  LOOKS,
  NAME_LENGTH,
  NO_BAND,
  PLACES,
  TRAITS,
  USUAL_SQUAD,
  setSquad,
  squad,
  type OfficerLook,
  type Trait,
} from './squad.ts';

const SWATCHES: Trait[] = ['uniform', 'tint', 'skin'];
let i = 0;

/** The place an officer has in the team, or -1 in reserve. */
const at = (n: number) => setup.crew.indexOf(n);
const badge = (n: number) =>
  n < 0
    ? '<i></i>'
    : `<i class="num ${['', 'blue', 'blue', 'green', 'green'][n]}">${n ? callsign({ n: n + 1 }) : Art.starBadge()}</i>`;
const tabs = () =>
  squad
    .map(
      (p, n) =>
        `<button data-who="${n}" class="${n === i ? 'on' : ''}" aria-pressed="${n === i}">${portrait(p, BANDS[at(n)] || NO_BAND, 44)}<span><b>${esc(p.name)}</b><small>${placeOf(n)}</small></span>${badge(at(n))}</button>`,
    )
    .join('');
const onMap = () => {
  const place = Math.max(at(i), 0),
    el = (['lead', 'blue', 'blue', 'green', 'green'] as const)[place];
  return `<svg viewBox="-30 -30 60 60" width="96" height="96" aria-hidden="true">${Art.officer({ hp: 3, max: 3, stun: 0 }, el, callsign({ n: place + 1 }), 'rifle', false, LOOKS.uniform.of[squad[i].look.uniform]).replace('class="turn"', 'transform="rotate(-90)"')}</svg>`;
};
const options = (t: Trait) => {
  const now = squad[i].look[t],
    all = Object.entries(LOOKS[t].of),
    swatch = SWATCHES.includes(t);
  return `<section role="group" aria-label="${LOOKS[t].name}"><h2>${LOOKS[t].name}</h2><div class="${swatch ? 'swatches' : 'pick'} of-${t}">${all
    .map(([id, x], n) =>
      swatch
        ? `<button data-trait="${t}:${id}" class="${now === id ? 'on' : ''}" aria-pressed="${now === id}" aria-label="${t === 'skin' ? 'Skin tone ' + (n + 1) : id}" style="--c:${x}"></button>`
        : `<button data-trait="${t}:${id}" class="${now === id ? 'on' : ''}" aria-pressed="${now === id}">${x}</button>`,
    )
    .join('')}</div></section>`;
};
/** Everything but the name field, so that typing is not interrupted. */
function paint() {
  $('team').querySelector('.who')!.innerHTML = tabs();
  $('team').querySelector('.big-face')!.innerHTML =
    portrait(squad[i], BANDS[at(i)] || NO_BAND, 300) +
    `<p class="served">${recordOf(i)}</p><div>${onMap()}<small>On the map</small></div>`;
  $('team').querySelector('.places')!.innerHTML = PLACES.map(
    (p, n) =>
      `<button data-place="${n}" class="${n === at(i) ? 'on' : ''}" aria-pressed="${n === at(i)}">${p}</button>`,
  ).join('');
  $('team').querySelector('.looks')!.innerHTML = TRAITS.map(options).join('');
}
export function teamScreen() {
  $('team').innerHTML =
    `<div class="in"><div><h1>Your roster</h1><p class="sub">Five go on each mission.</p><div class="who"></div></div><div class="big-face"></div><div class="sheet"><section><label for="name"><h2>Name</h2></label><input id="name" maxlength="${NAME_LENGTH}" autocomplete="off" spellcheck="false"></section><section role="group" aria-label="Place in the team"><h2>Place in the team</h2><p class="kitnote">Whoever has it now trades places. Everyone keeps their own equipment.</p><div class="pick places"></div></section><div class="looks"></div><div class="btns"><button class="big" data-back="1">Done</button><button class="alt" data-usual="1">Back to the usual look</button></div></div></div>`;
  open(i);
  showScreen('team');
}
function open(n: number) {
  i = n;
  ($('name') as HTMLInputElement).value = squad[i].name;
  paint();
}
const change = (part: { name?: string; look?: Partial<OfficerLook> }) => {
  setSquad(
    squad.map((p, n) =>
      n === i ? { name: part.name ?? p.name, look: { ...p.look, ...part.look } as OfficerLook } : p,
    ),
  );
  paint();
};
$('team').addEventListener('input', (ev) => {
  const el = ev.target as HTMLInputElement;
  // An empty name waits for the first letter
  if (el.id === 'name' && el.value.trim()) change({ name: el.value });
});
$('team').addEventListener('focusout', (ev) => {
  const el = ev.target as HTMLInputElement;
  if (el.id === 'name') el.value = squad[i].name;
});
$('team').addEventListener('click', (ev) => {
  const d = button(ev)?.dataset;
  if (!d) return;
  if (d.back) return missionSelect();
  if (d.who) open(+d.who);
  if (d.usual) {
    change(USUAL_SQUAD[i]);
    open(i);
  }
  if (d.place) {
    assign(i, +d.place);
    paint();
  }
  if (d.trait) {
    const [t, id] = d.trait.split(':');
    change({ look: { [t]: id } });
  }
  const again = d.who
    ? `[data-who="${d.who}"]`
    : d.place
      ? `[data-place="${d.place}"]`
      : d.trait
        ? `[data-trait="${d.trait}"]`
        : '';
  if (again) $('team').querySelector<HTMLElement>(again)!.focus({ preventScroll: true });
});
