/* The one way this screen reaches a mission. Everything it learns comes back as a message.
   To play on a peer's machine or on a server, swap localConnection() for another Connection. */
import type { Connection, ToHost, ToPlayer } from '@kcb/rules';
import { localConnection } from './local-host.ts';

const connection: Connection = localConnection();

/** What each request is answered with. */
interface Answers {
  new: 'mission';
  again: 'mission';
  load: 'mission';
  orders: 'turn';
  replay: 'turn';
  save: 'saved';
  saves: 'saves';
  progress: 'progress';
  import: 'progress';
  finish: 'finished';
  run: 'run';
  'run-new': 'run';
  'run-kit': 'run';
  'run-squad': 'run';
  'run-aid': 'run';
  'run-reward': 'run';
  'run-map': 'run';
  'run-go': 'mission';
  'run-load': 'mission';
  'run-quit': 'run';
}
type Answer<K extends ToHost['type']> = Extract<ToPlayer, { type: Answers[K] }>;

/** Sends a request and waits for its answer. Throws when the host refuses it. */
export async function ask<T extends ToHost>(message: T): Promise<Answer<T['type']>> {
  const answer = await connection.ask(message);
  if (answer.type === 'error') throw new Error(answer.message);
  return answer as Answer<T['type']>;
}
