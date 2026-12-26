/* The equipment part of the briefing: pick an officer, see what they carry, and change it from the lists in the tabs. It
   always fits the window: only the open list scrolls. */
import {
  AMMO,
  AMMO_IDS,
  ARMOUR,
  ARMOUR_TEXT,
  callsign,
  ITEM_IDS,
  ITEMS,
  KITS,
  LATER,
  LATER_IDS,
  loadoutOf,
  NEW_GEAR,
  SLOTS,
  VESTS,
  WEAPON,
  WEAPON_TEXT,
  type AmmoId,
  type ArmourId,
  type ItemId,
  type KitId,
  type LaterGear,
  type Loadout,
  type NewGear,
  type Setup,
  type WeaponId,
} from '@kcb/rules';
import * as Art from './art.ts';
import { M } from './rules.ts';
import { ICON, icon } from './conditions.ts';
import { $, esc } from './dom.ts';
import { gearIcon } from './gear-icons.ts';
import { portrait } from './portrait.ts';
import { BANDS, NO_BAND, PLACES, type Profile } from './squad.ts';
import { plannedFor } from './unlocks.ts';

const WEAPONS: WeaponId[] = ['smg', 'rifle', 'shotgun', 'pistol', 'breachgun', 'beanbag', 'pepperball'];
const TABS = { officer: 'Officer', weapon: 'Weapons', armour: 'Armour', item: 'Items', kit: 'Ready-made' };
type Tab = keyof typeof TABS;
/** Which list each piece of a later version waits in. Whatever is not named here is an item. */
const LATER_TAB: Partial<Record<LaterGear, Tab>> = {
  quietsmg: 'weapon',
  launcher: 'weapon',
  mask: 'armour',
};
/** Whose gear is showing, and which list. */
let who = 0,
  tab: Tab = 'weapon';

/** Whose equipment this is: the officers who may go, and what they may take. */
export interface Team {
  setup: Setup;
  /** Who stands in this place. */
  who: (place: number) => Profile;
  /** Everyone who could stand in a place: who they are, a line about them, and where they are now, -1 in reserve. */
  choices: () => { id: number; p: Profile; text: string; place: number }[];
  assign: (id: number, place: number) => void;
  /** How many of a piece that missions unlock the officer in this place may carry, and what to say when it is none. */
  spare: (gear: NewGear, place: number) => number;
  why: (gear: NewGear) => string;
  /** Takes back whatever a change has given out more often than there is. first: whose choice counts first. */
  settle?: (first: number) => void;
}
/** The team whose equipment is showing. */
let team: Team;
const needs = (id: string) =>
  id in AMMO ? ('ammo' as const) : (NEW_GEAR as string[]).includes(id) ? (id as NewGear) : null;
/** Whether nobody can take this yet. */
const spare = (id: string) => {
  const gear = needs(id);
  return gear ? team.spare(gear, who) : Infinity;
};
const shut = (id: string) => !spare(id);
const kitOf = (l: Loadout) =>
  (Object.keys(KITS) as KitId[]).find((k) => {
    const text = (q: Loadout) => [q.weapon, q.ammo, q.armour, ...q.items.slice().sort()].join();
    return text(KITS[k]) === text(l);
  });
const many = (id: ItemId) => (ITEMS[id].each > 1 ? ` <em>×${ITEMS[id].each}</em>` : '');

/** One line of a list. mark: what stands at its right end. */
function row(q: { id: string; art: string; name: string; text: string; on: boolean; mark?: string; off?: boolean }) {
  const what = q.id.split(':')[1],
    locked = shut(what),
    mark = locked ? icon(ICON.steel, 20) : q.mark || (q.on ? icon(ICON.done, 20) : '');
  return `<button data-gear="${q.id}" class="${q.on ? 'on' : ''} ${locked ? 'shut' : ''} ${q.off ? 'spent' : ''}" aria-pressed="${q.on}" ${locked || q.off ? 'aria-disabled="true"' : ''}><span class="pic">${q.art}</span><span class="what"><b>${q.name}</b><small>${q.text}</small>${locked ? `<small class="when">${esc(team.why(needs(what)!))}</small>` : ''}</span><span class="mark">${mark}</span></button>`;
}
const later = () => {
  const ids = LATER_IDS.filter((id) => (LATER_TAB[id] || 'item') === tab);
  return ids.length
    ? `<h3>In later versions</h3>${ids.map((id) => `<div class="shut"><span class="pic">${gearIcon(id, 42)}</span><span class="what"><b>${LATER[id].name}</b><small>${LATER[id].text}</small><small class="when">${plannedFor(id)}</small></span><span class="mark">${icon(ICON.steel, 20)}</span></div>`).join('')}`
    : '';
};
/** What everyone has on this mission without asking. */
const lent = () =>
  M.LENDS.map(
    (id) =>
      `<p class="kitnote">On loan for this mission: everyone has a ${ITEMS[id].name.toLowerCase()}. It takes no slot.</p>`,
  ).join('');
