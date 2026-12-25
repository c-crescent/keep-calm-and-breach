import * as Sound from './sound.ts';
import { M } from './rules.ts';
import { D } from './story.ts';
import { gearOf, gradeOf, type Setup } from '@kcb/rules';
import { conditions, icon, objectives } from './conditions.ts';
import { $, button, effects, effectsSwitch, esc, store } from './dom.ts';
import { equipment, equipmentAgain, equipmentClick, equipmentKey, fitSetup } from './equipment.ts';
import { openMap } from './maps/index.ts';
import { start } from './missions.ts';
import { showScreen } from './screens.ts';
import { missionSelect } from './select.ts';
import { ui } from './state.ts';
import { gearNames, givenBy, nextUp, refreshStanding, standing } from './unlocks.ts';

// ---- Briefing, before the mission
const kept = store.get('setup');
export const setup: Setup = { start: kept?.start || 0, gear: gearOf(kept) };
/** On a phone the briefing and the equipment take turns. */
let gearing = false;
const steps = () =>
  `<nav class="steps"><button class="back" data-back="1">Missions</button><span>${['Briefing', 'Equipment'].map((t, i) => `<button data-step="${i}" class="${+gearing === i ? 'on' : ''}" aria-pressed="${+gearing === i}">${t}</button>`).join('')}</span><button class="big" data-begin="1">Start the mission</button></nav>`;
/** What to do here, and what is special about the place. */
const here = () =>
  `<section class="aims">${(
    [
      ['Objectives', objectives(M)],
      ['Modifiers', conditions(M)],
    ] as const
  )
    .filter(([, l]) => l.length)
    .map(
      ([name, l]) =>
        `<h2>${name}</h2><ul>${l.map((q) => `<li>${icon(q.icon, 22)}<span><b>${esc(q.label)}</b>${esc(q.text)}</span></li>`).join('')}</ul>`,
    )
    .join('')}</section>`;
export async function briefing() {
  await refreshStanding();
  const chosen = store.get('map');
  openMap(standing.open.includes(chosen) ? chosen : nextUp());
  if (!M.SPAWNS.squad[setup.start]) setup.start = 0;
  fitSetup(setup);
  ui.menu = ui.playing = null;
  ui.panel = null;
  gearing = false;
  const el = $('brief'),
    best = standing.progress.done[M.id],
    gear = gearNames(givenBy(M.id));
  el.classList.remove('gearing');
  showScreen('brief');
  Sound.setMusic('theme');
  Sound.weather(D.weather);
  el.innerHTML =
    D.picture(true) +
    `<div class="in">${steps()}<div class="job-sheet"><div><button class="back" data-back="1">All missions</button><h1>${esc(D.title)}</h1><p class="sub">${esc(D.place)}, ${D.clock.map((n) => String(n).padStart(2, '0')).join(':')}, heavy ${D.weather || 'rain'}.</p></div>
    <div class="read" tabindex="0" role="region" aria-label="Briefing"><div class="story">${D.brief.map((b) => `<p>${esc(b)}</p>`).join('')}</div>${here()}<p class="record">${best ? `Your best: ${gradeOf(best.score)}, ${best.score} points in ${best.turns} turns.` : gear ? `Completing this mission unlocks: ${gear}.` : ''}</p></div>
    <section class="ways"><h2>Way in</h2><div class="pick">${M.SPAWNS.squad.map((s, i) => `<button data-start="${i}" class="${setup.start === i ? 'on' : ''}" aria-pressed="${setup.start === i}">${s.name}<small>${D.ways[i]}</small></button>`).join('')}</div></section></div>
    <div class="sheet">${equipment(setup)}
    <div class="btns">${effectsSwitch()}<button class="big" data-begin="1">Start the mission</button></div></div></div>`;
}
$('brief').addEventListener('click', async (ev) => {
  const b = button(ev);
  if (!b) return;
  Sound.start();
  const d = b.dataset;
  if (d.effects) {
    effects.set(!effects.on);
    b.outerHTML = effectsSwitch();
    $('brief').querySelector<HTMLElement>('[data-effects]')!.focus({ preventScroll: true });
    return;
  }
  if (d.back) return missionSelect();
  if (d.step) {
    gearing = d.step === '1';
    $('brief').classList.toggle('gearing', gearing);
    $('brief').querySelector('.steps')!.outerHTML = steps();
    $('brief').querySelector<HTMLElement>(`[data-step="${d.step}"]`)!.focus({ preventScroll: true });
    return;
  }
  if (d.start) {
    setup.start = +d.start;
    for (const el of $('brief').querySelectorAll<HTMLElement>('[data-start]')) {
      const on = el === b;
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', String(on));
    }
  }
  const gear = equipmentClick(d, setup);
  store.set('setup', setup);
  if (gear) equipmentAgain(d, setup);
  if (d.begin) return start({ type: 'new', map: M.id, setup });
});
$('brief').addEventListener('keydown', equipmentKey);
