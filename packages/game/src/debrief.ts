import * as Sound from './sound.ts';
import { briefing } from './briefing.ts';
import { $, button, esc, store, tabKey } from './dom.ts';
import { start } from './missions.ts';
import { portrait } from './portrait.ts';
import { showScreen } from './screens.ts';
import { missionSelect } from './select.ts';
import { profile } from './squad.ts';
import { D } from './story.ts';
import { BANDS } from './team.ts';
import { gearNames, refreshStanding, standing, titleOf } from './unlocks.ts';
import { cap, secs } from './radio.ts';
import { ui } from './state.ts';

// ---- Debrief, after it
/** One view of the debrief, with a tab of its own. */
interface View {
  id: 'score' | 'team' | 'news' | 'truth';
  name: string;
  html: string;
}
/** The views take turns, so that the screen always fits the window. Only an open view that is too long scrolls. */
const tabs = (views: View[]) =>
  `<div class="kinds" role="tablist" aria-label="Debrief">${views.map((v, i) => `<button role="tab" id="tab-${v.id}" data-view="${v.id}" class="${i ? '' : 'on'}" aria-selected="${!i}" aria-controls="view-${v.id}" tabindex="${i ? -1 : 0}">${v.name}</button>`).join('')}</div>
  ${views.map((v, i) => `<div class="view" role="tabpanel" id="view-${v.id}" tabindex="0" aria-labelledby="tab-${v.id}" ${i ? 'hidden' : ''}>${v.html}</div>`).join('')}`;
function openView(id: string) {
  for (const b of $('end').querySelectorAll<HTMLElement>('[role=tab]')) {
    const on = b.dataset.view === id;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
    $('view-' + b.dataset.view).hidden = !on;
    if (on) b.focus({ preventScroll: true });
  }
}
export async function debrief() {
  await refreshStanding();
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
    next = standing.open[standing.open.indexOf(ui.view.map) + 1],
    news = [
      ...(fresh.length ? [['Unlocked', gearNames(fresh)]] : []),
      ...opened.map((id) => ['Mission open', titleOf(id)!]),
    ],
    record = !best
      ? ''
      : r.total > best.score
        ? `New best score, up from ${best.score}.`
        : `Your best score: ${best.score}.`;
  const views: View[] = [
    {
      id: 'score',
      name: 'Score',
      html: `<div><div class="grade ${won ? '' : 'lost'}" role="img" aria-label="Grade ${r.grade}">${r.grade}</div><p class="say">${line}</p></div>
      <div><dl>${r.rows.map(([t, n, points]) => `<dt>${t}</dt><dd>${n}</dd><dd class="pts">${points > 0 ? '+' + points : points || ''}</dd>`).join('')}<dt class="sum">Score</dt><dd class="sum">${r.total}</dd><dd class="sum"></dd></dl>
      <p class="kitnote"><span>${secs({ turn: ui.view.turn, t: 0 })}, after ${ui.view.turn - 1} turns.</span>${record && `<b>${record}</b>`}</p></div>`,
    },
    {
      id: 'team',
      name: 'Team',
      html: `<ul class="faces">${ui.view.officers.map((o, i) => `<li class="${o.hp > 0 ? '' : 'out'}">${portrait(profile(o.id), BANDS[i], 64)}<b>${esc(profile(o.id).name)}</b><small>${o.hp <= 0 ? 'Down' : o.hp < o.max ? 'Wounded' : 'Unhurt'}</small></li>`).join('')}</ul>`,
    },
    ...(news.length
      ? [
          {
            id: 'news' as const,
            name: 'Unlocked',
            html: `<ul class="news">${news.map(([what, which]) => `<li><small>${what}</small><b>${esc(which)}</b></li>`).join('')}</ul>`,
          },
        ]
      : []),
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
    `<div class="in"><h1>${won ? D.ending.won : 'Mission failed'}</h1><div class="sheet">${tabs(views)}</div>
    <div class="btns">${won && next ? `<button class="big" data-e="next">Next: ${esc(titleOf(next)!)}</button><button class="alt" data-e="new">New attempt</button>` : `<button class="big" data-e="new">New attempt</button>`}<button class="alt" data-e="same">Same positions</button><button class="alt" data-e="brief">Briefing</button><button class="alt" data-e="all">All missions</button></div></div>`;
}
$('end').addEventListener('keydown', tabKey);
$('end').addEventListener('click', (ev) => {
  const { e, view } = button(ev)?.dataset || {};
  if (view) openView(view);
  if (!e) return;
  if (e === 'new') start({ type: 'new', map: ui.view.map, setup: ui.view.setup });
  if (e === 'same') start({ type: 'again' });
  if (e === 'brief' || e === 'next') {
    store.set('map', e === 'next' ? standing.open[standing.open.indexOf(ui.view.map) + 1] : ui.view.map);
    briefing();
  }
  if (e === 'all') missionSelect();
});
