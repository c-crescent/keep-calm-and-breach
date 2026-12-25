/* How loud each kind of sound is, as the player set it and as the browser keeps it. */
export interface Volumes {
  on: boolean;
  /** Shots, doors, voices, the radio, and whatever else happens in the building. */
  effects: number;
  /** Rain, wind, thunder and the hum of the room. */
  background: number;
  music: number;
}
const USUAL: Volumes = { on: true, effects: 0.8, background: 0.8, music: 0.6 };
/** Reads what was kept. Up to 0.5 one volume stood over everything, so it goes into each of the three: all sounds as before. */
export function readVolumes(kept: any): Volumes {
  if (!kept) return { ...USUAL };
  if (typeof kept.vol !== 'number') return { ...USUAL, ...kept };
  const { on, vol, music = 0.7 } = kept;
  // At 0 the old volume also switched the sound off. Switching it on again must not leave silence
  if (!vol) return { ...USUAL, on };
  // The music's slider counts double: see sound.ts
  return { on, effects: vol, background: vol, music: music * Math.sqrt(vol) };
}