/** What the gun is loaded with. */
const rounds = (now: Loadout) =>
  '<h3>Ammunition</h3>' +
  (WEAPON[now.weapon].soft
    ? `<p class="kitnote">The ${WEAPON[now.weapon].name.toLowerCase()} takes only its own rounds.</p>`
    : row({
        id: 'ammo:standard',
        art: gearIcon('standard', 42),
        name: 'Standard rounds',
        text: 'No surprises, with or without armour. They stay in whoever they hit.',
        on: !now.ammo,
      }) +
      AMMO_IDS.map((a) =>
        row({ id: 'ammo:' + a, art: gearIcon(a, 42), name: AMMO[a].name, text: AMMO[a].text, on: now.ammo === a }),
      ).join(''));
const lists: Record<Tab, (now: Loadout) => string> = {
  officer: () =>
    `<p class="kitnote">Who goes as ${PLACES[who]}? Everyone brings their own equipment.</p>` +
    team
      .choices()
      .map(({ id, p, text, place }) =>
        row({
          id: 'officer:' + id,
          art: portrait(p, BANDS[place] || NO_BAND, 42),
          name: esc(p.name),
          text,
          on: place === who,
          mark: place === who ? '' : `<i>${PLACES[place] || 'In reserve'}</i>`,
        }),
      )
      .join(''),
  weapon: (now) =>
    WEAPONS.map((w) =>
      row({
        id: 'weapon:' + w,
        art: gearIcon(w, 42),
        name: WEAPON[w].name,
        text: WEAPON_TEXT[w],
        on: now.weapon === w,
      }),
    ).join('') + rounds(now),
  armour: (now) =>
    VESTS.map((v) =>
      row({
        id: 'armour:' + v,
        art: gearIcon(v as 'light' | 'heavy', 42),
        name: ARMOUR[v].name,
        text: ARMOUR_TEXT[v],
        on: now.armour === v,
      }),
    ).join(''),
  item: (now) =>
    ITEM_IDS.map((id) => {
      const n = now.items.filter((q) => q === id).length,
        off = !shut(id) && (now.items.length >= SLOTS || (!!ITEMS[id].single && n > 0) || n >= spare(id));
      return row({
        id: 'item:' + id,
        art: gearIcon(id, 42),
        name: ITEMS[id].name + many(id),
        text: ITEMS[id].text,
        on: n > 0,
        off,
        mark: n ? `<i>${n > 1 ? n + ' slots' : 'Taken'}</i>` : off ? '' : '<i class="add">Add</i>',
      });
    }).join('') +
    `<p class="kitnote">Everyone also carries light sticks, to mark cleared rooms. They take no slot.</p>${lent()}`,
  kit: (now) =>
    (Object.keys(KITS) as KitId[])
      .map((k) =>
        row({
          id: 'kit:' + k,
          art: gearIcon(KITS[k].weapon, 42),
          name: KITS[k].name,
          text: [
            WEAPON[KITS[k].weapon].name,
            ARMOUR[KITS[k].armour].name.toLowerCase(),
            ...KITS[k].items.map((q) => ITEMS[q].name.toLowerCase()),
          ].join(', '),
          on: kitOf(now) === k,
        }),
      )
      .join(''),
};

