# Keep Calm and Breach (working title)

A turn-based tactical game for the browser. You control one officer and command four AI teammates through a building to arrest suspects, protect hostages and get everyone out. Plan while time is stopped, then both sides act at once for five seconds. Restraint beats firepower.

Early development. There is no build step: open the pages below in a browser.

- `prototype/index.html`: a playable prototype of the turn system, with one room, one door and two suspects
- `maps/house/index.html`: the layout of the first map, a two-storey house, with a line-of-sight explorer

## Tests

    node prototype/engine.test.js
    node maps/house/house.test.js
