/* One Last Job: the screen between the missions of a run, and the way into the next one. */
import * as Sound from './sound.ts';
import { briefing } from './briefing.ts';
import { ask } from './connection.ts';
import { $, button, esc } from './dom.ts';
import { gearIcon } from './gear-icons.ts';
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
import {
  CREW,
  gearName,
  NEW_GEAR,
  TEAM,
  type Ease,
  type Reward,
  type RunBest,
  type RunInfo,
  type ToHost,
} from '@kcb/rules';

/** Whether the player has pressed Abandon this run once. */
let ending = false;
let run: RunInfo | null = null,
  record: RunBest = { missions: 0, score: 0 };

export const recordLine = (best: RunBest) =>
  best.missions ? `Your best run: ${times(best.missions, 'mission')}, ${best.score} points.` : '';
/** How far a run got. */
export const tally = (r: Pick<RunInfo, 'cleared' | 'score'>) =>
  `${times(r.cleared, 'mission')} completed, ${r.score} points`;

const name = (r: RunInfo, n: number) => runProfile(r.face, n).name;
const face = (r: RunInfo, n: number, place: number) => {
  const p = runProfile(r.face, n),
    down = r.fallen.includes(n);
  return `<span class="${down ? 'out' : ''}">${portrait(p, BANDS[place] || NO_BAND, 72)}<b>${esc(p.name)}</b><small>${down ? 'Down' : PLACES[place] || 'In reserve'}</small></span>`;
};
const faces = (r: RunInfo, who: number[]) =>
  `<div class="faces">${who.map((n) => face(r, n, r.crew.indexOf(n))).join('')}</div>`;

export function easeName({ what, strong }: Ease) {
  if (what === 'suspects') return `${strong ? 'Four' : 'Two'} fewer armed`;
  if (what === 'armour') return strong ? 'No armour, except on the leader' : 'Less armour';
  return strong ? 'No traps, and no locks but on steel doors' : 'No traps';
}
function reward(r: RunInfo, q: Reward, pick: number) {
  const [title, about] =
    q.kind === 'recruit'
      ? [
          `New officer: ${name(r, q.n)}`,
          (q.piece
            ? `Arrives unhurt and brings something new: ${gearName(q.piece).toLowerCase()}.`
            : 'Arrives unhurt, with basic equipment.') + (r.crew.length < CREW ? '' : ' Waits in reserve.'),
        ]
      : q.kind === 'gear'
        ? [q.pieces.map(gearName).join(', '), 'Equipment for the rest of the run. Each piece is for one officer.']
        : [easeName(q.ease), 'On the next mission only.'];
  const kind = { recruit: 'Recruit', gear: 'Equipment', ease: 'An easier mission' }[q.kind];
  return `<button class="mode" data-j="reward" data-pick="${pick}"><small>${kind}</small><b>${esc(title)}</b><span>${esc(about)}</span></button>`;
}
function mapChoice(r: RunInfo, id: string) {
  const { data, story } = maps.find((m) => m.data.id === id)!,
    fewer = r.ease?.what === 'suspects' ? (r.ease.strong ? 4 : 2) : 0,
    [least, most] = data.SPAWNS.count.map((n) => Math.max(2, n + r.hard - fewer)),
    on = id === r.map;
  return `<button class="mode ${on ? 'next' : ''}" data-j="map" data-map="${id}" aria-pressed="${on}"><b>${esc(story.title)}</b><span>${esc(story.place)}</span><small>${least === most ? least : `${least} to ${most}`} armed</small></button>`;
}

