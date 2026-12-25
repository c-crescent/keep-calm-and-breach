# Keep Calm and Breach (working title)

A turn-based tactical game for the browser. You control one officer and command four AI teammates through a building to arrest suspects, protect hostages and get everyone out. Plan while time is stopped, then both sides act at once for five seconds. Restraint beats firepower.

Version 0.1 ([what's in it](CHANGELOG.md)). One mission so far: a two-storey house, an armed man upstairs, and a family caught inside. Made for a desktop browser with a mouse and keyboard.

## Play

Play the latest version at https://c-crescent.github.io/keep-calm-and-breach/. To run it yourself, there is no build step: open `index.html` in a browser. Press `?` in the game for the keys, which you can change.

## Where things are

- `game/engine.js`: the rules. `resolveTurn(state, orders)` has no side effects and always gives the same result for the same orders. The numbers to tune are at the top.
- `game/ui.js`, `art.js`, `sound.js`, `style.css`: the screen, the drawing, the sounds (generated in the browser; the rain can use a recording at `game/audio/rain.mp3`) and the look
- `maps/house/house.js`: the layout, meant to be edited by hand. `details.js` holds the briefing, furniture and room notes. `index.html` shows the layout with a line-of-sight explorer.
- `prototype/`: the first one-room prototype, kept for reference

## Tests

    node maps/house/house.test.js
    node game/engine.test.js
    node game/engine.test.js balance 30

The last one plays 30 missions for each way of entering and reports how they went.

Every push to `main` runs the first two, then puts the game on GitHub Pages.
