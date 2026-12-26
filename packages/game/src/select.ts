/* The first screen: the missions of your career in order, your roster, and your progress. */
import * as Sound from './sound.ts';
import { gradeOf, type Slot } from '@kcb/rules';
import { briefing } from './briefing.ts';
import { careerScreen } from './career.ts';
import { icon } from './conditions.ts';
import { ask } from './connection.ts';
import { $, TITLE, button, esc, store } from './dom.ts';
import { CREDIT } from './gear-icons.ts';
import { maps, openMap } from './maps/index.ts';
import { lessonRow, lessonSeen, startLesson } from './lesson.ts';
import { load } from './missions.ts';
import { portrait } from './portrait.ts';
import { exportFile, importFile } from './progress-file.ts';
import { showScreen } from './screens.ts';
import { setup } from './roster.ts';
import { BANDS, squad } from './squad.ts';
import { D } from './story.ts';
import { teamScreen } from './team.ts';
import { gearNames, givenBy, nextUp, refreshStanding, standing, titleOf } from './unlocks.ts';

const LOCK = 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3';
/** The mission whose place shows behind the list. */
let shown = '';
/** What the last export or import came to. */
let word = '';

function scenery(map: string) {
  if (shown === map && $('missions').querySelector('.art')) return;
  shown = map;
  openMap(map);
  Sound.weather(D.weather);
  $('missions').querySelector('.art')?.remove();
  $('missions').insertAdjacentHTML('afterbegin', D.picture(true));
}
const row = (id: string, i: number, next: string) => {
  const { story } = maps.find((m) => m.data.id === id)!,
    best = standing.progress.done[id],
    open = standing.open.includes(id),
    gear = gearNames(givenBy(id)),
    before = titleOf(standing.open.at(-1)!);
  return `<li><button class="job ${id === next ? 'next' : ''}" data-map="${id}" ${open ? '' : 'disabled'}><span class="no">${i + 1}</span><span class="what"><b>${esc(story.title)}</b><small>${open ? esc(story.place) : i === standing.open.length ? 'Complete ' + esc(before![0].toLowerCase() + before!.slice(1)) + ' to open' : 'Locked'}</small></span><span class="gift ${best ? 'got' : ''}">${gear ? `<small>${best ? 'Unlocked' : 'Unlocks'}</small>${gear}` : ''}</span><span class="best">${best ? `<b aria-label="Best grade ${gradeOf(best.score)}">${gradeOf(best.score)}</b><small>${best.score} points</small>` : open ? '<small>Not completed</small>' : icon(LOCK, 22)}</span></button></li>`;
};
export async function missionSelect() {
  const [{ saves }] = await Promise.all([ask({ type: 'saves' }), refreshStanding()]);
  const el = $('missions'),
    order = maps.map((m) => m.data.id),
    next = nextUp(),
    done = order.filter((id) => standing.progress.done[id]).length,
    more = saves
      .filter((q) => titleOf(q.map) && (q.slot === 'slot' || !q.over))
      .map((q) => [q.slot, q.slot === 'auto' ? 'Continue' : 'Load save', titleOf(q.map) + ', turn ' + q.turn]);
  // Whoever has never played is pointed to the introduction, until they have played or skipped it
  const fresh = !done && !more.length && !lessonSeen();
  Sound.setMusic('theme');
  shown = '';
  el.innerHTML = `<div class="in"><div><h1>${TITLE}</h1><p class="sub">${done ? `Your career: ${done} of ${order.length} missions completed.` : 'Each mission you complete opens the next one.'}</p>
    ${lessonRow(fresh)}
    <ol class="jobs">${order.map((id, i) => row(id, i, fresh ? '' : next)).join('')}</ol></div>
    <div class="sheet">${more.length ? `<section><h2>Saved missions</h2><div class="saved">${more.map(([slot, t, where]) => `<button class="alt" data-load="${slot}">${t}<small>${esc(where)}</small></button>`).join('')}</div></section>` : ''}
    <section><h2>Your team</h2><div class="faces">${setup.crew.map((n, i) => `<span>${portrait(squad[n], BANDS[i], 72)}<b>${esc(squad[n].name)}</b></span>`).join('')}</div><div class="btns"><button class="alt" data-team="1">Roster</button><button class="alt" data-career="1">Career stats</button></div></section>
    <section><h2>Progress</h2><p class="kitnote">Your career is kept in this browser. Save it to a file to move it to another one.</p><div class="btns"><button class="alt" data-export="1">Save to a file</button><button class="alt" data-import="1">Load from a file</button></div><p class="kitnote" id="word" aria-live="polite">${esc(word)}</p></section>
    <div><div class="btns"><button class="alt" data-panel="toggle">Settings</button><button class="alt" data-panel="rules">Rules</button></div><p class="credit">Some equipment icons by ${CREDIT.artists.slice(0, -1).join(', ')} and ${CREDIT.artists.at(-1)}, from <a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a>, under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>. All are recoloured, and ${CREDIT.changed} ${CREDIT.changed === 1 ? 'has' : 'have'} a changed shape.</p></div></div></div>`;
  word = '';
  scenery(next);
  showScreen('missions');
}
const point = (ev: Event) => {
  const map = (ev.target as Element).closest<HTMLButtonElement>('.job:not(:disabled)')?.dataset.map;
  if (map) scenery(map);
};
$('missions').addEventListener('pointerover', point);
$('missions').addEventListener('focusin', point);
$('missions').addEventListener('click', async (ev) => {
  const b = button(ev);
  if (!b) return;
  Sound.start();
  const d = b.dataset,
    tell = (text: string) => {
      $('word').textContent = text;
    };
  if (d.map) {
    store.set('map', d.map);
    return briefing();
  }
  if (d.lesson) return startLesson();
  if (d.load) return load(d.load as Slot);
  if (d.team) return teamScreen();
  if (d.career) return careerScreen();
  if (d.export) {
    exportFile();
    return tell('Saved. Missions under way are not in the file.');
  }
  if (d.import) {
    try {
      if (!(await importFile())) return;
      word = 'Loaded. Your best scores from both are kept.';
    } catch (e) {
      return tell((e as Error).message + '.');
    }
    await missionSelect();
    $('missions').querySelector<HTMLElement>('[data-import]')!.focus({ preventScroll: true });
  }
});
