import { able, handsUp, look } from '../people.ts';
import { roll } from '../random.ts';
import { ARMOUR, GEAR, HEARING } from '../numbers.ts';
import type { Civilian, Look, Person, PersonFrame, Suspect, Want } from '../types.ts';
import type { World } from '../world.ts';
import type { Movement, Turn } from './turn.ts';

export function createMovement(w: World, ctx: Turn): Movement {
  const { I, M, ZT, at, dist, field, near, same, squadSees, visible, zone } = w;
  const { R, S, face, frames, holds, name, off, say, sus, whoAt, preview } = ctx;

  // The squad hears people it cannot see moving nearby. Only a rough position, and not in the written log.
  function steps(e: Person) {
    if (preview || S.music === 'on' || (ctx.tick - (e.step || -99) < 9 && e.stepT === S.turn) || squadSees(S, e))
      return;
    const F = field(S, e, 'n');
    if (!S.officers.some((o) => able(o) && F.D[I(o)] / 5 < HEARING.steps * M.CARRY)) return;
    e.step = ctx.tick;
    e.stepT = S.turn;
    const near2 = (ZT[zone(e)!] || []).filter((t) => dist(t, e) < 1.6),
      p = near2[((roll(S, e.id, 'steps') * near2.length) / 100) | 0] || at(e);
    ctx.ev.push({ t: ctx.tick, turn: S.turn, type: 'steps', ...at(p), seen: true });
  }

  // ---- Movement: everyone at once
  function move(wants: Want[]) {
    const halted = new Set();
    for (const a of wants)
      for (const b of wants)
        if (off(a.e) && sus(b.e) && !handsUp(b.e) && (same(a.to, b.to) || (holds(b.e, a.to) && holds(a.e, b.to)))) {
          halted.add(a.e.id);
          halted.add(b.e.id);
          if (a.e.met !== S.turn) {
            a.e.met = S.turn;
            say('meet', a.to, name(a.e) + ' and ' + name(b.e) + ' come face to face');
          }
          face(a.e, b.e);
          ctx.contact(b.e, a.e);
        }
    for (const w of wants) {
      const e = w.e;
      if (halted.has(e.id) || e.mv || e.hp <= 0) continue;
      const occ = whoAt(w.to, e);
      let swap = occ && occ.id[0] === e.id[0] && wants.find((v) => v.e === occ && same(v.to, e) && !occ.mv);
      if (occ && !swap && (w.push || e.id === S.player) && off(occ) && able(occ) && !occ.mv && !occ.path?.length) {
        swap = { e: occ, to: at(e) };
        occ.path = null;
      }
      if (occ && !swap) {
        if (sus(e) && off(occ) && !handsUp(e)) ctx.contact(e, occ);
        continue;
      }
      for (const v of swap ? [w, swap] : [w]) {
        const m = v.e,
          diag = v.to.x !== m.x && v.to.y !== m.y,
          slow = (ARMOUR[m.armour].slow ? R.heavy : 0) + (off(m) && m.shield ? GEAR.shield.slow : 0);
        m.mv = {
          ...at(v.to),
          of: m.f,
          ox: m.x,
          oy: m.y,
          t: 0,
          n: (v.quiet ? (diag ? R.quietDiag : R.quiet) : diag ? R.walkDiag : R.walk) + slow,
        };
        if (v.via && v.via.length) {
          m.mv.via = v.via;
          m.mv.n = (v.via.length + 1) * ((v.quiet ? R.quiet : R.walk) + slow) + 2;
        }
        if (m.look && !m.track) {
          const dx = m.look.x - v.to.x,
            dy = m.look.y - v.to.y;
          if (dx || dy) {
            m.fx = dx;
            m.fy = dy;
          }
        } else if (!m.track) {
          m.fx = v.to.x - m.x;
          m.fy = v.to.y - m.y;
        }
        if (m.path) m.path.splice(0, v.via ? v.via.length + 1 : 1);
        m.wait = 0;
        if (off(m) && !v.quiet && S.music !== 'on') ctx.noise(m, R.noise.walk * M.CARRY, 'footsteps');
        if (!off(m)) steps(m);
      }
    }
  }
  function advance(e: Person) {
    const m = e.mv;
    if (!m) return;
    if (e.hp <= 0) {
      e.mv = null;
      return;
    }
    if (e.stun && !m.done) {
      e.mv = null;
      return;
    }
    m.t++;
    if (!m.done && m.t * 2 >= m.n) {
      m.done = true;
      e.f = m.f;
      e.x = m.x;
      e.y = m.y;
    }
    if (m.t >= m.n) e.mv = null;
  }
  const spot = (e: Person) => {
    const m = e.mv;
    if (!m) return { f: e.f, x: e.x, y: e.y };
    const pts = [{ x: m.ox, y: m.oy }, ...(m.via || []), m],
      k = (m.t / m.n) * (pts.length - 1),
      i = Math.min(pts.length - 2, Math.floor(k)),
      a = pts[i],
      b = pts[i + 1];
    return { f: e.f, x: a.x + (b.x - a.x) * (k - i), y: a.y + (b.y - a.y) * (k - i) };
  };
  function snap() {
    const eyes = visible(S);
    for (const g in S.sweeps) {
      const w = S.sweeps[g];
      if (!w.done) for (const t of ZT[w.zone]) if (eyes[I(t)]) w.seen[I(t)] = 1;
    }
    for (const d of S.doors)
      if ((d.seen !== d.open || d.thought) && (eyes[I(d)] || S.officers.some((o) => o.hp > 0 && near(o, d)))) {
        // Someone the team did not see has been through here, or wants them to think so
        if (d.thought && d.open && !preview) say('ajar', d, 'This door was shut before');
        d.seen = d.open;
        delete d.thought;
      }
    const show = (e: Suspect | Civilian, l: Look): PersonFrame => {
      const vis = !!eyes[I(e)];
      if (!preview) {
        if (vis) S.known[e.id] = { ...at(e), turn: S.turn, look: l };
        else {
          const k = S.known[e.id];
          if (k && !k.gone && eyes[I(k)] && !['down', 'cuffed', 'secured'].includes(k.look)) k.gone = 1;
        }
      }
      const k = S.known[e.id];
      return { id: e.id, n: e.n, ...spot(e), fx: e.fx, fy: e.fy, look: l, vis, last: k && !k.gone ? { ...k } : null };
    };
    frames.push({
      ev: ctx.ev,
      vis: eyes,
      doors: S.doors.map((d) => {
        const on = d.thought || d;
        return d.seen ? 1 : on.charge ? 2 : on.wedged ? 3 : d.sensor ? 4 : 0;
      }),
      fly: S.flying.map((f) => ({ ...f })),
      ...(S.gas?.length ? { gas: S.gas.map((g) => ({ ...g })) } : {}),
      ...(S.cams?.length ? { cams: S.cams.map((c) => ({ ...c })) } : {}),
      ...(S.smoke?.length ? { smoke: S.smoke.map((c) => ({ ...c })) } : {}),
      heard: S.heard.slice(),
      officers: S.officers.map((o) => ({
        id: o.id,
        ...spot(o),
        fx: o.fx,
        fy: o.fy,
        hp: o.hp,
        max: o.max,
        act: o.act,
        stun: o.stun,
        track: o.track,
        ...(o.peek ? { peek: { ...o.peek } } : {}),
      })),
      suspects: S.suspects.map((s) => show(s, look(s))),
      civs: S.civs.map((c) => show(c, look(c))),
    });
    ctx.ev = [];
  }
  return { move, advance, snap };
}
