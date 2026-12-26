/* How often a simple room-by-room plan wins, for each way of entering.
   npm run balance [-- missions [open|bang|kick] [house|clinic|shop|club|lodge|flats|bank|office|court|training|motel|yard]] */
import { E, play, type Way } from './play.ts';
import { MAPS } from '../src/maps/index.ts';
import { createRules } from '../src/rules.ts';
import { score } from '../src/score.ts';
import type { Mode } from '../src/types.ts';

const missions = +process.argv[2] || 40,
  only = process.argv[3],
  map = MAPS.find((m) => m.id === process.argv[4]),
  R = map && map.id !== 'house' ? createRules(map) : E,
  WAYS: [Way, Mode][] = [
    ['open', 'justified'],
    ['bang', 'justified'],
    ['kick', 'justified'],
    ['bang', 'aggressive'],
  ];
for (const [way, mode] of WAYS) {
  if (only && only !== way) continue;
  const sum: Record<string, number> = {
    won: 0,
    lost: 0,
    unfinished: 0,
    turns: 0,
    arrested: 0,
    shot: 0,
    'officers down': 0,
    'hostages dead': 0,
    score: 0,
  };
  for (let seed = 0; seed < missions; seed++) {
    const S = play(seed, way, mode, 300, undefined, R);
    sum[S.over || 'unfinished']++;
    sum.turns += S.turn;
    sum.arrested += S.stats.arrests;
    sum.shot += S.stats.killsOk + S.stats.killsBad;
    sum['officers down'] += S.officers.filter((o) => o.hp <= 0).length;
    sum['hostages dead'] += S.civs.filter((c) => c.hp <= 0).length;
    sum.score += score(S).total;
  }
  const text = Object.entries(sum).map(([name, n]) => name + ' ' + (n / missions).toFixed(2));
  console.log((way + ', ' + mode).padEnd(20), text.join('  '));
}
