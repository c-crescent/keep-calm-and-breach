import * as Sound from './sound.ts';
import {
  AMMO,
  ARMOUR,
  ARMOUR_TEXT,
  gearOf,
  ITEMS,
  WEAPON,
  WEAPON_TEXT,
  type Deeds,
  type Loadout,
  type Officer,
} from '@kcb/rules';
import { briefing } from './briefing.ts';
import { ask } from './connection.ts';
import { homeScreen } from './home.ts';
import { jobScreen, newRun, recordLine, tally } from './job.ts';
import { $, button, esc, store, tabKey } from './dom.ts';
import { runProfile } from './faces.ts';
import { gearIcon } from './gear-icons.ts';
import { endLesson } from './lesson.ts';
import { start } from './missions.ts';
import { M } from './rules.ts';
import { portrait } from './portrait.ts';
import { times } from './roster.ts';
import { showScreen } from './screens.ts';
import { missionSelect } from './select.ts';
import { BANDS, profile } from './squad.ts';
import { D } from './story.ts';
import { gearNames, refreshStanding, standing, titleOf } from './unlocks.ts';
import { cap, secs } from './radio.ts';
import { ui } from './state.ts';

// ---- Debrief, after it
/** One tab and what it shows. */
interface View {
  id: string;
  name: string;
  html: string;
}
/** The views take turns, so that the screen always fits the window. Only an open view that is too long scrolls. */
const tabs = (label: string, views: View[], row = 'kinds', view = 'view') =>
  `<div class="${row}" role="tablist" aria-label="${label}">${views.map((v, i) => `<button role="tab" id="tab-${v.id}" class="${i ? '' : 'on'}" aria-selected="${!i}" aria-controls="view-${v.id}" tabindex="${i ? -1 : 0}">${v.name}</button>`).join('')}</div>
  ${views.map((v, i) => `<div class="${view}" role="tabpanel" id="view-${v.id}" tabindex="0" aria-labelledby="tab-${v.id}" ${i ? 'hidden' : ''}>${v.html}</div>`).join('')}`;
/** Opens a tab and closes the others of its row. */
function openTab(tab: HTMLElement) {
  for (const b of tab.parentElement!.querySelectorAll<HTMLElement>('[role=tab]')) {
    const on = b === tab;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
    $(b.getAttribute('aria-controls')!).hidden = !on;
  }
  tab.focus({ preventScroll: true });
}
/** What an officer did, as the end of a sentence. */
const did = ({ arrests, downed, rescued }: Deeds) =>
  [arrests && times(arrests, 'arrest'), downed && `${downed} downed`, rescued && `${rescued} rescued`]
    .filter(Boolean)
    // Each number stays on one line with what it counts
    .map((t) => ', ' + String(t).replace(' ', '\u00a0'))
    .join('');
/** An officer's tab: who they are and how they came out. */
const officer = (o: Officer, i: number, d: Deeds) =>
  `${portrait(profile(o.id), BANDS[i], 64)}<span class="${o.hp > 0 ? '' : 'out'}"><b>${esc(profile(o.id).name)}</b><small>${o.hp <= 0 ? 'Down' : o.hp < o.max ? 'Wounded' : 'Unhurt'}${did(d)}</small></span>`;
