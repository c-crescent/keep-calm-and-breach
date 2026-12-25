import * as Sound from './sound.ts';
import { briefing } from './briefing.ts';
import { $, button, esc } from './dom.ts';
import { start } from './missions.ts';
import { D } from './story.ts';
import { cap, secs } from './radio.ts';
import { ui } from './state.ts';

// ---- Debrief, after it
export function debrief() {
  const r = ui.view.result!,
    won = ui.view.over === 'won',
    { dead, down } = r,
    el = $('end'),
    { quiet, people } = D.ending;
  $('game').hidden = true;
  el.hidden = false;
  Sound.scene(true, false);
  Sound.play(won ? 'good' : 'bad', { dry: true });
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
  el.innerHTML =
    D.picture(false) +
    `<div class="in"><div><h1>${won ? D.ending.won : 'Mission failed'}</h1><p class="say">${line}</p><div class="grade ${won ? '' : 'lost'}" style="margin-top:30px" aria-label="Grade ${r.grade}">${r.grade}</div></div><div class="sheet"><h2>Debrief</h2><dl>${r.rows.map(([t, n, each]) => `<dt>${t}</dt><dd>${n}</dd><dd class="pts">${each && n ? each * n : ''}</dd>`).join('')}<dt><b>Score</b></dt><dd>${r.total}</dd><dd></dd></dl><p class="kitnote">${secs({ turn: ui.view.turn, t: 0 })}, after ${ui.view.turn - 1} turns.</p><div class="btns" style="margin:0"><button class="big" data-e="new" style="flex:1 0 100%">New attempt</button><button class="alt" data-e="same">Same positions</button><button class="alt" data-e="truth">What really happened</button><button class="alt" data-e="brief">Briefing</button></div><ul id="truth" hidden style="display:grid;gap:6px;max-height:300px;overflow:auto"></ul></div></div>`;
}
$('end').addEventListener('click', (ev) => {
  const e = button(ev)?.dataset.e;
  if (!e) return;
  if (e === 'new') start({ type: 'new', map: ui.view.map, setup: ui.view.setup });
  if (e === 'same') start({ type: 'again' });
  if (e === 'brief') briefing();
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
