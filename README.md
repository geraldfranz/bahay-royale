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
| Space | Jump, climb, leave the plane, open the parachute |
| C | Slide while sprinting, or crouch |
| Left click / right click | Attack / aim |
| F | Pick up |
| R / Q | Reload / swap weapon |
| 4 / 5 / 6 | Armor plate / candy / liniment |
| H | Use the best healing item |
| V / L | First person / wide lens |
| P | Pause |

Phones and tablets get on-screen touch controls.

## Code

| File | What it does |
|---|---|
| `js/main.js` | Rendering, camera, input, HUD and the game loop |
| `js/game.js` | Rules, movement, bots, loot, armor and healing |
| `js/figures.js` | Characters and their animation |
| `js/guns.js` | Weapons and loot models |
| `js/plane.js` | The paper plane |
| `js/sala.js`, `js/cover.js`, `js/hiding.js` | The living room, its cover and the hideouts |
| `js/world.js` | Collision and bot paths |
| `js/kit.js`, `js/textures.js`, `js/sound.js` | Shape helpers, drawn textures and sounds |

Three.js is included in `vendor/` under its MIT license.