export function equipment(of: Team): string {
  team = of;
  const { setup } = team;
  who = Math.min(who, setup.gear.length - 1);
  const whose = team.who(who).name,
    now = setup.gear[who],
    count = now.items.length,
    tile = (id: string, art: string, name: string, label: string, cls = '') =>
      `<button data-gear="${id}" class="${cls}" aria-label="${label}">${art}<span>${name}</span>${id.startsWith('drop') ? '<i aria-hidden="true">×</i>' : ''}</button>`;
  return `<section id="gear"><div class="top"><h2>Equipment</h2><button class="alt" data-gear="all:">Give this to ${setup.gear.length === 5 ? 'all five' : 'everyone'}</button></div>
    <div class="crewpick" role="tablist" aria-label="Officer">${setup.gear
      .map(
        (l, i) =>
          `<button role="tab" data-gear="who:${i}" class="${i === who ? 'on' : ''} ${['', 'blue', 'blue', 'green', 'green'][i]}" aria-selected="${i === who}" tabindex="${i === who ? 0 : -1}"><span class="name"><i class="num">${i ? callsign({ n: i + 1 }) : Art.starBadge()}</i><b>${esc(team.who(i).name)}</b></span><span class="has">${gearIcon(l.weapon, 18)}${Array.from({ length: SLOTS }, (_, s) => (l.items[s] ? gearIcon(l.items[s], 17) : '<u></u>')).join('')}</span></button>`,
      )
      .join('')}</div>
    <div class="carried" role="group" aria-label="What ${esc(whose)} carries">${tile('go:weapon', gearIcon(now.weapon, 32) + (now.ammo ? `<i>${gearIcon(now.ammo, 18)}</i>` : ''), WEAPON[now.weapon].name, `Weapon: ${WEAPON[now.weapon].name}${now.ammo ? ', ' + AMMO[now.ammo].name.toLowerCase() : ''}. Change it`)}${tile('go:armour', gearIcon(now.armour as 'light' | 'heavy', 32), ARMOUR[now.armour].name, `Armour: ${ARMOUR[now.armour].name}. Change it`)}${Array.from(
      { length: SLOTS },
      (_, s) => {
        const id = now.items[s];
        return id
          ? tile(`drop:${s}`, gearIcon(id, 32), ITEMS[id].name + many(id), `Take out ${ITEMS[id].name}`)
          : tile(`go:item:${s}`, '', 'Empty slot', 'Empty slot. Choose an item', 'empty');
      },
    ).join('')}</div>
    <div class="kinds" role="tablist" aria-label="Kind of equipment">${(Object.keys(TABS) as Tab[]).map((t) => `<button role="tab" id="kind-${t}" data-gear="tab:${t}" class="${t === tab ? 'on' : ''}" aria-selected="${t === tab}" aria-controls="choices" tabindex="${t === tab ? 0 : -1}">${TABS[t]}${t === 'item' ? ` <em>${count}/${SLOTS}</em>` : ''}</button>`).join('')}</div>
    <div class="choices" id="choices" role="tabpanel" tabindex="0" aria-labelledby="kind-${tab}">${tab === 'item' && count >= SLOTS ? '<p class="full">All three slots are full. Take something out above to make room.</p>' : ''}${lists[tab](now)}${later()}</div></section>`;
}
/** Draws it again after a change. The list stays where it was scrolled to, unless it is another list. */
export function equipmentAgain(d: DOMStringMap) {
  const list = $('choices'),
    at = list.getAttribute('aria-labelledby') === 'kind-' + tab ? list.scrollTop : 0;
  $('gear').outerHTML = equipment(team);
  $('choices').scrollTop = at;
  const kind = d.gear!.split(':')[0],
    again =
      document.querySelector<HTMLElement>(`#gear [data-gear="${d.gear}"]`) ||
      // What was taken out left an empty slot
      (kind === 'drop' ? document.querySelector<HTMLElement>('#gear .carried .empty') : null);
  again?.focus({ preventScroll: true });
}
/** Carries out a click. Returns false when it was not for this part of the page. */
export function equipmentClick(d: DOMStringMap): boolean {
  if (!d.gear) return false;
  const { setup } = team,
    [kind, id] = d.gear.split(':'),
    now = setup.gear[who],
    items = now.items.slice();
  if (kind === 'who') who = +id;
  if (kind === 'officer') {
    team.assign(+id, who);
    return true;
  }
  if (kind === 'tab' || kind === 'go') tab = id as Tab;
  if (shut(id)) return true;
  const change = (part: Partial<Loadout>) => {
    const next = { ...now, items, ...part };
    // Guns that never wound have rounds of their own
    if (!next.ammo || WEAPON[next.weapon].soft) delete next.ammo;
    setup.gear[who] = next;
  };
  if (kind === 'kit') setup.gear[who] = loadoutOf(id as KitId);
  if (kind === 'all') setup.gear = setup.gear.map(() => ({ ...now, items: items.slice() }));
  if (kind === 'armour') change({ armour: id as ArmourId });
  if (kind === 'ammo') change({ ammo: id === 'standard' ? undefined : (id as AmmoId) });
  // The shield leaves one hand free, so it and the pistol come and go together
  if (kind === 'weapon')
    change({ weapon: id as WeaponId, items: id === 'pistol' ? items : items.filter((q) => q !== 'shield') });
  if (kind === 'drop') {
    items.splice(+id, 1);
    change({});
    tab = 'item';
  }
  if (
    kind === 'item' &&
    items.length < SLOTS &&
    !(ITEMS[id as ItemId].single && items.includes(id as ItemId)) &&
    items.filter((q) => q === id).length < spare(id)
  ) {
    items.push(id as ItemId);
    change(id === 'shield' ? { weapon: 'pistol' } : {});
  }
  team.settle?.(who);
  return true;
}
