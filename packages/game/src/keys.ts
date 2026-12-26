import { store } from './dom.ts';
import { cap } from './radio.ts';

export type KeyName =
  | 'next'
  | 'door'
  | 'suspect'
  | 'floor'
  | 'mode'
  | 'face'
  | 'flash'
  | 'wait'
  | 'stop'
  | 'quiet'
  | 'follow'
  | 'hold'
  | 'onmark'
  | 'mark'
  | 'undo'
  | 'replay'
  | 'save'
  | 'log'
  | 'status'
  | 'sound'
  | 'keys'
  | 'stick'
  | 'rules';
export const USUAL: Record<KeyName, string> = {
  next: 'tab',
  door: 'd',
  suspect: 'e',
  floor: 'x',
  mode: 'a',
  face: 'v',
  flash: 'b',
  wait: 'w',
  stop: 's',
  quiet: 'c',
  follow: 'f',
  hold: 'h',
  onmark: 'm',
  mark: 'g',
  undo: 'z',
  replay: 'r',
  save: 'k',
  log: 'l',
  status: 'o',
  sound: 'n',
  keys: '?',
  // Last, so that a key the player chose before these existed stays theirs
  stick: 't',
  rules: 'i',
};
export let KEYS: Record<KeyName, string> = { ...USUAL, ...store.get('keys') };
delete (KEYS as Partial<Record<string, string>>).back; // 0.1 had a key for taking a turn back
export const label = (q: string) => (q === 'tab' ? 'Tab' : q.length === 1 ? q.toUpperCase() : cap(q));
export const RESERVED = /^([0-9 ]|arrow.*|escape|shift|control|alt|meta|enter)$/;

export function resetKeys() {
  KEYS = { ...USUAL };
  store.set('keys', KEYS);
}
