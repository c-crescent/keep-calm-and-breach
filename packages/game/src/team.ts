/* The screen for the officers' names and looks. Every change is kept at once. */
import * as Art from './art.ts';
import { callsign } from '@kcb/rules';
import { $, button, esc } from './dom.ts';
import { portrait } from './portrait.ts';
import { showScreen } from './screens.ts';
import { missionSelect } from './select.ts';
import { LOOKS, NAME_LENGTH, TRAITS, USUAL_SQUAD, setSquad, squad, type OfficerLook, type Trait } from './squad.ts';

/** The colour each officer's pair has on the map. */
export const BANDS = ['#f5f5f2', '#6ba1ff', '#6ba1ff', '#35c79a', '#35c79a'];
const PLACES = ['You', 'Blue One', 'Blue Two', 'Green One', 'Green Two'];
const SWATCHES: Trait[] = ['uniform', 'tint', 'skin'];
let i = 0;

const badge = (n: number) =>
  `<i class="num ${['', 'blue', 'blue', 'green', 'green'][n]}">${n ? callsign({ n: n + 1 }) : Art.starBadge()}</i>`;
const tabs = () =>
  squad
    .map(
      (p, n) =>
        `<button data-who="${n}" class="${n === i ? 'on' : ''}" aria-pressed="${n === i}">${portrait(p, BANDS[n], 56)}<span><b>${esc(p.name)}</b><small>${PLACES[n]}</small></span>${badge(n)}</button>`,
    )
    .join('');
const onMap = () => {
  const el = (['lead', 'blue', 'blue', 'green', 'green'] as const)[i];
  return `<svg viewBox="-30 -30 60 60" width="96" height="96" aria-hidden="true">${Art.officer({ hp: 3, max: 3, stun: 0 }, el, callsign({ n: i + 1 }), 'rifle', false, LOOKS.uniform.of[squad[i].look.uniform]).replace('class="turn"', 'transform="rotate(-90)"')}</svg>`;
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
    portrait(squad[i], BANDS[i], 300) + `<div>${onMap()}<small>On the map</small></div>`;
  $('team').querySelector('.looks')!.innerHTML = TRAITS.map(options).join('');
}
export function teamScreen() {
  $('team').innerHTML =
    `<div class="in"><div><h1>Your team</h1><p class="sub">Names and looks are only for show.</p><div class="who"></div></div><div class="big-face"></div><div class="sheet"><section><label for="name"><h2>Name</h2></label><input id="name" maxlength="${NAME_LENGTH}" autocomplete="off" spellcheck="false"></section><div class="looks"></div><div class="btns"><button class="big" data-back="1">Done</button><button class="alt" data-usual="1">Back to the usual look</button></div></div></div>`;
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
  if (d.trait) {
    const [t, id] = d.trait.split(':');
    change({ look: { [t]: id } });
  }
  const again = d.who ? `[data-who="${d.who}"]` : d.trait ? `[data-trait="${d.trait}"]` : '';
  if (again) $('team').querySelector<HTMLElement>(again)!.focus({ preventScroll: true });
});
