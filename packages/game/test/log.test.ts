import { expect, test, vi } from 'vitest';

// Just enough of a browser
vi.stubGlobal('matchMedia', () => ({ matches: false }));
vi.stubGlobal('location', { search: '' });
vi.stubGlobal('document', { documentElement: { classList: { toggle() {} } } });
vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
const { soFar } = await import('../src/radio.ts'),
  { ui } = await import('../src/state.ts');

const note = (turn: number, t: number) => ({ turn, t, from: 'Control', text: `${turn}:${t}`, v: '' }),
  said = () => soFar().map((l) => l.text);

test('a replay shows only what had been said by then, and each line once', () => {
  ui.notes = [note(1, 0), note(2, 5), note(2, 30)];
  expect(said()).toEqual(['2:30', '2:5', '1:0']);
  const playing = { turn: 2, i: 10, said: [note(2, 5), note(2, 30), note(2, 5), note(1, 0)], replay: true };
  ui.playing = playing as unknown as typeof ui.playing;
  expect(said()).toEqual(['2:5', '1:0']);
  playing.i = 50;
  expect(said()).toEqual(['2:30', '2:5', '1:0']);
});