/** What an officer took along. */
function carried(l: Loadout) {
  const line = (id: Parameters<typeof gearIcon>[0], name: string, text: string) =>
    `<li>${gearIcon(id, 36)}<span><b>${name}</b><small>${text}</small></span></li>`;
  return `<ul class="took">${line(l.weapon, WEAPON[l.weapon].name, WEAPON_TEXT[l.weapon])}${l.ammo ? line(l.ammo, AMMO[l.ammo].name, AMMO[l.ammo].text) : ''}${l.armour === 'none' ? '' : line(l.armour, ARMOUR[l.armour].name, ARMOUR_TEXT[l.armour])}${[
    ...new Set(l.items),
  ]
    .map((id) => {
      const n = l.items.filter((q) => q === id).length * ITEMS[id].each;
      return line(id, ITEMS[id].name + (n > 1 ? ` <em>×${n}</em>` : ''), ITEMS[id].text);
    })
    .join('')}${M.LENDS.map((id) => line(id, ITEMS[id].name, 'On loan for this mission.')).join('')}</ul>`;
}
export async function debrief() {
  if (M.DRILL) return endLesson();
  await refreshStanding();
  // A mission of a run: what it has done to the run
  const job = ui.view.setup.run ? await ask({ type: 'run' }) : null,
    run = job?.run;
  const r = ui.view.result!,
    won = ui.view.over === 'won',
    { dead, down } = r,
    el = $('end'),
    { quiet, people } = D.ending;
  showScreen('end');
  Sound.scene(true, false);
  Sound.setMusic('theme');
  const out = cap(people) + ' ' + D.ending.verb + ' out.';
  const line = !won
    ? r.why + '. ' + D.ending.lost
    : dead
      ? `${quiet} ${dead === 1 ? 'One' : dead} of ${people} did not make it.`
      : r.killsBad
        ? out + ' There will be questions about the shooting.'
        : down
          ? out + ' ' + (down === 1 ? 'One officer leaves' : down + ' officers leave') + ' on a stretcher.'
          : r.killsOk
            ? out.replace('.', ', and every officer walks away.')
            : out + ' Nobody died tonight.';
  const best = ui.won?.before.progress.done[ui.view.map],
    fresh = ui.won ? ui.won.after.unlocked.filter((id) => !ui.won!.before.unlocked.includes(id)) : [],
    opened = ui.won ? ui.won.after.open.filter((id) => !ui.won!.before.open.includes(id)) : [],
    next = job ? undefined : standing.open[standing.open.indexOf(ui.view.map) + 1],
    lost = ui.view.officers.filter((o) => o.hp <= 0).map((o) => profile(o.id).name),
    hurt = run && !run.over ? run.officers.filter((o) => o.wounded).map((o) => runProfile(run.face, o.n).name) : [],
    news = [
      ...(hurt.length ? [['Wounded', hurt.join(' and ')]] : []),
      ...(run && !run.over && lost.length ? [['Out of the run', lost.join(' and ')]] : []),
      ...(run ? [[run.over ? 'The run is over' : 'The run', tally(run)]] : []),
      ...(fresh.length ? [['Unlocked', gearNames(fresh)]] : []),
      ...opened.map((id) => ['Mission open', titleOf(id)!]),
    ],
    record = job
      ? recordLine(job.record)
      : !best
        ? ''
        : r.total > best.score
          ? `New best score, up from ${best.score}.`
          : `Your best score: ${best.score}.`,
    gear = gearOf(ui.view.setup);
  const views: View[] = [
    {
      id: 'score',
      name: 'Score',
      html: `<div><div class="grade ${won ? '' : 'lost'}" role="img" aria-label="Grade ${r.grade}">${r.grade}</div><p class="say">${line}</p>${news.length ? `<ul class="news">${news.map(([what, which]) => `<li><small>${what}</small><b>${esc(which)}</b></li>`).join('')}</ul>` : ''}</div>
      <div><dl>${r.rows.map(([t, n, points]) => `<dt>${t}</dt><dd>${n}</dd><dd class="pts">${points > 0 ? '+' + points : points || ''}</dd>`).join('')}<dt class="sum">Score</dt><dd class="sum">${r.total}</dd><dd class="sum"></dd></dl>
      <p class="kitnote"><span>${secs({ turn: ui.view.turn, t: 0 })}, after ${ui.view.turn - 1} turns.</span>${record && `<b>${record}</b>`}</p></div>`,
    },
    {
      id: 'team',
      name: 'Team',
      html: tabs(
        'Officer',
        ui.view.officers.map((o, i) => ({ id: o.id, name: officer(o, i, r.deeds[i]), html: carried(gear[i]) })),
        'officers',
        'kit',
      ),
    },
    {
      id: 'truth',
      name: 'What happened',
      html: `<ul class="truth">${r.truth
        .filter((e) => e.type !== 'aside')
        .map(
          (e) =>
            `<li class="${e.seen ? '' : 'v-sus'}"><time>${secs(e)}${e.seen ? '' : ', out of sight'}</time>${e.seen ? `<span>${esc(e.text)}</span>` : `<b>${esc(e.text)}</b>`}</li>`,
        )
        .join('')}</ul>`,
    },
  ];
  el.innerHTML =
    D.picture(false) +
    `<div class="in"><h1>${won ? D.ending.won : 'Mission failed'}</h1><div class="sheet">${tabs('Debrief', views)}</div>
    <div class="btns">${
      job
        ? `<button class="alt" data-e="home">Main menu</button>${run && !run.over ? '<button class="big" data-e="job">Continue the run</button>' : '<button class="big" data-e="newrun">New run</button>'}`
        : `<button class="alt" data-e="all">All missions</button><button class="alt" data-e="brief">Briefing</button><button class="alt" data-e="same">Same positions</button>${won && next ? `<button class="alt" data-e="new">New attempt</button><button class="big" data-e="next">Next: ${esc(titleOf(next)!)}</button>` : `<button class="big" data-e="new">New attempt</button>`}`
    }</div></div>`;
}
$('end').addEventListener('keydown', tabKey);
$('end').addEventListener('click', (ev) => {
  const b = button(ev),
    e = b?.dataset.e;
  if (b?.role === 'tab') openTab(b);
  if (!e) return;
  if (e === 'new') start({ type: 'new', map: ui.view.map, setup: ui.view.setup });
  if (e === 'same') start({ type: 'again' });
  if (e === 'brief' || e === 'next') {
    store.set('map', e === 'next' ? standing.open[standing.open.indexOf(ui.view.map) + 1] : ui.view.map);
    briefing();
  }
  if (e === 'all') missionSelect();
  if (e === 'home') homeScreen();
  if (e === 'job') jobScreen();
  if (e === 'newrun') newRun();
});
