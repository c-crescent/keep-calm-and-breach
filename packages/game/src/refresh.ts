import * as Sound from './sound.ts';
import { E } from './rules.ts';
import { previewTurn } from '@kcb/rules';
import { draw } from './map.ts';
import { save } from './missions.ts';
import { given } from './orders.ts';
import { hint, panels, say } from './panels.ts';
import { tension } from './tension.ts';
import { me, plan, ui, type Aim } from './state.ts';

export function refresh() {
  if (!ui.playing) {
    ui.pv = previewTurn(E, ui.view, given());
    ui.aimed = aims();
    say(ui.view.over ? '' : hint());
  }
  panels();
  draw();
  ambience();
  save();
}
export const aims = (): Record<string, Aim[]> => {
  const thrown: Aim[] = [];
  ui.pv.frames.forEach((f) =>
    f.fly.forEach((q) => {
      if (!thrown.some((z) => E.same(z.to, q))) thrown.push({ k: 'flash', to: { f: q.f, x: q.x, y: q.y } });
    }),
  );
  const o: Record<string, Aim[]> = {};
  for (const q of ui.pv.state.officers) if (q.id !== ui.view.player) o[q.id] = q.plan.filter((s) => s.k === 'flash');
  const l = ui.view.officers.find((q) => q.id !== ui.view.player);
  if (l)
    o[l.id] = (o[l.id] || []).concat(thrown.filter((z) => !plan().some((s) => s.k === 'flash' && E.same(s.to, z.to))));
  return o;
};
export const threat = () => Object.values(ui.view.known).some((k) => k.now && k.look === 'threat');
export const ambience = () => {
  const l = me();
  Sound.scene(E.zone(l) === 'Outside', !ui.view.over && threat());
  Sound.danger(tension(ui.view));
};
