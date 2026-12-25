# Changelog

## Unreleased

The game plays and looks the same as 0.1, on new foundations. Saves from 0.1 still open.

- The rules and the screen are now separate packages, written in TypeScript. The screen sends orders and gets back only what the team can see.
- Orders are checked before they are carried out.
- Fixed: the dotted line for a long walk, and the order in which D picks doors, could give away a door that a suspect had opened out of sight. The same went for a charge, wedge or lock on that door.
- Running the game from its files now takes `npm install` and `npm run dev`.

## 0.1 (25 December 2026)

The first playable version: one complete mission in a two-storey house, from briefing to score.

### What's in it

- **Simultaneous turns.** Plan while time is stopped, then everyone acts at once for five seconds. Every Go is final.
- **One officer and two pairs.** You control your own officer and give orders to Blue, Green or both by picking a door, a spot or a person.
- **Doors.** Look under, listen, open quietly, kick, blow or wedge them. Some are locked or trapped.
- **Line of sight.** You see only what your team can see, and suspects can set ambushes and lures.
- **Restraint.** Rules of engagement for each group, suspects who can surrender or fake it, and a score that rewards arrests over shots.
- **No two missions alike.** 5 or 6 suspects and 4 hostages start in new places each time, and there are three ways in.
- **Saves, replay of the last turn, and keys you can change.**

### Not in it yet

- An introduction for new players
- Phones and tablets
- Snipers, outside cameras and a mission clock
- Unlocks, officer customisation and online co-op

The rain recording is credited in `packages/game/public/audio/CREDITS.md`.
