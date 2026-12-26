/* Every recording in the game: which files each sound has and how loud it is. Where the files come from and their
   licences are in public/audio/CREDITS.md. A test checks that both lists match the folder. */

/** One sound. Several files are takes of the same thing, so that it never plays twice alike. v evens out loudness. */
export interface Take {
  files: string[];
  v?: number;
  /** Easy to miss, and worth hearing. The music makes way for it. */
  quiet?: boolean;
  /** Plays at exactly the recorded pitch. Everything else varies a little each time. */
  steady?: boolean;
}
export const SOUNDS = {
  // Footsteps
  step: { files: ['step-1.mp3', 'step-2.mp3', 'step-3.mp3', 'step-4.mp3'], v: 0.4, quiet: true },
  // A door opens
  door: { files: ['door-1.mp3', 'door-2.mp3', 'door-3.mp3'], v: 0.5, quiet: true },
  // A door is kicked in
  kick: { files: ['kick-1.mp3', 'kick-2.mp3'], v: 1 },
  // Locked door, lock being picked
  latch: { files: ['latch-1.mp3'], v: 0.45, quiet: true },
  // Knocking
  knock: { files: ['knock-1.mp3', 'knock-2.mp3'], v: 0.7 },
  // Something breaks or falls
  crash: { files: ['crash-1.mp3', 'crash-2.mp3', 'crash-3.mp3'], v: 0.8 },
  // Someone falls
  body: { files: ['body-1.mp3', 'body-2.mp3'], v: 0.8 },
  // Handcuffs
  cuff: { files: ['cuff-1.mp3', 'cuff-2.mp3'], v: 0.45 },
  // Flashbang pin
  pin: { files: ['pin-1.mp3'], v: 0.4, steady: true },
  // Flashbang
  flash: { files: ['flash-1.mp3', 'flash-2.mp3'], v: 1.6 },
  // Breaching charge or trap
  blast: { files: ['blast-1.mp3'], v: 1.9 },
  // An officer shouts
  shout: { files: ['shout-1.mp3', 'shout-2.mp3', 'shout-3.mp3', 'shout-4.mp3'], v: 0.8 },
  // A hostage cries out
  cry: { files: ['cry-1.mp3', 'cry-2.mp3'], v: 0.65, quiet: true },
  // Voices behind a door
  murmur: { files: ['murmur-1.mp3', 'murmur-2.mp3', 'murmur-3.mp3'], v: 0.45, quiet: true },
  // Officers on the radio
  mumble: { files: ['mumble-1.mp3', 'mumble-2.mp3'], v: 0.45 },
  // Static behind a voice on the radio
  static: { files: ['static-1.mp3'], v: 0.05 },
  // Radio opens and closes
  key: { files: ['key-1.mp3', 'key-2.mp3', 'key-3.mp3'], v: 0.3, steady: true },
  // A menu opens
  tick: { files: ['tick-1.mp3'], v: 0.18, steady: true },
  // Go
  go: { files: ['go-1.mp3'], v: 0.3, steady: true },
  // Heartbeat, a hostage is threatened
  heart: { files: ['heart-1.mp3'], v: 0.7, steady: true },
  // Distant thunder
  thunder: { files: ['thunder-1.mp3'], v: 0.6, steady: true },
  // The bolts of the steel doors slide back
  bolts: { files: ['bolts-1.mp3'], v: 0.9 },
  // Rifle
  rifle: { files: ['rifle-1.mp3', 'rifle-2.mp3', 'rifle-3.mp3'], v: 1.3 },
  // Submachine gun
  smg: { files: ['smg-1.mp3', 'smg-2.mp3', 'smg-3.mp3'], v: 1.1 },
  // Suppressed submachine gun: the same takes, far quieter
  quietsmg: { files: ['smg-1.mp3', 'smg-2.mp3', 'smg-3.mp3'], v: 0.3 },
  // Pistol
  pistol: { files: ['pistol-1.mp3', 'pistol-2.mp3', 'pistol-3.mp3'], v: 1.1 },
  // Shotgun
  shotgun: { files: ['shotgun-1.mp3', 'shotgun-2.mp3', 'shotgun-3.mp3'], v: 1.5 },
  // Breaching shotgun, in a fight and at a lock
  breachgun: { files: ['shotgun-1.mp3', 'shotgun-2.mp3', 'shotgun-3.mp3'], v: 1.7 },
  // Beanbag shotgun
  beanbag: { files: ['beanbag-1.mp3', 'beanbag-2.mp3'], v: 1.1 },
  // Pepper-ball gun
  pepperball: { files: ['pepperball-1.mp3', 'pepperball-2.mp3'], v: 0.8 },
  // First aid: a pouch torn open, gauze and tape
  bandage: { files: ['bandage-1.mp3', 'bandage-2.mp3'], v: 0.4, quiet: true },
  // A door is rammed in
  ram: { files: ['ram-1.mp3', 'ram-2.mp3'], v: 1.2 },
  // Taser
  taser: { files: ['taser-1.mp3'], v: 0.5 },
  // Pepper spray
  spray: { files: ['spray-1.mp3', 'spray-2.mp3'], v: 0.4 },
  // Tear gas comes out
  hiss: { files: ['hiss-1.mp3'], v: 0.5 },
  // Someone in tear gas
  cough: { files: ['cough-1.mp3', 'cough-2.mp3'], v: 0.6, quiet: true },
  // A door sensor goes off
  beep: { files: ['beep-1.mp3'], v: 0.35, steady: true },
  // A light stick is bent until it glows
  crack: { files: ['crack-1.mp3', 'crack-2.mp3'], v: 0.35, quiet: true },
  // A shot hits the shield
  clang: { files: ['clang-1.mp3', 'clang-2.mp3'], v: 0.7 },
} satisfies Record<string, Take>;

/** A stretch that joins up with itself, with spare sound on both sides of the join. In seconds. */
export interface Loop {
  file: string;
  from: number;
  to: number;
  v: number;
  /** Loud enough at its source to be heard all over the building. */
  carries?: boolean;
}
export const LOOPS = {
  rain: { file: 'rain.mp3', from: 0.5, to: 60.5, v: 0.5 },
  room: { file: 'room.mp3', from: 0.5, to: 9.0, v: 0.16 },
  fire: { file: 'fire.mp3', from: 0.5, to: 25.5, v: 0.5 },
  wind: { file: 'wind.mp3', from: 0.5, to: 16.8, v: 0.35 },
  club: { file: 'club.mp3', from: 0.5, to: 120.5, v: 2.2, carries: true },
  washer: { file: 'washer.mp3', from: 0.5, to: 16.9169, v: 0.5 },
  boiler: { file: 'boiler.mp3', from: 0.5, to: 20.6539, v: 0.5 },
  servers: { file: 'servers.mp3', from: 0.5, to: 24.5, v: 0.5 },
  clock: { file: 'clock.mp3', from: 0.5, to: 16.5, v: 0.5 },
  low: { file: 'music-low.mp3', from: 0.5, to: 84.5, v: 0.16 },
  high: { file: 'music-high.mp3', from: 0.5, to: 84.5, v: 0.2 },
  theme: { file: 'music-theme.mp3', from: 0.5, to: 48.5, v: 0.4 },
} satisfies Record<string, Loop>;

/** What the control room says out loud, by the kind of event. Clean voice recordings: the game adds the radio.
    An event without a recording gets the click and murmur that officers have. */
export const OPERATOR: Record<string, string[]> = {};
