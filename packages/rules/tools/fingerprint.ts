/* A short code for everything that happened in a turn. Two turns with the same code played out exactly alike. */
import { createHash } from 'node:crypto';
import type { State, TurnResult } from '../src/types.ts';

/** Text that does not depend on the order in which properties were added. */
function text(v: unknown): string {
  if (ArrayBuffer.isView(v)) return '"' + Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64') + '"';
  if (Array.isArray(v)) return '[' + v.map((x) => (x === undefined ? 'null' : text(x))).join(',') + ']';
  if (!v || typeof v !== 'object') return JSON.stringify(v);
  const o = v as Record<string, unknown>,
    keys = Object.keys(o).filter((k) => o[k] !== undefined);
  return (
    '{' +
    keys
      .sort()
      .map((k) => JSON.stringify(k) + ':' + text(o[k]))
      .join(',') +
    '}'
  );
}
export const hash = (v: unknown) => createHash('sha256').update(text(v)).digest('hex').slice(0, 12);

/** Leaves out what version 0.1 did not have, so that its recordings still compare. */
export function bare(S: State) {
  const { map: _map, ...rest } = structuredClone(S);
  for (const d of rest.doors) delete d.thought;
  for (const o of rest.officers) {
    delete o.arrests;
    delete o.downed;
    delete o.wrongly;
    // Nobody carries one in a recording
    delete (o as Partial<typeof o>).mirror;
    delete (o as Partial<typeof o>).throwcam;
    delete (o as Partial<typeof o>).smoke;
    delete (o as Partial<typeof o>).mask;
  }
  for (const c of rest.civs) delete c.by;
  return rest;
}
export const fingerprint = (r: TurnResult) => hash([hash(bare(r.state)), hash(r.frames), hash(r.log)]);
