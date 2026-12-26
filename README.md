# Keep Calm and Breach (working title)

A turn-based tactical game for the browser. You control one officer and command four AI teammates through a building to arrest suspects, protect hostages and get everyone out. Plan while time is stopped, then both sides act at once for five seconds. Restraint beats firepower.

Version 0.6 ([what's in it](CHANGELOG.md)). Thirteen missions so far: a family held in a barricaded house, a health centre where a wounded nurse is running out of time, a corner shop with a flat above it, a nightclub where the music hides every footstep, a snowed-in mountain lodge where nothing does, an apartment block with thin doors and a barricaded corridor, a bank with steel ones around the vault, an office building with glass walls and a bomb to find, a courthouse with a witness to bring out, a police training house that is nothing but corners, a roadside motel where armoured robbers slip from room to room, a shipping yard where stacked containers block every view, and a metro station where the suspects throw tear gas. Made for a desktop browser with a mouse and keyboard, and for phones held sideways.

## Play

Play the latest version at https://c-crescent.github.io/keep-calm-and-breach/. Press `?` in the game for the keys, which you can change, and `Esc` for the settings: sound, motion and flashing.

On a phone, hold a finger on a door, a person or a spot to fan out the orders, slide to one and let go. Tap the floor to walk there, and use two fingers to move and zoom the map.

To run it yourself you need [Node.js](https://nodejs.org) 22.18 or later:

    npm install
    npm run dev

Then open the address it prints. Changes show up as you save.

## Where things are

The rules and the screen are two packages, and only messages pass between them.

**`packages/rules`** knows nothing about browsers or servers.

- `src/turn/`: what happens in a turn. `resolveTurn(state, orders)` has no side effects and always gives the same result for the same orders. The numbers to tune are in `src/numbers.ts`.
- `src/maps/`: each map is plain data, meant to be edited by hand. `src/map.ts` works out the rest.
- `src/host.ts`: holds a mission. It takes orders in, checks them, plays the turn and answers only with what the team can see. It also records completed missions and service records, and refuses ones that are not open yet.
- `src/changes.ts`: what a run alters about a familiar map. Each changing map lists its doors in its data.
- `src/run.ts`: One Last Job, the endless run: which maps come next and how much harder, the team with its wounds and equipment, the rewards, and the record. It keeps its own save and touches nothing of the career.
- `src/campaign.ts`: the order of the missions and the equipment each one gives. `CAMPAIGN` is the only place to change either.
- `src/roster.ts`: the officers of a career, who goes on a mission, and their service records with the team's totals. The rules know officers only by their place in the roster.
- `src/gear.ts`: weapons, armour, items, how many slots an officer has and the ready-made kits. What an item does in numbers is `GEAR` in `src/numbers.ts`.
- `src/view.ts`: the line that hidden facts must not cross. Anything new in the state stays hidden until it is added here.
- `src/protocol.ts`: the messages. They are plain JSON.

**`packages/game`** is the screen: map, menus, sound and look.

- `src/connection.ts`: the one way the screen reaches a mission. Today it talks to a host in the same page (`src/local-host.ts`). A friend's browser or a server can take its place without touching the rest.
- `src/touch.ts`, `src/fan.ts` and `src/phone.css`: fingers on the map, the orders fanned out around one, and the layout for phones held sideways. Every rule of that layout stands inside one query, so a change there never reaches a computer.
- `src/hint-list.ts`: what the game explains the first time it comes up. A hint goes only by what the team knows. `src/hints.ts` shows them.
- `src/rulebook.ts`: the rules in words, a page of the settings menu. It takes its numbers from `packages/rules/src/numbers.ts`, so write no number there by hand.
- `src/maps/`: each map's briefing, wording, furniture details, light, room notes, machines that can be heard and holes broken through walls. `src/story.ts` says what a story holds.
- `public/audio/`: every sound, all of them recordings or music. `CREDITS.md` there says where each comes from. `src/sounds.ts` lists them and how loud they are.
- `OPERATOR` in `src/sounds.ts`: lines the control room says out loud. Put a clean voice recording in `public/audio/`, credit it, and name it there by the kind of event. The game adds the radio effect. Until then the control room murmurs like the officers.
- `src/home.ts`: the main menu. `src/job.ts`: the screen between the missions of a run, and `src/faces.ts` its random names and looks.
- `src/select.ts`, `src/team.ts` and `src/career.ts`: the mission select, the roster, and the career in numbers. The roster has the officers' names and looks (the choices are in `src/squad.ts`). `src/roster.ts` keeps who goes next, and every officer's equipment. Looks are only for show, so the rules never hear of them.
- `src/lesson.ts`: the introduction. Each part says what to pick, which orders it allows and when it is done, all read from how things stand. The exercise is a map of its own, `maps/lesson.ts` in both packages. `DRILL` there keeps everyone unharmed and the host from saving any of it, and it is left out of `MAPS`.
- `maps/index.html`: a page that shows any map's layout and what can be seen from where

`prototype/` is the first one-room prototype, kept for reference.

### Equipment

Each officer carries a weapon, light or heavy armour, and three item slots. Items add options, never raw power, and everyone can use whatever they brought, on your order.

| Item              | One slot holds | What it does                                                                  |
| ----------------- | -------------- | ----------------------------------------------------------------------------- |
| Door ram          | 1              | Opens a locked or wedged door at the first blow, as loudly as a kick          |
| Pepper spray      | 3              | Stuns one person within two steps, never misses                               |
| Taser             | 2              | Stuns one person within five steps, but it can miss and armour stops it       |
| Door sensor       | 2              | Radios you when someone opens the door it is on                               |
| Ballistic shield  | 1              | Stops pistol and shotgun rounds from the front. Pistol only, and slower       |
| Tear gas          | 1              | Fills a room for ten seconds: suspects lose heart, everybody in it aims badly |
| Bomb disposal kit | 1              | Makes a bomb safe, and disarms a trapped door in a third of the time          |
| Wall microphone   | 1              | Hears exactly who is within eight metres behind any wall, steel doors or not  |
| First aid kit     | 1              | Gets one wounded officer back to full strength, and treats hostages faster    |
| Corner mirror     | 1              | Shows what is near round a corner or open doorway, without stepping out       |
| Throwable camera  | 1              | Thrown into a spot, shows everything within eight metres. It can be broken    |
| Smoke grenade     | 1              | Nobody sees or aims through the cloud, cameras and snipers included           |
| Gas mask          | 1              | Keeps tear gas out: no choking and no spoiled aim                             |

The beanbag shotgun is a weapon choice. It knocks people over and never wounds, but the rules of engagement still apply to it. The pepper-ball gun works the same way: it blinds people for a shorter time, armoured or not, and wears down their will to fight.

The breaching shotgun shoots the lock out of a door at once, but everyone hears it, and a wedge or steel holds. Unlike the ram it takes no slot, but it is a poor gun beyond three metres.

The suppressed submachine gun is heard about six metres away instead of 24, and is less accurate at a distance.

Every gun that wounds can be loaded with other rounds, chosen for each officer. Armour-piercing rounds ignore armour, but can go through and hit whoever stands behind. Hollow-points do one hit more where there is no armour, so fewer suspects live to be arrested, and armour stops half of them. The numbers are `GEAR.pierce` and `GEAR.hollow`.

Everyone also carries light sticks, which take no slot and never run out. `T` drops one to mark a room: you leave it where your plan ends, and a pair drops it on top of whatever else it is doing. You, Blue and Green also mark every room you clear. Its glow stays on the map when nobody is there to see it, but it does not show who walks in. Suspects take no notice.

The equipment screen (`src/equipment.ts` in the game) always fits the window: a tab for each kind of equipment, and only the open list scrolls. Every weapon, armour and item needs a drawing in `src/gear-icons.ts`. More than half are from [game-icons.net](https://game-icons.net), under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). That licence asks for credit, so each of those names its artist there and says if it was changed, and the mission select shows the credit. The others were drawn for this game.

The equipment screen also lists what later versions will bring, locked, from `LATER` in `src/gear.ts`. Those pieces have no rules yet. `COMING` in `src/campaign.ts` says which planned mission is meant to give each one.

### Adding a map

A new map needs only map files:

1. Describe the layout in `packages/rules/src/maps/`, and add it to the list in `index.ts` there.
2. Describe its story in `packages/game/src/maps/`, and add it to the list in `index.ts` there.

3. Give it a place in `CAMPAIGN` in `packages/rules/src/campaign.ts`.

To try a map without completing the ones before it, add `?all` to the game's address. Every mission is then open, and nothing is recorded as completed.

Then run `npm test`, which checks every map in the list: that all of it can be reached, that doors work from both sides, and that everyone starts on open floor. Kinds of furniture and decoration are drawn in `packages/game/src/art.ts`, so a new kind needs a drawing there.

A map can also set conditions: `WOUNDED` (a clock), `WATCHERS`, `WINDOWS`, `MUSIC` (hides footsteps until it is cut), `CARRY` (how far footsteps carry) `VOID` (an opening upstairs that people see and shoot down through), `THIN` (inside doors give at the first kick, and let sound through) `RELEASE` (the desk that unlocks every door of the kind `steel`) and `GAS` (how many suspects out of 100 carry tear gas and a mask; the leader always does). `LENDS` gives every officer an item for that mission without taking a slot. Furniture of the kind `glass` stands in for a glass wall: people see and shoot through it, and nobody can walk through. `BASEMENT` puts the second floor underground. `SPAWNS.armoured` says how many suspects out of 100 wear armour. Rooms may lie outside `SHELL`: they are open to the sky, like the motel's walkways and car park. `packages/game/src/conditions.ts` puts them into words, for the briefing and for the panel over the map (`status.ts`).

### Objectives

Every mission asks the team to secure the suspects and keep the hostages alive. A map can add its own under `GOALS`:

    GOALS: [
      { kind: 'bomb', name: 'the bomb', turns: 120, at: [[0, 6, 9], [1, 4, 3]] },
      { kind: 'witness', name: 'the witness', at: [[0, 14, 9]] },
      { kind: 'arrest', name: 'Victor Hale', who: 'leader', optional: true },
      { kind: 'evidence', name: 'the code list', at: [[0, 26, 22]], optional: true },
    ],

Each attempt draws one of the spots in `at`: floor, x, y. Give the game's map file one briefing text for each of them, under `goals`, in the same order.

- **bomb**: goes off after `turns` turns, which fails the mission. Making it safe takes a bomb disposal kit and 6 seconds, and work done stays done.
- **witness**: one of the hostages. Once an officer has reached them, they walk out alone, only through rooms the team has cleared. The mission fails if they die.
- **arrest**: one suspect with a name, who has to be taken alive.
- **evidence**: lies somewhere until an officer finds and bags it. Pairs bag what they find while they clear.

A mission is complete when every suspect is secured and every objective without `optional` is done. Optional ones only add points (`TASK.bonus` in `numbers.ts`), so a score can pass 100. If only optional ones are left, the player can go on looking or finish. The rules are in `packages/rules/src/turn/goals.ts`.

### Light

Each map describes its own light in its story, under `light`. It is only for show and never changes what the team can see.

    light: {
      ambient: ['#4c5870', '#65616e', '#5c5a68'],   // where no lamp reaches: outside, ground floor, upstairs
      dark: '#101116',                              // over what the team can't see
      wall: '#3d3d47',
      lamps: [
        [0, 6.5, 5, 5, '#ffb45e'],                  // floor, x, y, reach, colour
        [0, 3.6, 11.5, 6.5, '#6fb2ff', 'tv'],       // and how it behaves: tv, tube, fire, beat or sweep
        [0, 9, 9, 6, '#ff4fd8', 'sweep', 'music'],  // and a group, for lamps that go out together
      ],
    },

Positions are in tiles, and the middle of tile (6, 5) is 6.5, 5.5. The floor is multiplied by the ambient colour and lamps add to it, so keep the ambient dark enough for lamps to show. Walls and shut doors stop light, and glass lets it through. `switchLamps(group, on)` in `light.ts` puts a group out or lights it again.

The flash, dust and shake of big moments are in `impact.ts`. Players can turn flashing and shaking off, in the briefing and in the settings. Anything new that flashes or shakes must ask `effects.on` first, and must never flash more than three times a second. Anything new that moves by itself must ask `motion.less`, also in the settings. Animations in CSS stop by themselves.

## Tests

    npm test               all checks
    npm run typecheck
    npm run format         tidies the code
    npm run balance -- 30  plays 30 missions for each way of entering and reports how they went

One test compares play with a recording made on version 0.1. When you change the rules on purpose, record again with `npm run record -w @kcb/rules`.

Pull requests are tested. Every push to `main` is tested too, then put on GitHub Pages.
