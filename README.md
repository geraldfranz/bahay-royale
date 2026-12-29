# Bahay Royale

A small battle royale in the browser. Ten 5 cm tall Filipino characters drop from a paper plane into Lola's living room, loot household weapons and fight until one is left. All opponents are bots.

## Run it

The game is plain HTML and JavaScript with no build step, but it needs a local web server:

```
python -m http.server 8124
```

Then open http://localhost:8124.

## Controls

| Key | Action |
|---|---|
| W A S D | Move (W sprints on its own, hold Shift to walk) |
| Space | Jump, climb, leave the plane, open the parachute, honk while driving |
| C | Slide while sprinting (press again to keep sliding), or crouch |
| Left click / right click | Attack / aim |
| F | Swap for the gun on the floor, hold the karaoke mic, drive or leave the jeepney, turn its key |
| G | Character skill |
| R / Q | Reload / swap weapon |
| 3 | Throw a pulbos bomb (smoke) |
| 4 / 5 / 6 | Tapal (armor, up to three) / candy / liniment |
| H | Use the best healing item |
| V / L | First or third person / wide lens |
| P | Pause |

Everything except a second gun is picked up by walking over it.

Phones and tablets get on-screen touch controls.

## Things that happen in this house

- **Lola** walks through the sala twice a match, looks for little people and throws her tsinelas. Late in the match she sweeps the edges of the room, so the fight ends in the middle.
- **The electric fan** blows people and parachutes around, the sun goes down, and then there is a **brownout**.
- **Karaoke**: sing into the giant mic to see where everyone is, while everyone nearby hears you.
- **Skills**: each of the five characters has one, on G.
- **Muning** the cat sleeps beside the best loot. Crouch.
- **Pulbos bombs**: baby powder that nobody can see through, bots included.
- **A wind-up jeepney** that you can drive until its spring runs down.

To test one alone, add `?only=lola` (or `power`, `karaoke`, `skills`, `cat`, `jeep`) to the address. To start an event now, run `bahay.event('lola')` in the browser console; `sweep`, `fan` and `brownout` work the same way.

## Code

| File | What it does |
|---|---|
| `js/main.js` | Rendering, camera, input, HUD and the game loop |
| `js/game.js` | Rules, movement, bots, loot, armor and healing |
| `js/figures.js` | Characters and their animation |
| `js/chutes.js` | The random parachutes |
| `js/extras/index.js` | Runs the extras and decides when the big events happen |
| `js/extras/lola*.js`, `power.js`, `karaoke.js`, `skills.js`, `cat*.js`, `jeep.js`, `smoke.js`, `win.js` | One feature each |
| `js/guns.js` | Weapons and loot models |
| `js/plane.js` | The paper plane |
| `js/sala.js`, `js/cover.js`, `js/hiding.js` | The living room, its cover and the hideouts |
| `js/world.js` | Collision and bot paths |
| `js/kit.js`, `js/textures.js`, `js/sound.js` | Shape helpers, drawn textures and sounds |
| `js/sounds.js`, `sounds/` | The recordings used in the game: real cats, credited in `sounds/CREDITS.md` |

Three.js is included in `vendor/` under its MIT license.
