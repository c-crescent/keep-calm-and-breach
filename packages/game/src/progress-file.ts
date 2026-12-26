/* A career as a file: what has been completed, the best run of One Last Job, and the roster with its names, looks, equipment and service records. */
import { readRoster, writeRoster } from './roster.ts';
import { readSquad, setSquad, squad } from './squad.ts';
import { importProgress, standing } from './unlocks.ts';

const GAME = 'keep-calm-and-breach';
export const writeFile = () =>
  JSON.stringify(
    {
      game: GAME,
      v: 1,
      progress: standing.progress,
      squad,
      service: standing.service,
      record: standing.record,
      roster: writeRoster(),
    },
    null,
    2,
  ) + '\n';
export function readFile(text: string): {
  progress: unknown;
  squad: unknown;
  service?: unknown;
  roster?: unknown;
  record?: unknown;
} {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    file = null;
  }
  if (file?.game !== GAME || !file.progress) throw new Error('That is not a progress file from this game');
  return file;
}
export function exportFile() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([writeFile()], { type: 'application/json' }));
  a.download = GAME + '-progress.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
/** Asks for a file and adds it. Answers false when none was picked. */
export async function importFile(): Promise<boolean> {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  const picked = await new Promise<File | undefined>((done) => {
    input.addEventListener('change', () => done(input.files?.[0]));
    input.addEventListener('cancel', () => done(undefined));
    input.click();
  });
  if (!picked) return false;
  const file = readFile(await picked.text());
  await importProgress(file.progress, file.service, file.record);
  setSquad(readSquad(file.squad, squad));
  readRoster(file.roster);
  return true;
}
