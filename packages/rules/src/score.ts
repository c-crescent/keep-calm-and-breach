import type { State } from './types.ts';

export type Score = ReturnType<typeof score>;
/** The grade for the score of a completed mission. */
export const gradeOf = (score: number) => (score >= 95 ? 'A' : score >= 80 ? 'B' : score >= 60 ? 'C' : 'D');
/** Rows of [what, how many, points each]. */
export function score(S: State) {
  const st = S.stats,
    dead = S.civs.filter((c) => c.hp <= 0).length,
    down = S.officers.filter((o) => o.hp <= 0).length,
    hurt = S.officers.filter((o) => o.hp > 0 && o.hp < o.max).length;
  const rows: [string, number, number][] = [
    ['Suspects arrested', st.arrests, 0],
    ['Suspects shot, justified', st.killsOk, -6],
    ['Suspects shot, not justified', st.killsBad, -25],
    ['Unjustified shots', st.bad, -4],
    ['Hostages secured', S.civs.filter((c) => c.mode === 'secured' && c.hp > 0).length, 0],
    ['Hostages killed', dead, -25],
    ['Officers wounded', hurt, -4],
    ['Officers down', down, -12],
  ];
  const total =
    S.over === 'lost'
      ? 0
      : Math.max(
          0,
          rows.reduce((a, r) => a + r[1] * r[2], 100),
        );
  return {
    rows,
    total,
    grade: S.over === 'lost' ? 'F' : gradeOf(total),
  };
}
