import * as Sound from './sound.ts';
import { M } from './rules.ts';
import { D } from './story.ts';
import { gradeOf, type RunInfo, type RunOfficer } from '@kcb/rules';
import { ask } from './connection.ts';
import { conditions, icon, objectives } from './conditions.ts';
import { $, button, effects, effectsSwitch, esc, store, tabKey } from './dom.ts';
import { equipment, equipmentAgain, equipmentClick, type Team } from './equipment.ts';
import { runProfile } from './faces.ts';
import { jobScreen } from './job.ts';
import { openMap } from './maps/index.ts';
import { start } from './missions.ts';
import { assign, fitSetup, keepSetup, placeOf, recordOf, setup } from './roster.ts';
import { showScreen } from './screens.ts';
import { missionSelect } from './select.ts';
import { ui } from './state.ts';
import { PLACES, squad } from './squad.ts';
import { gearNames, givenBy, isUnlocked, nextUp, refreshStanding, standing, unlockedBy } from './unlocks.ts';

// ---- Briefing, before the mission
/** The career's roster, and what its missions have unlocked. */
const career: Team = {
  setup,
  who: (i) => squad[setup.crew[i]],
  choices: () => squad.map((p, n) => ({ id: n, p, text: recordOf(n), place: PLACES.indexOf(placeOf(n)) })),
  assign,
  shut: (gear) => !isUnlocked(gear),
  why: (gear) => (unlockedBy(gear) ? `Complete ${unlockedBy(gear)} to unlock it` : 'Not unlocked yet'),
};
/** The officers of a run, who have basic equipment. keep: tells the host of a change. */
function runTeam(run: RunInfo): Team & { keep: () => void } {
  const officers: RunOfficer[] = run.officers.slice(),
    own = { start: run.start, gear: officers.map((o) => o.gear) },
    who = (i: number) => runProfile(run.face, officers[i].n),
    keep = () => {
      officers.forEach((o, i) => (officers[i] = { n: o.n, gear: own.gear[i] }));
      void ask({ type: 'run-kit', officers });
    };
  return {
    setup: own,
    who,
    choices: () => officers.map((o, i) => ({ id: o.n, p: who(i), text: 'In this run', place: i })),
    assign(n, place) {
      const from = officers.findIndex((o) => o.n === n);
      [officers[from], officers[place]] = [officers[place], officers[from]];
      own.gear = officers.map((o) => o.gear);
      this.setup.gear = own.gear;
      keep();
    },
    shut: () => true,
    why: () => 'Not to be had in a run yet',
    keep,
  };
}
/** Whose briefing it is: the career's, or a run's. */
let team: Team = career,
  job: (RunInfo & { keep: () => void }) | null = null;
/** On a phone the briefing and the equipment take turns. */
let gearing = false;
const steps = () =>
  `<nav class="steps"><button class="back" data-back="1">${job ? 'Back' : 'Missions'}</button><span>${['Briefing', 'Equipment'].map((t, i) => `<button data-step="${i}" class="${+gearing === i ? 'on' : ''}" aria-pressed="${+gearing === i}">${t}</button>`).join('')}</span><button class="big" data-begin="1">Start the mission</button></nav>`;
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
export async function briefing(run?: RunInfo) {
  await refreshStanding();
  job = null;
  team = career;
  if (run) {
    const own = runTeam(run);
    team = own;
    job = { ...run, keep: own.keep };
    openMap(run.map);
  } else {
    const chosen = store.get('map');
    openMap(standing.open.includes(chosen) ? chosen : nextUp());
    fitSetup();
  }
  if (!M.SPAWNS.squad[team.setup.start]) team.setup.start = 0;
  ui.menu = ui.playing = null;
  ui.panel = null;
  gearing = false;
  const el = $('brief'),
    best = standing.progress.done[M.id],
    gear = gearNames(givenBy(M.id)),
    note = job
      ? job.hard
        ? 'Expect more armed than the briefing says, and more of them in armour.'
        : ''
      : best
        ? `Your best: ${gradeOf(best.score)}, ${best.score} points in ${best.turns} turns.`
        : gear
          ? `Completing this mission unlocks: ${gear}.`
          : '',
    start = team.setup.start;
  el.classList.remove('gearing');
  showScreen('brief');
  Sound.setMusic('theme');
  Sound.weather(D.weather);
  el.innerHTML =
    D.picture(true) +
    `<div class="in">${steps()}<div class="job-sheet"><div><button class="back" data-back="1">${job ? 'One Last Job' : 'All missions'}</button><h1>${esc(D.title)}</h1><p class="sub">${job ? `Mission ${job.cleared + 1} of the run. ` : ''}${esc(D.place)}, ${D.clock.map((n) => String(n).padStart(2, '0')).join(':')}, heavy ${D.weather || 'rain'}.</p></div>
    <div class="read" tabindex="0" role="region" aria-label="Briefing"><div class="story">${D.brief.map((b) => `<p>${esc(b)}</p>`).join('')}</div>${here()}<p class="record">${note}</p></div>
    <section class="ways"><h2>Way in</h2><div class="pick">${M.SPAWNS.squad.map((s, i) => `<button data-start="${i}" class="${start === i ? 'on' : ''}" aria-pressed="${start === i}">${s.name}<small>${D.ways[i]}</small></button>`).join('')}</div></section></div>
    <div class="sheet">${equipment(team)}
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
  if (d.back) return job ? jobScreen() : missionSelect();
  if (d.step) {
    gearing = d.step === '1';
    $('brief').classList.toggle('gearing', gearing);
    $('brief').querySelector('.steps')!.outerHTML = steps();
    $('brief').querySelector<HTMLElement>(`[data-step="${d.step}"]`)!.focus({ preventScroll: true });
    return;
  }
  if (d.start) {
    team.setup.start = +d.start;
    for (const el of $('brief').querySelectorAll<HTMLElement>('[data-start]')) {
      const on = el === b;
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', String(on));
    }
  }
  const gear = equipmentClick(d);
  if (!job) keepSetup();
  else if (gear) job.keep();
  if (gear) equipmentAgain(d);
  if (d.begin) return start(job ? { type: 'run-go', start: team.setup.start } : { type: 'new', map: M.id, setup });
});
$('brief').addEventListener('keydown', tabKey);
