import type { State } from './types.ts';

export type Score = ReturnType<typeof score>;
/** The grade for the score of a completed mission. */
export const gradeOf = (score: number) => (score >= 95 ? 'A' : score >= 80 ? 'B' : score >= 60 ? 'C' : 'D');
/** What it costs to shoot every suspect, all of it justified. Shooting some costs that share of it, so the same restraint
    earns the same grade on a map with 4 suspects and on one with 13. */
const ALL_SHOT = 24;
/** Rows of [what, how many, points]. */
export function score(S: State) {
  const st = S.stats,
    dead = S.civs.filter((c) => c.hp <= 0).length,
    down = S.officers.filter((o) => o.hp <= 0).length,
    hurt = S.officers.filter((o) => o.hp > 0 && o.hp < o.max).length;
  const rows: [string, number, number][] = [
    ['Suspects arrested', st.arrests, 0],
    ['Suspects shot, justified', st.killsOk, -Math.round((ALL_SHOT * st.killsOk) / S.suspects.length)],
    ['Suspects shot, not justified', st.killsBad, -25 * st.killsBad],
    ['Unjustified shots', st.bad, -4 * st.bad],
    ['Hostages secured', S.civs.filter((c) => c.mode === 'secured' && c.hp > 0).length, 0],
    ['Hostages killed', dead, -25 * dead],
    ['Officers wounded', hurt, -4 * hurt],
    ['Officers down', down, -12 * down],
  ];
  const total =
    S.over === 'lost'
      ? 0
      : Math.max(
          0,
          rows.reduce((a, r) => a + r[2], 100),
        );
  return {
    rows,
    total,
    grade: S.over === 'lost' ? 'F' : gradeOf(total),
  };
}
