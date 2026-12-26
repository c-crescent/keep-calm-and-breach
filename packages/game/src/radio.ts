import type { GameEvent, Tile } from '@kcb/rules';
import { E } from './rules.ts';
import { D } from './story.ts';
import { esc } from './dom.ts';
import { profile } from './squad.ts';
import { off, ui, type Note } from './state.ts';

// ---- Radio. Reports are worded the way the team would say them.
export const CALL: Record<string, string> = {
  o1: 'You',
  o2: 'Blue One',
  o3: 'Blue Two',
  o4: 'Green One',
  o5: 'Green Two',
};
export const who = (id: string | undefined | null) =>
  !id ? null : id === ui.view.player ? 'You' : CALL[id] === 'You' ? 'Lead' : CALL[id];
export const sus = (id: string | undefined) =>
  (id && ui.view.known[id]?.name) || (id === 's1' ? 'the leader' : 'a suspect');
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const roomOf = (e: Tile) => {
  const z = E.zone(e);
  return z ? z.toLowerCase() : 'doorway';
};
type Said = Omit<Note, 'turn' | 't'>;
export function report(e: GameEvent): Said | null {
  const o = e.who && e.who[0] === 'o' ? e.who : null,
    near = o || ui.view.officers.filter((q) => q.hp > 0).sort((a, b) => E.dist(a, e) - E.dist(b, e))[0]?.id,
    r = roomOf(e),
    v = (id: string | undefined | null) =>
      !id || id === ui.view.player ? '' : off(id)?.el === 'blue' ? 'v-blue' : off(id)?.el === 'green' ? 'v-green' : '';
  const say = (t: string, id: string | undefined | null = near) => ({ from: who(id) || 'Control', v: v(id), text: t }),
    them = (t: string, h?: boolean) => ({
      from: h ? 'Hostage' : e.who === 's1' ? 'Leader' : 'Suspect',
      v: h ? 'v-hos' : 'v-sus',
      text: t,
    });
  switch (e.type) {
    case 'shout':
      return say(/down/.test(e.text!) ? '"Police! Get down!"' : '"Police! Drop the weapon!"', o);
    case 'mark':
      return say('Go, go, go!', o);
    case 'clear':
      return say(e.text + '.', o);
    case 'stick':
      return say('Light stick down, ' + r + '.', o);
    case 'music':
      return o
        ? say('Music is off. They all know it.', o)
        : { from: 'Control', v: 'v-sus', text: 'Somebody just cut the music.' };
    case 'release':
      return say('Steel doors are released. They open like any other now.', o);
    case 'stop':
      return say('Contact. Holding.', o);
    case 'knock':
      return say('Knocking.', o);
    case 'spot':
      return them('Suspect has seen us, ' + r + '.');
    case 'meet':
      return say('Contact, right in front of me!');
    case 'aim':
      return them(/faking/.test(e.text!) ? "It's a trick. He's drawing!" : 'Taking aim, ' + r + '.');
    case 'threat':
      return them('Gun on a hostage, ' + r + '!');
    case 'dither':
      return them('Hesitating. Still armed.');
    case 'up':
      return them(
        /hidden/.test(e.text!)
          ? 'Second gun dropped. It was a trick.'
          : /lets/.test(e.text!)
            ? 'Lets the hostage go. Surrendering.'
            : 'Hands up, ' + r + '.',
      );
    case 'cuff':
      return say(/checked/.test(e.text!) ? 'Checked. No threat.' : 'One in custody, ' + r + '.');
    case 'safe':
      return say(
        /walk out/.test(e.text!)
          ? e.text! + '.'
          : /bandaged/.test(e.text!)
            ? cap(D.wounded!) + ' is bandaged and safe with us.'
            : 'Hostage is safe with us, ' + r + '.',
      );
    case 'info':
      return them(e.text!, true);
    case 'comply':
      return them('Down on the floor, staying put.', true);
    case 'refuse':
      return them('Too scared to move.', true);
    case 'panic':
      return them(/stops/.test(e.text!) ? 'Stopped running.' : 'Running, ' + r + '!', true);
    case 'hit':
      return o
        ? /is down/.test(e.text!)
          ? {
              from: 'Control',
              v: 'v-sus',
              text:
                'Officer down! ' +
                who(o) +
                (o === ui.view.player ? ' are' : ' (' + profile(o).name + ') is') +
                ' down, ' +
                r +
                '.',
            }
          : say("I'm hit. Still up.", o)
        : e.who && e.who[0] === 'c'
          ? them(/killed/.test(e.text!) ? 'A hostage has been killed.' : 'A hostage is wounded!', true)
          : them(/down/.test(e.text!) ? cap(sus(e.who)) + ' is down, ' + r + '.' : 'Hit, still moving.');
    case 'stray':
      return { from: 'Control', v: 'v-sus', text: e.text + '.' };
    case 'stun':
      return say("Can't see! Flash got me.", o);
    case 'door':
      return e.who && e.who[0] !== 'o'
        ? { from: 'Control', v: 'v-sus', text: 'A door just opened.' }
        : /picking/i.test(e.text!)
          ? say('Locked. Picking it.', o)
          : say(e.text + '.', o || near);
    case 'scout':
      return say(e.text + '.', o || near);
    case 'force':
      return { from: 'Control', v: 'v-sus', text: 'Someone is forcing a wedged door.' };
    case 'watch': {
      const [name, seen] = e.text!.split(': ');
      return { from: name, v: /hostage/.test(seen) ? 'v-hos' : 'v-sus', text: cap(seen) + '.' };
    }
    case 'clock':
      return { from: 'Control', v: 'v-sus', text: e.text!.replace('the wounded hostage', D.wounded!) + '.' };
    case 'call':
    case 'lure': // in saves from 0.1
      return {
        from: e.text![0] === '"' ? 'Voice' : 'Sound',
        v: 'v-sus',
        text: e.text! + (e.text![0] === '"' ? '' : '.'),
      };
    case 'ajar':
      return say('This door was shut before. Someone has been here.');
    case 'found':
      return say(e.text! + ', ' + r + '.');
    case 'goal':
      return say(e.text! + '.', o || near);
    case 'witness':
      return say(e.text! + '.');
    case 'bomb':
      return { from: 'Control', v: 'v-sus', text: e.text! + '!' };
    case 'blast':
      return { from: 'Control', v: 'v-sus', text: 'Trap! That door was rigged.' };
    case 'takeover':
      return { from: 'Control', v: '', text: e.text! };
    case 'radio':
      return { from: 'Control', v: '', text: e.text!.replace('Radio: s', 'S') + '.' };
    case 'lost':
      return say("Nobody here. They've moved.", o);
    case 'cant':
      return say(e.text!.replace(/^\w+ can't do that: /, "Can't do that: ") + '.', o);
    case 'alert':
      return them(
        cap(e.text!.replace(/^(The leader|Suspect \w) /, '').replace((e.who && ui.view.known[e.who]?.name) + ' ', '')) +
          '.',
      );
    case 'sensor':
      return { from: 'Sensor', v: 'v-sus', text: cap(e.text!.replace('Sensor: ', '')) + '.' };
    case 'gas':
      return say('Tear gas out!');
    case 'smoke':
      return say('Smoke out!');
    case 'cough':
      return { from: 'Sound', v: 'v-sus', text: 'Someone is coughing, ' + r + '.' };
    case 'pepper':
    case 'taser': {
      const what = e.type === 'pepper' ? 'Spray' : 'Taser';
      return say(
        /misses/.test(e.text!)
          ? what + ' missed!'
          : /Armour/.test(e.text!)
            ? 'Taser is no good. They wear armour.'
            : what + ' worked. Suspect is dazed.',
        o,
      );
    }
    case 'aid':
      return say(o === ui.view.player ? 'All patched up. Good as new.' : 'Patched up. Back to full strength.', o);
    case 'bean':
      return e.who?.[0] === 's'
        ? them(/blinded/.test(e.text!) ? 'Blinded by the powder, ' + r + '.' : 'Knocked over, ' + r + '.')
        : say(e.text! + '.');
    case 'vest':
      return say(o ? 'My vest took it.' : 'Armour stopped it. ' + cap(r) + '.', o);
    case 'block':
      return say('Shield took one!', o);
    case 'flash':
      return say(/Breach/.test(e.text!) ? 'Breaching!' : 'Flashbang out!');
    case 'shot':
      return e.off
        ? say(
            'Shots fired' +
              (e.hit ? ', target hit.' : ', missed.') +
              (/not a threat/.test(e.text!) ? ' Suspect was not a threat.' : ''),
            e.who,
          )
        : them('Shooting at ' + (who(e.at) || 'a hostage').replace('You', 'you') + '!');
    case 'move':
      return them('Moving, ' + r + '.');
    case 'aside':
      return null;
  }
  return { from: 'Control', v: '', text: e.text! };
}
export const secs = (e: { turn: number; t: number }) => {
  const t = D.clock[0] * 3600 + D.clock[1] * 60 + (e.turn - 1) * 5 + Math.floor(e.t / 10),
    p = (n: number) => String(n).padStart(2, '0');
  return p((t / 3600) | 0) + ':' + p(((t / 60) | 0) % 60) + ':' + p(t % 60);
};
export const lines = (): Note[] =>
  [
    ...ui.notes,
    ...ui.log
      .filter((e) => e.seen)
      .flatMap((e) => {
        const r = report(e);
        return r ? [{ ...r, turn: e.turn, t: e.t }] : [];
      }),
  ].sort((a, b) => b.turn - a.turn || b.t - a.t);
/** What has been said up to this moment, also halfway through a turn being played or replayed. The newest comes first. */
export const soFar = (): Note[] => {
  const P = ui.playing;
  if (!P) return lines();
  return P.replay ? lines().filter((l) => l.turn < P.turn || (l.turn === P.turn && l.t <= P.i)) : P.said;
};
export const li = (l: Note) =>
  `<li class="${l.v || ''}"><time>${secs(l)}</time><b>${esc(l.from)}</b> ${esc(l.text)}</li>`;
