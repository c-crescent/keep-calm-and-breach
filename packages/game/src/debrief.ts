import * as Sound from './sound.ts';
import { briefing } from './briefing.ts';
import { $, button, esc, store } from './dom.ts';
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
      ...(best && r.total > best.score ? [['New best score', `${r.total}, up from ${best.score}`]] : []),
      ...(best && r.total <= best.score ? [['Your best score', String(best.score)]] : []),
    ];
  el.innerHTML =
    D.picture(false) +
    `<div class="in"><div><h1>${won ? D.ending.won : 'Mission failed'}</h1><p class="say">${line}</p><div class="grade ${won ? '' : 'lost'}" style="margin-top:30px" aria-label="Grade ${r.grade}">${r.grade}</div><ul class="faces">${ui.view.officers.map((o, i) => `<li class="${o.hp > 0 ? '' : 'out'}">${portrait(profile(o.id), BANDS[i], 64)}<b>${esc(profile(o.id).name)}</b><small>${o.hp <= 0 ? 'Down' : o.hp < o.max ? 'Wounded' : 'Unhurt'}</small></li>`).join('')}</ul></div><div class="sheet">${news.length ? `<ul class="news">${news.map(([what, which]) => `<li><small>${what}</small><b>${esc(which)}</b></li>`).join('')}</ul>` : ''}<h2>Debrief</h2><dl>${r.rows.map(([t, n, points]) => `<dt>${t}</dt><dd>${n}</dd><dd class="pts">${points > 0 ? '+' + points : points || ''}</dd>`).join('')}<dt><b>Score</b></dt><dd>${r.total}</dd><dd></dd></dl><p class="kitnote">${secs({ turn: ui.view.turn, t: 0 })}, after ${ui.view.turn - 1} turns.</p><div class="btns" style="margin:0">${won && next ? `<button class="big" data-e="next" style="flex:1 0 100%">Next: ${esc(titleOf(next)!)}</button><button class="alt" data-e="new">New attempt</button>` : `<button class="big" data-e="new" style="flex:1 0 100%">New attempt</button>`}<button class="alt" data-e="same">Same positions</button><button class="alt" data-e="truth">What really happened</button><button class="alt" data-e="brief">Briefing</button><button class="alt" data-e="all">All missions</button></div><ul id="truth" hidden style="display:grid;gap:6px;max-height:300px;overflow:auto"></ul></div></div>`;
}
$('end').addEventListener('click', (ev) => {
  const e = button(ev)?.dataset.e;
  if (!e) return;
  if (e === 'new') start({ type: 'new', map: ui.view.map, setup: ui.view.setup });
  if (e === 'same') start({ type: 'again' });
  if (e === 'brief' || e === 'next') {
    store.set('map', e === 'next' ? standing.open[standing.open.indexOf(ui.view.map) + 1] : ui.view.map);
    briefing();
  }
  if (e === 'all') missionSelect();
  if (e === 'truth') {
    const t = $('truth');
    t.hidden = !t.hidden;
    t.innerHTML = ui.view
      .result!.truth.filter((e) => e.type !== 'aside')
      .map(
        (e) =>
          `<li class="${e.seen ? '' : 'v-sus'}"><time style="color:var(--dim);font-size:13px">${secs(e)}${e.seen ? '' : ', out of sight'}</time><br>${e.seen ? esc(e.text) : `<b style="font-weight:500">${esc(e.text)}</b>`}</li>`,
      )
      .join('');
  }
});
