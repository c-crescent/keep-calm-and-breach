import * as Sound from './sound.ts';
import { M } from './rules.ts';
import * as Art from './art.ts';
import { D } from './story.ts';
import { ARMOUR, callsign, DEFAULT_KITS, gradeOf, KITS, type KitId, type Setup } from '@kcb/rules';
import { conditions, icon, objectives } from './conditions.ts';
import { $, button, effects, effectsSwitch, esc, store } from './dom.ts';
import { openMap } from './maps/index.ts';
import { start } from './missions.ts';
import { kitText } from './panels.ts';
import { showScreen } from './screens.ts';
import { missionSelect } from './select.ts';
import { squad } from './squad.ts';
import { ui } from './state.ts';
import { gearNames, givenBy, nextUp, refreshStanding, standing } from './unlocks.ts';

// ---- Briefing, before the mission
export const setup: Setup = { start: 0, kits: DEFAULT_KITS.slice(), ...store.get('setup') };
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
  ui.menu = ui.playing = null;
  ui.panel = null;
  const el = $('brief'),
    best = standing.progress.done[M.id],
    gear = gearNames(givenBy(M.id));
  showScreen('brief');
  Sound.setMusic('theme');
  Sound.weather(D.weather);
  el.innerHTML =
    D.picture(true) +
    `<div class="in"><div><button class="back" data-back="1">All missions</button><h1>${esc(D.title)}</h1><p class="sub">${esc(D.place)}, ${D.clock.map((n) => String(n).padStart(2, '0')).join(':')}, heavy ${D.weather || 'rain'}.</p><div class="story" style="margin-top:26px">${D.brief.map((b) => `<p>${esc(b)}</p>`).join('')}</div>${here()}<p class="record">${best ? `Your best: ${gradeOf(best.score)}, ${best.score} points in ${best.turns} turns.` : gear ? `Completing this mission unlocks: ${gear}.` : ''}</p></div>
    <div class="sheet"><section><h2>Way in</h2><div class="pick" style="margin-top:8px">${M.SPAWNS.squad.map((s, i) => `<button data-start="${i}" class="${setup.start === i ? 'on' : ''}" aria-pressed="${setup.start === i}">${s.name}<small>${D.ways[i]}</small></button>`).join('')}</div></section>
    <section><h2 style="margin-bottom:8px">Equipment</h2>${setup.kits
      .map(
        (q, i) =>
          `<div class="kit ${['', 'blue', 'blue', 'green', 'green'][i]}"><i class="num" style="font-style:normal">${i ? callsign({ n: i + 1 }) : Art.starBadge()}</i><b>${esc(squad[i].name)}</b><div class="pick">${Object.entries(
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
    <div class="btns"><button class="big" data-begin="1" style="flex:1">Start the mission</button></div>${effectsSwitch()}</div></div>`;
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
  if (d.start) setup.start = +d.start;
  if (d.kit) {
    const [i, q] = d.kit.split(':');
    setup.kits[+i] = q as KitId;
  }
  store.set('setup', setup);
  if (d.begin) return start({ type: 'new', map: M.id, setup });
  const sel = d.start ? `[data-start="${d.start}"]` : `[data-kit="${d.kit}"]`;
  await briefing();
  $('brief').querySelector<HTMLElement>(sel)!.focus({ preventScroll: true });
});
