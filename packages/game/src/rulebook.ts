/* The rules in words, a page of the settings menu. Every number comes from the rules themselves, so none of them can go out
   of date. */
import {
  AMMO,
  AMMO_IDS,
  ARMOUR,
  ARMOUR_TEXT,
  GEAR,
  GRADES,
  HEARING,
  HIT,
  ITEM_IDS,
  ITEMS,
  RULES,
  SCORE,
  STEEL,
  TASK,
  VESTS,
  WEAPON,
  WEAPON_TEXT,
  WOUND,
  type ItemId,
  type WeaponId,
  TEAM,
} from '@kcb/rules';

/** Tenths of a second, in words. */
export const seconds = (ticks: number) => `${ticks / 10} second${ticks === 10 ? '' : 's'}`;
const metres = (n: number) => `${n} metre${n === 1 ? '' : 's'}`;
const p = (...l: string[]) => l.map((t) => `<p>${t}</p>`).join('');
const list = (l: string[]) => `<ul>${l.map((t) => `<li>${t}</li>`).join('')}</ul>`;
/** head: the names of the columns. The first column names its row. */
const table = (head: string[], rows: (string | number)[][]) =>
  `<table><thead><tr>${head.map((t) => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${rows
    .map(([name, ...cells]) => `<tr><th scope="row">${name}</th>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
const minus = (n: number) => `−${n}`;

const LOUD: [what: string, metres: number][] = [
  ['Trap, breaching charge', RULES.noise.blast],
  ['Breaching shotgun at a lock', GEAR.breachgun.noise],
  ['Gunshot', RULES.noise.shot],
  ['Suppressed gunshot', WEAPON.quietsmg.noise!],
  ['Flashbang', RULES.noise.flash],
  ['Kick or ram at a door', RULES.noise.kick],
  ['Suspect forcing a wedged door', RULES.noise.force],
  ['Shout', RULES.noise.shout],
  ['Tear gas', GEAR.gas.noise],
  ['Smoke grenade', GEAR.smoke.noise],
  ['Taser', GEAR.taser.noise],
  ['Walking', RULES.noise.walk],
  ['Pepper spray', GEAR.pepper.noise],
];
/** What an item does in numbers. */
const ITEM_FACTS: Record<ItemId, string> = {
  flash: `Reaches ${metres(RULES.flashRadius)}. Stuns suspects for ${seconds(RULES.flashSuspect)} and officers for ${seconds(RULES.flashOfficer)}. Thrown up to ${metres(RULES.throwMax)}.`,
  charge: `Takes ${seconds(RULES.charge)} to set. Wounds whoever stands right in front of the door or right behind it.`,
  wedge: `Takes ${seconds(RULES.wedge)}. Forcing the door takes a suspect ${seconds(RULES.force)}.`,
  camera: `Takes ${seconds(RULES.camera)}.`,
  ram: `Takes ${seconds(GEAR.ram.time)}. Whoever stands right behind the door reels for ${seconds(GEAR.ram.stun)}.`,
  pepper: `Reaches ${metres(GEAR.pepper.range)}. Stuns for ${seconds(GEAR.pepper.stun)}.`,
  taser: `Reaches ${metres(GEAR.taser.range)} and works ${GEAR.taser.chance} times out of 100. Stuns for ${seconds(GEAR.taser.stun)}.`,
  sensor: `Takes ${seconds(GEAR.sensor.time)}.`,
  shield: 'It is down while its holder uses both hands, such as for a door or an arrest.',
  gas: `Spreads ${metres(GEAR.gas.radius)} and hangs for ${seconds(GEAR.gas.lasts)}. Shots fired from inside it hit ${GEAR.gas.aim} times fewer out of 100.`,
  bombkit: `A bomb takes ${seconds(TASK.defuse)}, a trapped door ${seconds(GEAR.bombkit.disarm)}.`,
  wallmic: `Takes ${seconds(GEAR.wallmic.time)} and hears ${metres(GEAR.wallmic.reach)} far.`,
  firstaid: `Takes ${seconds(GEAR.firstaid.time)} for an officer and ${seconds(GEAR.firstaid.treat)} for a bleeding hostage.`,
  throwcam: `Thrown up to ${metres(RULES.throwMax)}, and shows ${metres(GEAR.throwcam.reach)} all round. A calm suspect within ${metres(GEAR.throwcam.near)} who sees it breaks it ${GEAR.throwcam.notice} times out of 100.`,
  mirror: `Takes ${seconds(GEAR.mirror.time)} and shows ${metres(GEAR.mirror.reach)}. A calm suspect within ${metres(GEAR.mirror.near)} who could see it notices ${GEAR.mirror.notice} times out of 100.`,
  smoke: `Spreads ${metres(GEAR.smoke.radius)} and hangs for ${seconds(GEAR.smoke.lasts)}. Thrown up to ${metres(RULES.throwMax)}. People right beside each other still see one another.`,
  mask: `Suspects’ tear gas chokes whoever has none for ${seconds(GEAR.gas.choke)} at a time.`,
};
/** How often a gun hits at this distance, out of 100: standing still, and nothing in the way. */
const chance = (id: WeaponId, d: number) =>
  Math.max(HIT.least, Math.min(HIT.most, WEAPON[id].acc - WEAPON[id].fall * d));