/** What there is to say and do, for how the run stands. */
function state(): string {
  if (!run)
    return `<ul class="terms"><li>You start with five officers and basic equipment.</li><li>After each mission you choose a reward: a new officer, equipment or an easier mission.</li><li>Whoever goes down is out for the rest of the run. A wound lasts until its officer sits out a mission.</li><li>A failed mission ends the run.</li><li>Leaving a mission pauses the run. It saves itself, so you go on from the same turn. Nothing in a run touches your career.</li></ul>
      <div class="btns"><button class="big" data-j="new">Start a run</button></div>`;
  if (run.over)
    return `<h2>The run is over</h2><p class="say">${esc(run.over.why)}, at ${esc(titleOf(run.over.map) || 'the last mission')}.</p><p>${tally(run)}.</p>
      <div class="btns"><button class="big" data-j="new">Start a new run</button></div>`;
  const { hard, turn, last, cleared, rewards, ease } = run,
    end = `<button class="alt" data-j="end">${ending ? 'Press again to abandon the run' : 'Abandon this run'}</button>`,
    sofar = `<p class="record">${cleared ? `${tally(run)}.` : 'Nothing completed yet.'}${last?.down.length ? ` ${esc(last.down.map((n) => name(run!, n)).join(' and '))} did not come back from the last one.` : ''}</p>`;
  if (turn !== null)
    return `<h2>Mission ${cleared + 1}: ${esc(titleOf(run.map) || '')}</h2>${sofar}
      <div class="btns"><button class="big" data-j="go">Continue the mission, turn ${turn}</button>${end}</div>`;
  if (rewards)
    return `<h2>Choose your reward</h2>${sofar}${last?.grade === 'A' || last?.grade === 'B' ? `<p>Grade ${last.grade} earned you better ones.</p>` : ''}
      <div class="modes">${rewards.map((q, i) => reward(run!, q, i)).join('')}</div><div class="btns">${end}</div>`;
  return `<h2>Mission ${cleared + 1}: choose where</h2>${sofar}
    <div class="modes">${run.offer.map((id) => mapChoice(run!, id)).join('')}</div>
    ${hard ? '<p>More armed than usual, and more of them in armour.</p>' : ''}${ease ? `<p>Your reward: ${easeName(ease).toLowerCase()}.</p>` : ''}
    <div class="btns"><button class="big" data-j="go">To the briefing</button>${end}</div>`;
}
/** The team, and between missions who of it goes. */
function sheet(r: RunInfo): string {
  if (r.over) return `<section><h2>The team</h2>${faces(r, [...r.officers.map((o) => o.n), ...r.fallen])}</section>`;
  const between = r.turn === null && !r.rewards,
    kits = r.stock.firstaid || 0,
    stock = NEW_GEAR.filter((id) => r.stock[id]);
  const row = ({ n, wounded }: RunInfo['officers'][number]) => {
    const p = runProfile(r.face, n),
      place = r.crew.indexOf(n),
      // Somebody has to go, and no more than five can
      stuck = place < 0 ? r.crew.length >= CREW : r.crew.length < 2;
    return `<li>${portrait(p, BANDS[place] || NO_BAND, 42)}<span><b>${esc(p.name)}</b><small>${PLACES[place] || 'Stays back'}${wounded ? ' · <i>Wounded</i>' : ''}</small></span>${between ? `<span class="do"><button class="alt" data-j="squad" data-n="${n}" aria-label="${place < 0 ? 'Send' : 'Leave behind'} ${esc(p.name)}" ${stuck ? 'aria-disabled="true"' : ''}>${place < 0 ? 'Send' : 'Stay back'}</button>${wounded && kits ? `<button class="alt" data-j="aid" data-n="${n}">Use first aid kit</button>` : ''}</span>` : ''}</li>`;
  };
  return `<section><h2>Your team, ${r.officers.length} of ${TEAM}</h2><p class="kitnote">Up to five go. A wounded officer takes one hit less, and heals by sitting out a mission.</p><ul class="team">${r.officers.map(row).join('')}</ul></section>
    <section><h2>Found equipment</h2>${stock.length ? `<ul class="found">${stock.map((id) => `<li>${gearIcon(id === 'ammo' ? 'pierce' : id, 24)}${esc(gearName(id))}${r.stock[id]! > 1 ? ` ×${r.stock[id]}` : ''}</li>`).join('')}</ul>` : '<p class="kitnote">Nothing yet. You have the basic equipment.</p>'}</section>
    ${r.fallen.length ? `<section><h2>Lost</h2>${faces(r, r.fallen)}</section>` : ''}`;
}
function paint() {
  $('run').querySelector('.state')!.innerHTML = state();
  $('run').querySelector<HTMLElement>('.sheet')!.hidden = !run;
  $('run').querySelector('.sheet')!.innerHTML = run ? sheet(run) : '';
}
/** Tells the host of a choice, and shows how the run stands then. */
async function choose(
  message: Extract<ToHost, { type: 'run-reward' | 'run-map' | 'run-aid' | 'run-squad' }>,
  focus: string,
) {
  run = (await ask(message)).run;
  ending = false;
  openMap(run?.map ?? '');
  paint();
  $('run').querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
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
  const d = button(ev)?.dataset,
    what = d?.j;
  if (!d || !what) return;
  Sound.start();
  const n = +(d.n || 0);
  if (what === 'reward') return choose({ type: 'run-reward', pick: +d.pick! }, '[data-j="map"]');
  if (what === 'map') return choose({ type: 'run-map', map: d.map! }, `[data-map="${d.map}"]`);
  if (what === 'aid') return choose({ type: 'run-aid', officer: n }, `[data-n="${n}"]`);
  if (what === 'squad') {
    const crew = run!.crew.includes(n) ? run!.crew.filter((q) => q !== n) : [...run!.crew, n];
    return choose({ type: 'run-squad', crew }, `[data-n="${n}"]`);
  }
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
