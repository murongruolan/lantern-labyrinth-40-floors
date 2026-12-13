# LABYRINTH OF A THOUSAND LANTERNS - 8 Biomes, 40 Floors, 12 Hunters, 24 Relics

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Rank](https://make.fun/badge/best-maze-game-20261212-1200/murongruolan/lantern-labyrinth-40-floors/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Reward](https://make.fun/badge/best-maze-game-20261212-1200/murongruolan/lantern-labyrinth-40-floors/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

An original offline maze expedition on a floating stone atlas. Carry a warm lantern through an enormous isometric labyrinth; the light you carry permanently charts the living minimap. Recover two brass keys, lower an ancient wall, escape through the locked sun gate, and descend toward the Lantern Eater.

All artwork is drawn by our own Canvas renderer. Every sound is synthesized with WebAudio. No downloaded art, fonts, music, engine, tracking, remote API, or game-time external request. The game is static JavaScript, HTML and CSS, with no build step or runtime dependency.

## Play

Requires Node.js **22.18 or later** and desktop Chrome. From the repository root:

```sh
node serve.ts
```

Open `http://127.0.0.1:8080`. Alternatively, serve `game/` with any static HTTP server. ES modules need HTTP; double-clicking `index.html` with a `file:` URL is not supported.

| Control | Action |
| --- | --- |
| WASD / arrow keys | Move one tile, or hold to walk |
| E | Operate a nearby switch, unlock a gate, rekindle a seal, or descend on the exit |
| Space | Lantern burst: stun nearby hunters and temporarily reveal a wider area |
| M | Open/close the explored atlas; the run pauses |
| J | Field guide: all hunter behaviors and relic effects |
| Escape | Pause/back |
| Click a revealed floor tile | Walk the shortest known path; unknown corridors require exploration |
| Sound button | Enable/disable synthesized audio |

Choose a five-floor **Chapter Expedition** in any biome, the full forty-floor **Grand Descent**, or a five-floor **Daily Lantern** using the current UTC date as its seed. Each is a complete, timed run with its own end screen. Custom seeds replay the same layout. Saves and personal-best ghosts stay in localStorage on this browser and origin; no online leaderboard is implied.

## What is actually here

- **8 biomes**, each covering five consecutive floors: Verdant Archive, Emberglass Foundry, Drowned Athenaeum, Amethyst Sepulchre, Ivory Observatory, Rustwind Necropolis, Frozen Meridian, and Eclipse Citadel.
- **40 procedural floor specifications**, not forty hand-drawn maps: seeded spanning-tree mazes, biome-specific loop density and palette, 25x25 / 27x27 / 29x29 grids, increasing populations, and deliberately placed keys, switches, shortcuts and exit gates. There are five recurring floor themes per biome.
- **12 hunter types**, with different cadence, damage, sensing radius and patrol/chase/line/ambush/orbit/trail/flee behavior. Between 4 and 11 hunters populate a floor. Their names, silhouettes and rules are listed in the field guide.
- **24 collectible relics**, three per biome, with real stacking effects on light, exploration, vitality, movement, damage resistance or lantern burst. The campaign can recover all 24.
- **80 brass keys** across the forty-floor campaign; each gate needs both keys from its own floor. Every floor has an E-operated switch that lowers a wall and opens a shortcut.
- Vent cycles, flood slowdown, damaging unstable tiles and frost slowdown add hazards. The last floor is a **boss labyrinth**: rekindle three seals to defeat the Lantern Eater's gate lock while avoiding its periodic aura. It is an environmental boss encounter, not a separate combat game.
- Persistent exploration fog, visible exit markers, a full atlas, steps/keys/deaths counters, a continuously timed run, and a five- or forty-row floor chronicle.
- Death rekindles you at the entrance with **+15 seconds**; collected keys and relics remain. Gold requires no deaths and under 2:30 per floor; silver is under 4:30 per floor; otherwise bronze.
- Personal-best route recording and translucent **speed-run ghost** replay for the same seed, mode and starting chapter. Save/resume, sound toggle, keyboard focus states and reduced-motion support.

The title's thousand lanterns is the expedition's story, not a claim of one thousand distinct models or authored levels.

## Source map

| File | Responsibility |
| --- | --- |
| `game/src/content.js` | Biomes, floor recipes, hunter definitions, relic effects, seeded RNG |
| `game/src/maze.js` | Connected maze generation, objective placement, BFS routes, exploration fog |
| `game/src/expedition.js` | Run state, movement, gates/switches/seals, AI, hazards, relics, medals, saves |
| `game/src/renderer.js` | Original isometric stone diorama, lantern lighting, entities and map rendering |
| `game/src/main.js` | Input, UI, dialogs, daily seed, local saves, ghost playback and game loop |
| `game/src/sound.js` | Original WebAudio oscillator effects |
| `game/index.html`, `game/style.css`, `game/layout.css` | Accessible controls and complete dashboard |
| `main.ts` | Official output packager and deterministic `buildDossier` call |
| `vendor/makefun-game.ts` | Unmodified official competition helper |
| `tests/maze.test.mjs` | Content, reachability, determinism, complete campaign and state tests |
| `tests/browser-playthrough.mjs`, `tests/browser-ux.mjs` | Headless Chrome full-campaign and UI regressions |

## Test and package

```sh
node --test tests/maze.test.mjs
```

Optional browser regression tools (development only; not loaded by the game):

```sh
npm install --no-save --package-lock=false playwright@1.66.0
npx playwright install chromium
node tests/browser-ux.mjs
node tests/browser-playthrough.mjs
```

Keep `node serve.ts` running in another terminal. To use installed Chrome instead, set `CHROME_EXECUTABLE` to its absolute executable path. `PLAYWRIGHT_MODULE` may point to an already installed Playwright module; `LANTERN_BASE_URL` overrides the default local server. Tests write to ignored `out/browser/`, never overwrite the submitted captures. The campaign driver plans routes from read-only diagnostics but only acts through keyboard/mouse input; it does not inject game state. Playwright's simulated clock advances the same update loop and preserves the resulting run counters; captured times are game simulation time, not the test's wall-clock duration.

Packaging needs no dependency install. Set `MAKEFUN_OUTPUT_DIR` to an empty destination, then run:

```sh
node main.ts
```

The output contains `game/`, four browser-rendered `screenshots/`, and the official `dossier.json`. Without that variable the official `/output` path is used. Repeated packaging of the same sources produces the same dossier bytes.

The four screenshots are unedited 1280x800 Chrome captures: lantern-lit exploration with hunters; a partly explored atlas; an actual wall-switch/key/gate puzzle; and a real run's medal, counters and floor-by-floor chronicle. All retain the HUD and minimap. Their provenance and browser results accompany the version handoff.

## Provenance and license

Created for the make.fun maze bounty during its December 12-13, 2026 competition window, in a newly created repository. No previous contest code or third-party game assets were reused. Original code and art are MIT licensed; see `LICENSE`. The official vendor helper is supplied unchanged from the public kit. README badges are remote documentation images only; they are **not** referenced by the offline game.
