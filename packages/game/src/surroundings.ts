/* What the building itself sounds like from where the player's officer stands: music from the decks, a fire in the hearth. */
import type { Tile } from '@kcb/rules';
import { hear } from './hearing.ts';
import { E, M } from './rules.ts';
import { D } from './story.ts';
import * as Sound from './sound.ts';
import { me, music, ui } from './state.ts';
import { threat } from './refresh.ts';
import { tension } from './tension.ts';

/** How something sounds to the player's officer, with everyone and every door as they look at this moment. */
export function heard(from: Tile) {
  const P = ui.playing,
    F = P?.frames[P.i],
    ear = F?.officers.find((o) => o.id === ui.view.player) || me(),
    world = F
      ? { ...ui.world, doors: ui.world.doors.map((d, i) => ({ ...d, open: d.arch || F.doors[i] === 1 })) }
      : ui.world;
  return hear(E, world, ear, from);
}
export function surroundings() {
  void Sound.source('club', M.MUSIC && music() === 'on' ? heard(M.MUSIC) : null);
  for (const [name, at] of D.machines || []) void Sound.source(name, heard(at));
  const fires = M.FURNITURE.filter((o) => o.kind === 'hearth').map((o) =>
    heard({ f: o.f, x: o.x + (o.w - 1) / 2, y: o.y + (o.h - 1) / 2 }),
  );
  void Sound.source('fire', fires.sort((a, b) => a.far - b.far)[0] || null);
}
/** Once everything stands still. */
export function ambience() {
  Sound.scene(E.zone(me()) === 'Outside', !ui.view.over && threat());
  Sound.danger(tension(ui.view));
  surroundings();
}
