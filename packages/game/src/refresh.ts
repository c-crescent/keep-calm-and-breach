import { E } from './rules.ts';
import { previewTurn } from '@kcb/rules';
import { drawHint } from './hints.ts';
import { draw } from './map.ts';
import { save } from './missions.ts';
import { given } from './orders.ts';
import { hint, panels, say } from './panels.ts';
import { ambience } from './surroundings.ts';
import { plan, ui, type Aim } from './state.ts';

export function refresh() {
  if (!ui.playing) {
    ui.pv = previewTurn(E, ui.view, given());
    ui.aimed = aims();
    say(ui.view.over ? '' : hint());
  }
  panels();
  draw();
  drawHint();
  ambience();
  save();
}
export const aims = (): Record<string, Aim[]> => {
  const thrown: Aim[] = [];
  ui.pv.frames.forEach((f) =>
    f.fly.forEach((q) => {
      if (!thrown.some((z) => E.same(z.to, q)))
        thrown.push({
          k: q.cam ? 'throwcam' : q.gas ? 'gas' : q.smoke ? 'smoke' : 'flash',
          to: { f: q.f, x: q.x, y: q.y },
        });
    }),
  );
  const o: Record<string, Aim[]> = {};
  for (const q of ui.pv.state.officers)
    if (q.id !== ui.view.player)
      o[q.id] = q.plan.filter((s) => s.k === 'flash' || s.k === 'gas' || s.k === 'smoke' || s.k === 'throwcam');
  const l = ui.view.officers.find((q) => q.id !== ui.view.player);
  if (l) o[l.id] = (o[l.id] || []).concat(thrown.filter((z) => !plan().some((s) => s.k === z.k && E.same(s.to, z.to))));
  return o;
};
export const threat = () => Object.values(ui.view.known).some((k) => k.now && k.look === 'threat');
