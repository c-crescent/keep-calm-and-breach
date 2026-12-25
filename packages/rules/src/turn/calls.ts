/* What the team hears from people it can't see. Every kind is used both honestly and as bait, so a voice alone never
   tells which it is. Listening at the door, the camera or the tell of a fake surrender does. */
export const CALLS = {
  /** A hostage who needs help, or a suspect pretending to be one. */
  cry: ['"Help! In here!"', '"Please, somebody!"', '"She\'s hurt! Hurry!"', 'Someone is sobbing', '"Don\'t leave us!"'],
  /** A suspect who has had enough, or wants you to think so. */
  yield: [
    '"OK, I give up! Come in!"',
    '"Don\'t shoot! I\'m done!"',
    '"I\'ve put it down! Come and see!"',
    '"I just want to go home!"',
  ],
  /** Clumsiness, or something thrown to make you look the wrong way. */
  noise: ['Something crashes', 'Glass breaks', 'A chair scrapes', 'Something heavy falls', 'A phone rings and stops'],
  /** Falling back to the next room, sometimes to be followed. */
  run: ['Running feet, then nothing', 'Someone runs, then stops', 'Hurried steps, moving away'],
  /** An answer to a knock. */
  reply: ['"Who\'s there?"', '"I can hear you!"', '"Go away!"', '"One more step and I shoot!"'],
};
export type Call = keyof typeof CALLS;
