/* Playing alone: the host runs in this page and saves in this browser.
   This is the only file that may import the host. Messages are copied through text both ways, as they would be
   over a network, so nothing hidden can slip through by reference. */
import { house, type Connection } from '@kcb/rules';
import { createHost } from '@kcb/rules/host';

const copy = <T>(message: T): T => JSON.parse(JSON.stringify(message));

export function localConnection(): Connection {
  const host = createHost({
    maps: [house],
    storage: {
      read(slot) {
        try {
          return localStorage.getItem('kcb-' + slot);
        } catch {
          return null;
        }
      },
      write(slot, text) {
        try {
          localStorage.setItem('kcb-' + slot, text);
          return true;
        } catch {
          return false;
        }
      },
    },
  });
  return { ask: async (message) => copy(host.handle(copy(message))) };
}
