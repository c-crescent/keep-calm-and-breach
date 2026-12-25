/* The equipment part of the briefing: pick an officer, then their weapon, armour and what goes in the three slots. */
import {
  ARMOUR,
  ARMOUR_TEXT,
  callsign,
  gearOf,
  ITEM_IDS,
  ITEMS,
  KITS,
  loadoutOf,
  NEW_GEAR,
  SLOTS,
  VESTS,
  WEAPON,
  WEAPON_TEXT,
  type ArmourId,
  type ItemId,
  type KitId,
  type Loadout,
  type NewGear,
  type Setup,
  type WeaponId,
} from '@kcb/rules';
import * as Art from './art.ts';
import { icon } from './conditions.ts';
import { esc } from './dom.ts';
import { squad } from './squad.ts';
import { isUnlocked, unlockedBy } from './unlocks.ts';

const ICONS: Record<ItemId, string> = {
  flash: 'M8.5 9h7v11h-7zM10 9V5.5h4V9M14 6l4 1.5v4M8.5 13h7M8.5 16.5h7',
  charge: 'M4 10h16v9H4zM4 14.5h16M12 10V6q0-3 4-3M9 10v9M15 10v9',
  wedge: 'M3 18h18V9zM14 12.5V18',
  camera: 'M2 12q10-12 20 0q-10 12-20 0M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6',
  ram: 'M2 10h15v6H2zM17 8.5h4.5v9H17zM5 10V6h8v4',
  pepper: 'M7 10h6v11H7zM8.5 10V6.5h3V10M15 6l5-2.5M15 8h5.5M15 10l5 2.5',
  taser: 'M13 2.5L5.5 13.5H11L10 21.5L18.5 10H13z',
  sensor:
    'M12 10a2 2 0 1 0 0 4a2 2 0 0 0 0-4M8 7.5a6 6 0 0 0 0 9M16 7.5a6 6 0 0 1 0 9M5 4.5a10.5 10.5 0 0 0 0 15M19 4.5a10.5 10.5 0 0 1 0 15',
  shield: 'M5 3h14v11q0 5-7 7.5Q5 19 5 14zM8.5 6.5h7v4h-7z',
  gas: 'M7 16a4 4 0 0 1 0-8a5.5 5.5 0 0 1 10.5 1A3.5 3.5 0 0 1 17.5 16zM5 20h6M14 20h5',
};
const WEAPONS: WeaponId[] = ['smg', 'rifle', 'shotgun', 'pistol', 'beanbag'];
/** Whose gear is showing, and what the text below is about. */
let who = 0,
  about = '';

/** Whether nobody can take this yet. */
const shut = (id: string) => (NEW_GEAR as string[]).includes(id) && !isUnlocked(id as NewGear);
const mission = (id: string) => unlockedBy(id as NewGear);
const kitOf = (l: Loadout) =>
  (Object.keys(KITS) as KitId[]).find((k) => {
    const text = (q: Loadout) => [q.weapon, q.armour, ...q.items.slice().sort()].join();
    return text(KITS[k]) === text(l);
  });
const many = (id: ItemId) => (ITEMS[id].each > 1 ? ` <em>×${ITEMS[id].each}</em>` : '');