const entry = (name: string, text: string, facts = '') =>
  `<li><b>${name}</b> ${text}${facts ? ` <small>${facts}</small>` : ''}</li>`;

const PAGES = {
  shooting: {
    name: 'Shooting',
    html: () =>
      p(
        'You are here to arrest people. A shot is justified only while a suspect is a threat: they <b>take aim</b>, or they <b>hold a gun on a hostage</b>.',
      ) +
      `<h3>Not a threat</h3>` +
      list([
        'Someone armed who is not aiming, even if they have seen you.',
        'Someone with their hands up, also when it is a trick, until they draw.',
        'Someone who is stunned.',
      ]) +
      `<h3>What your officers do</h3>` +
      list([
        '<b>Justified:</b> they challenge first and shoot only at a threat. Their misses never hit anyone else.',
        '<b>Aggressive:</b> they shoot any armed suspect they see. They are a little faster, but such shots are often not justified, and a miss can hit a hostage.',
      ]) +
      p(
        `An unjustified shot costs ${SCORE.badShot} points, hit or miss. If the suspect dies of it, that costs ${SCORE.badKill} more. Beanbags and pepper balls follow the same rules.`,
      ),
  },
  score: {
    name: 'Score',
    html: () =>
      p(`Every mission starts at ${SCORE.start} points. Arrests cost nothing. This is what does:`) +
      table(
        ['What happens', 'Points'],
        [
          ['Hostage killed', minus(SCORE.hostage)],
          ['Suspect shot dead, not justified', minus(SCORE.badKill)],
          ['Officer down', minus(SCORE.down)],
          ['Officer wounded at the end', minus(SCORE.wounded)],
          ['Unjustified shot', minus(SCORE.badShot)],
          ['Suspects shot dead, justified', `${minus(SCORE.allShot)} for all of them, or their share of it`],
          ['Optional objective done', `+${TASK.bonus}`],
        ],
      ) +
      `<h3>Grades</h3>` +
      table(
        ['Grade', 'From'],
        [...GRADES.map(([g, least]): [string, string] => [g, `${least} points`]), ['F', 'A lost mission']],
      ) +
      `<h3>What loses a mission</h3>` +
      list([
        'All officers are down.',
        'All hostages are dead.',
        'An objective that is not optional can no longer be done.',
      ]),
  },
  noise: {
    name: 'Noise',
    html: () =>
      p(
        'Suspects who hear you get ready. Sound goes the way a person would walk, round corners and through doorways, so count the metres along that way.',
      ) +
      table(
        ['Sound', 'Heard within'],
        LOUD.toSorted((a, b) => b[1] - a[1]).map(([what, n]) => [what, metres(n)]),
      ) +
      list([
        '<b>Crouching</b> makes no noise. Neither does picking a lock or opening a door quietly.',
        `<b>A shut door</b> takes ${metres(HEARING.door)} off, a steel one ${HEARING.steel}. Thin doors take nothing off.`,
        `<b>A knock</b> can draw a suspect from up to ${metres(HEARING.knock)} away. It works less well each time.`,
        `<b>Your team hears footsteps</b> within ${metres(HEARING.steps)}.`,
        '<b>Loud music</b> hides all footsteps, yours and theirs. On creaking floors they carry further.',
      ]),
  },
  doors: {
    name: 'Doors',
    html: () =>
      table(
        ['Way in', 'Takes', 'Heard within'],
        [
          ['Open quietly', seconds(RULES.open), 'Silent'],
          ['Pick the lock', seconds(RULES.pick), 'Silent'],
          ['Pick a steel door', seconds(STEEL.pick), 'Silent'],
          ['Kick', seconds(RULES.kick), metres(RULES.noise.kick)],
          ['Door ram', seconds(GEAR.ram.time), metres(RULES.noise.kick)],
          ['Shoot the lock', seconds(GEAR.breachgun.time), metres(GEAR.breachgun.noise)],
          ['Breaching charge', `${seconds(RULES.charge)} to set`, metres(RULES.noise.blast)],
        ],
      ) +
      list([
        `<b>Locked:</b> a kick opens it ${RULES.kickLocked} times out of 100. If the lock holds, the officer kicks again. Opening quietly picks the lock.`,
        `<b>Trapped:</b> any way of opening it sets the trap off, except a charge. The trap wounds everyone right beside the door. Once you know of it, opening quietly disarms it first. That takes ${seconds(RULES.disarm)}, or ${seconds(GEAR.bombkit.disarm)} with a bomb disposal kit.`,
        `<b>Before you open:</b> a camera takes ${seconds(RULES.camera)} and shows the room, the lock and any trap. Listening takes ${seconds(RULES.listen)} and tells how many people are near.`,
        '<b>Steel</b> can’t be kicked, rammed, shot open, listened at or looked under.',
      ]),
  },
  suspects: {
    name: 'Suspects',
    html: () =>
      p(
        `A suspect can be arrested while their hands are up or they are stunned. It takes ${seconds(RULES.arrest)}, right beside them. One who is down has to be checked and secured.`,
      ) +
      `<h3>What makes them give up</h3>` +
      list([
        'Several officers in sight at once, and a challenge.',
        'A flashbang, tear gas or a wound.',
        'Others near them who have been arrested or have given up.',
      ]) +
      `<h3>Tricks</h3>` +
      list([
        '<b>Hands up, with a question mark:</b> they hide a second gun. Arrest them at once, or keep two officers watching until they drop it.',
        '<b>Left alone:</b> someone who gave up may pick the gun up again when nobody watches.',
        '<b>Voices and noises:</b> a hostage may be calling, or a suspect who waits for you to come in. They use the same words.',
        '<b>A door that was shut before:</b> somebody may be waiting beside it.',
        '<b>Tear gas of their own:</b> on some maps, suspects throw it and wear gas masks, so yours does nothing to those who do.',
        '<b>A gun on a hostage:</b> they soon let go or shoot. Your officers may shoot them. A stun breaks it up too.',
      ]),
  },
  hostages: {
    name: 'Hostages',
    html: () =>
      list([
        `<b>Secure them.</b> It takes ${seconds(RULES.secure)}, right beside them. Until then they may panic and run, from loud bangs and tear gas above all.`,
        'Once they are safe, many can tell you where a suspect is. The map marks it as reported.',
        `<b>A wounded hostage</b> can’t walk, and dies when the time runs out. Treating them takes ${seconds(WOUND.treat)}, or ${seconds(GEAR.firstaid.treat)} with a first aid kit.`,
        '<b>A witness</b> walks out alone once an officer has reached them, but only through rooms you have cleared.',
        `Each hostage killed costs ${SCORE.hostage} points, whoever fired. Losing all of them loses the mission.`,
      ]),
  },
  job: {
    name: 'One Last Job',
    html: () =>
      p(
        'An endless run with one team, apart from your career. It ends when a mission fails, or when you abandon it. Leaving a mission only pauses it.',
      ) +
      list([
        `<b>The team:</b> you start with five and can have up to ${TEAM}. Up to five go on a mission, or fewer by choice.`,
        '<b>Down:</b> whoever goes down is out, and the equipment they carried is lost.',
        '<b>Wounded:</b> an officer who was hit and got back takes one hit less. Sitting out a mission heals it, and so does a first aid kit. A kit that is used is gone.',
        '<b>Rewards:</b> after each mission you pick a new officer, some equipment or something that makes the next mission easier. Grade A or B makes all three better.',
        '<b>Equipment:</b> everyone has the basics. Each found piece is for one officer at a time.',
        '<b>Harder:</b> after as many missions as there are maps, each one has one more armed and more armour.',
        '<b>Changed places:</b> in the house, the health centre and the shop, doors move and one way in is closed. A power cut may put the lamps out, which changes only how it looks.',
      ]),
  },
  gear: {
    name: 'Equipment',
    html: () =>
      p('Some of it has to be unlocked first, by completing missions.') +
      `<h3>Items</h3><ul>${ITEM_IDS.map((id) => entry(ITEMS[id].name + (ITEMS[id].each > 1 ? ` ×${ITEMS[id].each}` : ''), ITEMS[id].text, ITEM_FACTS[id])).join('')}</ul>` +
      `<h3>Weapons</h3>` +
      p('How often a shot hits, out of 100, standing still and with nothing in the way:') +
      table(
        ['Weapon', '2 metres', '5 metres', '10 metres'],
        (Object.keys(WEAPON) as WeaponId[]).map((id) => [WEAPON[id].name, ...[2, 5, 10].map((d) => chance(id, d))]),
      ) +
      `<ul>${(Object.keys(WEAPON) as WeaponId[]).map((id) => entry(WEAPON[id].name, WEAPON_TEXT[id])).join('')}</ul>` +
      `<h3>Ammunition</h3><ul>${AMMO_IDS.map((id) => entry(AMMO[id].name, AMMO[id].text)).join('')}</ul>` +
      `<h3>Armour</h3><ul>${VESTS.map((id) => entry(ARMOUR[id].name, ARMOUR_TEXT[id])).join('')}</ul>`,
  },
};
export type Topic = keyof typeof PAGES;
export const TOPICS = Object.keys(PAGES) as Topic[];
export const pageOf = (id: Topic) => PAGES[id].html();
/** What the settings menu shows, and which topic is open. */
export const rulebook = {
  topic: 'shooting' as Topic,
  html: () =>
    `<div class="topics" role="tablist" aria-label="Rules">${TOPICS.map((id) => {
      const on = id === rulebook.topic;
      return `<button data-topic="${id}" id="topic-${id}" role="tab" aria-selected="${on}" aria-controls="rulebook" tabindex="${on ? 0 : -1}">${PAGES[id].name}</button>`;
    }).join(
      '',
    )}</div><div id="rulebook" role="tabpanel" aria-labelledby="topic-${rulebook.topic}">${pageOf(rulebook.topic)}</div>`,
};
