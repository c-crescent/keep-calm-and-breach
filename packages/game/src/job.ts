/* One Last Job: the screen between the missions of a run, and the way into the next one. */
import * as Sound from './sound.ts';
import { briefing } from './briefing.ts';
import { ask } from './connection.ts';
import { $, button, esc } from './dom.ts';
import { runProfile } from './faces.ts';
import { homeScreen } from './home.ts';
import { maps, openMap } from './maps/index.ts';
import { load } from './missions.ts';
import { portrait } from './portrait.ts';
import { times } from './roster.ts';
import { showScreen } from './screens.ts';
import { BANDS, NO_BAND, PLACES } from './squad.ts';
import { D } from './story.ts';
import { titleOf } from './unlocks.ts';
import type { RunBest, RunInfo } from '@kcb/rules';

/** Whether the player has pressed Abandon this run once. */
let ending = false;
let run: RunInfo | null = null,
  record: RunBest = { missions: 0, score: 0 };

export const recordLine = (best: RunBest) =>
  best.missions ? `Your best run: ${times(best.missions, 'mission')}, ${best.score} points.` : '';
/** How far a run got. */
export const tally = (r: Pick<RunInfo, 'cleared' | 'score'>) =>
  `${times(r.cleared, 'mission')} completed, ${r.score} points`;

const face = (r: RunInfo, n: number, place: number) => {
  const p = runProfile(r.face, n);
  return `<span class="${place < 0 ? 'out' : ''}">${portrait(p, BANDS[place] || NO_BAND, 72)}<b>${esc(p.name)}</b><small>${place < 0 ? 'Down' : PLACES[place]}</small></span>`;
};
const team = (r: RunInfo) =>
  `<div class="faces">${r.officers.map((o, i) => face(r, o.n, i)).join('')}${r.fallen.map((n) => face(r, n, -1)).join('')}</div>`;

/** What there is to say and do, for how the run stands. */
function state(): string {
  if (!run)
    return `<ul class="terms"><li>You start with five officers and basic equipment.</li><li>Whoever goes down is out for the rest of the run.</li><li>A failed mission ends the run.</li><li>Leaving a mission pauses the run. It saves itself, so you go on from the same turn. Nothing in a run touches your career.</li></ul>
      <div class="btns"><button class="big" data-j="new">Start a run</button></div>`;
  if (run.over)
    return `<h2>The run is over</h2><p class="say">${esc(run.over.why)}, at ${esc(titleOf(run.over.map) || 'the last mission')}.</p><p>${tally(run)}.</p>
      <div class="btns"><button class="big" data-j="new">Start a new run</button></div>`;
  const { map, hard, turn, last, cleared } = run,
    { story } = maps.find((m) => m.data.id === map)!;
  return `<h2>Mission ${cleared + 1}: ${esc(story.title)}</h2><p>${esc(story.place)}.${hard ? ' More armed than usual, and more of them in armour.' : ''}</p>
    <p class="record">${cleared ? `${tally(run)}.` : 'Nothing completed yet.'}${last?.down.length ? ` ${esc(last.down.map((n) => runProfile(run!.face, n).name).join(' and '))} did not come back from the last one.` : ''}</p>
    <div class="btns"><button class="big" data-j="go">${turn === null ? 'To the briefing' : `Continue the mission, turn ${turn}`}</button><button class="alt" data-j="end">${ending ? 'Press again to abandon the run' : 'Abandon this run'}</button></div>`;
}
function paint() {
  $('run').querySelector('.state')!.innerHTML = state();
  $('run').querySelector<HTMLElement>('.sheet')!.hidden = !run;
  $('run').querySelector('.sheet')!.innerHTML = run
    ? `<section><h2>${run.over ? 'The team' : `Your team, ${run.officers.length} standing`}</h2>${team(run)}</section>`
    : '';
}
export async function jobScreen() {
  const answer = await ask({ type: 'run' });
  run = answer.run;
  record = answer.record;
  ending = false;
  openMap(run?.map ?? '');
  Sound.setMusic('theme');
  Sound.weather(D.weather);
  $('run').innerHTML =
    D.picture(true) +
    `<div class="in"><div><button class="back" data-j="home">Main menu</button><h1>One Last Job</h1><p class="sub">One team, one mission after another, for as long as it lasts.</p><div class="state"></div><p class="record">${recordLine(record)}</p></div><div class="sheet"></div></div>`;
  paint();
  showScreen('run');
}
export async function newRun() {
  await ask({ type: 'run-new' });
  await jobScreen();
}
$('run').addEventListener('click', async (ev) => {
  const what = button(ev)?.dataset.j;
  if (!what) return;
  Sound.start();
  if (what === 'home') return homeScreen();
  if (what === 'new') return newRun();
  if (what === 'go') return run!.turn === null ? briefing(run!) : load({ type: 'run-load' });
  if (what === 'end') {
    if (ending) {
      await ask({ type: 'run-quit' });
      return jobScreen();
    }
    ending = true;
    paint();
    $('run').querySelector<HTMLElement>('[data-j="end"]')!.focus({ preventScroll: true });
  }
});