function describe(id: string): string {
  const [kind, x] = id.split(':'),
    locked = shut(x)
      ? ` <b>${mission(x) ? 'Complete ' + esc(mission(x)) + ' to unlock it.' : 'Not unlocked yet.'}</b>`
      : '';
  if (kind === 'item') return `<b>${ITEMS[x as ItemId].name}.</b> ${ITEMS[x as ItemId].text}${locked}`;
  if (kind === 'weapon') return `<b>${WEAPON[x as WeaponId].name}.</b> ${WEAPON_TEXT[x as WeaponId]}${locked}`;
  if (kind === 'armour') return `<b>${ARMOUR[x as ArmourId].name}.</b> ${ARMOUR_TEXT[x as ArmourId]}`;
  if (kind === 'kit') {
    const k = KITS[x as KitId];
    return `<b>${k.name}.</b> ${[WEAPON[k.weapon].name, ARMOUR[k.armour].name.toLowerCase(), ...k.items.map((q) => ITEMS[q].name.toLowerCase())].join(', ')}.`;
  }
  if (kind === 'all') return 'Gives this weapon, armour and these items to all five.';
  return 'Point at anything to see what it does. The same item can go in more than one slot.';
}
/** Takes away what is not unlocked, or does not exist any more. */
export function fitSetup(setup: Setup) {
  setup.gear = gearOf(setup, NEW_GEAR.filter(isUnlocked));
}
export function equipment(setup: Setup): string {
  const now = setup.gear[who],
    full = now.items.length >= SLOTS,
    pick = (id: string, on: boolean, html: string, off = false) =>
      `<button data-gear="${id}" class="${on ? 'on' : ''} ${off ? 'shut' : ''}" aria-pressed="${on}" ${off ? 'aria-disabled="true"' : ''}>${html}</button>`,
    kit = kitOf(now);
  return `<section id="gear"><h2>Equipment</h2>
    <div class="crewpick">${setup.gear
      .map(
        (l, i) =>
          `<button data-gear="who:${i}" class="${i === who ? 'on' : ''} ${['', 'blue', 'blue', 'green', 'green'][i]}" aria-pressed="${i === who}"><i class="num">${i ? callsign({ n: i + 1 }) : Art.starBadge()}</i><b>${esc(squad[i].name)}</b><span>${Array.from({ length: SLOTS }, (_, s) => (l.items[s] ? icon(ICONS[l.items[s]], 17) : '<u></u>')).join('')}</span></button>`,
      )
      .join('')}</div>
    <div class="load">
    <h3>Ready-made</h3><div class="pick four">${(Object.keys(KITS) as KitId[]).map((k) => pick('kit:' + k, kit === k, KITS[k].name)).join('')}${pick('all:', false, 'Same for all')}</div>
    <h3>Weapon</h3><div class="pick">${WEAPONS.map((w) => pick('weapon:' + w, now.weapon === w, WEAPON[w].name, shut(w))).join('')}</div>
    <h3>Armour</h3><div class="pick two">${VESTS.map((v) => pick('armour:' + v, now.armour === v, ARMOUR[v].name)).join('')}</div>
    <h3>Items</h3><div class="slots">${Array.from({ length: SLOTS }, (_, s) => {
      const id = now.items[s];
      return id
        ? `<button data-gear="drop:${s}" data-about="item:${id}" aria-label="Take out ${ITEMS[id].name}">${icon(ICONS[id], 24)}<span>${ITEMS[id].name}${many(id)}</span><i aria-hidden="true">×</i></button>`
        : `<div>Empty slot</div>`;
    }).join('')}</div>
    <div class="pick items">${ITEM_IDS.map((id) => {
      const spent = !shut(id) && (full || (!!ITEMS[id].single && now.items.includes(id)));
      return pick(
        'item:' + id,
        now.items.includes(id),
        `${icon(ICONS[id], 22)}<span>${ITEMS[id].name}${many(id)}</span>`,
        shut(id),
      ).replace('class="', spent ? 'aria-disabled="true" class="spent ' : 'class="');
    }).join('')}</div>
    <p class="about" aria-live="polite">${describe(about)}</p></div></section>`;
}
/** Shows what the thing under the pointer, or the one in focus, is for. */
export function equipmentHover(d: DOMStringMap | undefined) {
  const id = d?.about || d?.gear,
    el = document.querySelector('#gear .about');
  if (!id || !el || /^(who|drop)/.test(id)) return;
  about = id;
  el.innerHTML = describe(id);
}
/** Carries out a click. Returns false when it was not for this part of the page. */
export function equipmentClick(d: DOMStringMap, setup: Setup): boolean {
  if (!d.gear) return false;
  const [kind, id] = d.gear.split(':'),
    now = setup.gear[who],
    items = now.items.slice();
  if (kind !== 'who' && kind !== 'drop') about = d.gear;
  if (kind === 'who') who = +id;
  if (shut(id)) return true;
  const change = (part: Partial<Loadout>) => (setup.gear[who] = { ...now, items, ...part });
  if (kind === 'kit') setup.gear[who] = loadoutOf(id as KitId);
  if (kind === 'all') setup.gear = setup.gear.map(() => ({ ...now, items: items.slice() }));
  if (kind === 'armour') change({ armour: id as ArmourId });
  // The shield leaves one hand free, so it and the pistol come and go together
  if (kind === 'weapon')
    change({ weapon: id as WeaponId, items: id === 'pistol' ? items : items.filter((q) => q !== 'shield') });
  if (kind === 'drop') items.splice(+id, 1);
  if (kind === 'drop') change({});
  if (kind === 'item' && items.length < SLOTS && !(ITEMS[id as ItemId].single && items.includes(id as ItemId))) {
    items.push(id as ItemId);
    change(id === 'shield' ? { weapon: 'pistol' } : {});
  }
  return true;
}
