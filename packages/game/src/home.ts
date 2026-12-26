/* The main menu: the ways to play, the settings, and the file that holds your progress. */
import * as Sound from './sound.ts';
import { ask } from './connection.ts';
import { $, TITLE, button, esc } from './dom.ts';
import { CREDIT } from './gear-icons.ts';
import { jobScreen, recordLine } from './job.ts';
import { lessonRow, lessonSeen, startLesson } from './lesson.ts';
import { maps, openMap } from './maps/index.ts';
import { exportFile, importFile } from './progress-file.ts';
import { showScreen } from './screens.ts';
import { missionSelect } from './select.ts';
import { D } from './story.ts';
import { nextUp, refreshStanding, standing } from './unlocks.ts';

/** What the last export or import came to. */
let word = '';

const mode = (id: string, name: string, about: string, state: string, next: boolean) =>
  `<button class="mode ${next ? 'next' : ''}" data-mode-to="${id}"><b>${name}</b><span>${about}</span><small>${esc(state)}</small></button>`;

export async function homeScreen() {
  const [{ run, record }, { saves }] = await Promise.all([
    ask({ type: 'run' }),
    ask({ type: 'saves' }),
    refreshStanding(),
  ]);
  const done = maps.filter((m) => standing.progress.done[m.data.id]).length,
    going = run && !run.over,
    // Whoever has never played is pointed to the introduction, until they have played or skipped it
    fresh = !done && !saves.length && !run && !lessonSeen();
  openMap(nextUp());
  Sound.setMusic('theme');
  Sound.weather(D.weather);
  $('home').innerHTML =
    D.picture(true) +
    `<div class="in"><div><h1>${TITLE}</h1><p class="sub">Arrest the suspects, protect the hostages and get everyone out.</p>
    ${lessonRow(fresh)}
    <div class="modes">${mode('career', 'Career', 'Missions that open one after another, with a roster of your own.', done ? `${done} of ${maps.length} missions completed` : 'Not started', !fresh && !going)}${mode('job', 'One Last Job', 'An endless run with one team. Whoever goes down is out.', going ? `Run under way, mission ${run.cleared + 1}` : recordLine(record) || 'Not played yet', !fresh && !!going)}</div></div>
    <div class="sheet"><div class="btns"><button class="alt" data-panel="toggle">Settings</button><button class="alt" data-panel="rules">Rules</button></div>
    <section><h2>Progress</h2><p class="kitnote">Your career and your best run are kept in this browser. Save them to a file to move them to another one.</p><div class="btns"><button class="alt" data-export="1">Save to a file</button><button class="alt" data-import="1">Load from a file</button></div><p class="kitnote" id="word" aria-live="polite">${esc(word)}</p></section>
    <p class="credit">Some equipment icons by ${CREDIT.artists.slice(0, -1).join(', ')} and ${CREDIT.artists.at(-1)}, from <a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a>, under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>. All are recoloured, and ${CREDIT.changed} ${CREDIT.changed === 1 ? 'has' : 'have'} a changed shape.</p></div></div>`;
  word = '';
  showScreen('home');
}
$('home').addEventListener('click', async (ev) => {
  const d = button(ev)?.dataset;
  if (!d) return;
  Sound.start();
  const tell = (text: string) => {
    $('word').textContent = text;
  };
  if (d.lesson) return startLesson();
  if (d.modeTo === 'career') return missionSelect();
  if (d.modeTo === 'job') return jobScreen();
  if (d.export) {
    exportFile();
    return tell('Saved. Missions and runs under way are not in the file.');
  }
  if (d.import) {
    try {
      if (!(await importFile())) return;
      word = 'Loaded. Your best scores from both are kept.';
    } catch (e) {
      return tell((e as Error).message + '.');
    }
    await homeScreen();
    $('home').querySelector<HTMLElement>('[data-import]')!.focus({ preventScroll: true });
  }
});
