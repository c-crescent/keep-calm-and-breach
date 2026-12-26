/* The career in numbers: what the team has done together, and what each officer has done. */
import { $, button, esc } from './dom.ts';
import { portrait } from './portrait.ts';
import { placeOf, setup, times } from './roster.ts';
import { showScreen } from './screens.ts';
import { missionSelect } from './select.ts';
import { BANDS, NO_BAND, squad } from './squad.ts';
import { standing } from './unlocks.ts';

/** A number that is only known when some mission was counted. */
const known = (n: number, r: { missions: number; tracked: number }) =>
  r.missions && !r.tracked ? '<span aria-label="Not counted">–</span>' : String(n);

/** What the numbers leave out, if anything. */
function notes(): string[] {
  const { team, officers } = standing.service,
    before = team.missions - team.tracked,
    sum = (k: 'downed' | 'rescued') => officers.reduce((a, r) => a + r[k], 0);
  return [
    ...(Object.keys(standing.progress.done).length > team.missions
      ? ['Missions completed before version 0.6 left no numbers, so they are not in here.']
      : []),
    ...(before > 0
      ? [
          `${times(before, 'mission')} ended before the game counted wins, suspects downed and hostages. Only the missions, arrests and wounds of ${before === 1 ? 'that one' : 'those'} are in here.`,
        ]
      : []),
    ...(sum('downed') < team.downed || sum('rescued') < team.rescued
      ? ['The team can have more than its officers together. A suspect caught by a trap, for one, is nobody’s.']
      : []),
  ];
}
export function careerScreen() {
  const { team, officers } = standing.service,
    total = (n: string, what: string, more = '') =>
      `<div><dt>${what}</dt><dd>${n}</dd>${more ? `<dd class="more">${more}</dd>` : ''}</div>`,
    row = (n: number) => {
      const r = officers[n],
        place = setup.crew.indexOf(n);
      return `<tr><th scope="row"><span>${portrait(squad[n], BANDS[place] || NO_BAND, 40)}<span><b>${esc(squad[n].name)}</b><small>${placeOf(n)}</small></span></span></th>${[
        String(r.missions),
        String(r.arrests),
        known(r.downed, r) + (r.wrongly ? `<small>${r.wrongly} not justified</small>` : ''),
        known(r.rescued, r),
        String(r.wounded),
      ]
        .map((t) => `<td class="${t === '0' ? 'none' : ''}">${t}</td>`)
        .join('')}</tr>`;
    };
  $('career').innerHTML =
    `<div class="in"><div class="head"><div><h1>Career stats</h1><p class="sub">${team.missions ? 'Every mission counts, won or lost.' : 'Nothing yet. Every mission counts, won or lost.'}</p></div><button class="big" data-back="1">Done</button></div>
    <dl class="totals">${
      total(String(team.missions), 'Missions') +
      total(known(team.won, team), 'Missions won') +
      total(String(team.arrests), 'Suspects arrested') +
      total(known(team.downed, team), 'Suspects downed', team.wrongly ? `${team.wrongly} not justified` : '') +
      total(known(team.rescued, team), 'Hostages rescued') +
      total(known(team.lost, team), 'Hostages lost')
    }</dl>
    <div class="sheet"><table><thead><tr><th scope="col">Officer</th>${['Missions', 'Arrests', 'Downed', 'Rescued', 'Wounded'].map((t) => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${squad.map((_, n) => row(n)).join('')}</tbody></table>${notes()
      .map((t) => `<p class="kitnote">${t}</p>`)
      .join('')}</div></div>`;
  showScreen('career');
}
$('career').addEventListener('click', (ev) => {
  if (button(ev)?.dataset.back) missionSelect();
});
