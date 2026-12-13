# LABYRINTH OF A THOUSAND LANTERNS - The Dark Steals Your Map Back: 40 Named Floors, 8 Biomes, 20 Hunters, 40 Relics, 5 Tools, 16 Traps, Hidden Vaults, Lantern Eater Boss, 30 Achievements, Daily Seed & Ghost Races

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Rank](https://make.fun/badge/best-maze-game-20261212-1200/murongruolan/lantern-labyrinth-40-floors/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Reward](https://make.fun/badge/best-maze-game-20261212-1200/murongruolan/lantern-labyrinth-40-floors/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

An original offline maze expedition on a floating stone atlas. **The dark steals your map back.** Light-Eaters erase charted tiles as they move; the floor 40 Lantern Eater devours whole patches of your atlas. Follow your glowing gold footsteps and white chalk junction marks, replenish your lantern oil, and re-light the stolen corridors. Recover two brass keys, lower an ancient wall, escape through the locked sun gate, and descend toward the Lantern Eater.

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
| L | Lifetime statistics and all 30 achievement badges; pauses the run |
| Z | Toggle full-maze overview / default 165% player-centered focus camera |
| 1 / Chalk | Mark the current junction in the world, minimap and atlas; unlimited |
| 2 / Flare | Reveal/re-light a 13-tile radius and restore 15 oil; one charge |
| 3 / Compass | Show the actual exit bearing for 8 seconds; one charge |
| 4 / Pick | Break an adjacent cracked vault wall; invalid targets consume nothing |
| 5 / Bell | Stun hunters within 7 tiles for 6 seconds; one charge |
| Escape | Pause/back |
| Click a revealed floor tile | Walk the shortest known path; unknown corridors require exploration |
| Sound button | Enable/disable synthesized audio |

Choose a five-floor **Chapter Expedition** in any biome, the full forty-floor **Grand Descent**, or a five-floor **Daily Lantern** using the current UTC date as its seed. Each is a complete, timed run with its own end screen. Custom seeds replay the same layout. Saves and personal-best ghosts stay in localStorage on this browser and origin; no online leaderboard is implied.

## What is actually here

- **8 biomes**, each covering five consecutive floors: Verdant Archive, Emberglass Foundry, Drowned Athenaeum, Amethyst Sepulchre, Ivory Observatory, Rustwind Necropolis, Frozen Meridian, and Eclipse Citadel.
- **40 uniquely named procedural floors**, not forty hand-drawn maps: seeded spanning-tree mazes, biome-specific loop density and palette, eight growing grid sizes from **25x25 to 39x39**, increasing populations, and deliberately placed keys, switches, shortcuts and exit gates. The final labyrinth has **2.43x the tile area** of the first. Each floor name appears in both rail and floor caption.
- **20 hunter types**, each with a unique silhouette, color and AI rule: patrol, chase, orbit, charge, ambush, corridor sight, ranged beam, flee, clockwork phase, trail tracking, stalking, relentless pursuit, teleport, light-eating, splitting, interception, territorial guard, mirror movement, rallying allies and lantern mimicry. Floors begin with 4-11 hunters; Split Slime can create one smaller offspring per parent, bounded by a 24-creature floor cap.
- **40 collectible relics**, one per floor, with real stacking effects on light, exploration, vitality, cadence, resistance, burst healing/reach/stun/cooldown, tonic healing, stealth, vault interaction reach, seal healing and post-hit grace. The campaign can recover all 40.
- **80 brass keys** across the forty-floor campaign; each gate needs both keys from its own floor. Every floor has an E-operated switch that lowers a wall and opens a shortcut.
- **16 traps**, two per biome: grasping roots, venom pollen, lava vents, cinder jets, floods, whirlpools, crystal spikes, resonant shards, astral beams, clockwork teeth, wind gusts, collapsing bridges, sliding ice, falling icicles, eclipse rifts and wick siphons. They apply real damage, slowing, displacement, hunter attraction or burst drain. Cycles are active for 1.4 seconds and quiet for 2.6 seconds.
- **Hidden vaults** behind a cracked wall: press E at the fractured gold stone, enter the concealed room, and receive 40 vitality plus a refreshed burst. Each vault rewards only once. The atlas marks an opened room in gold without revealing it beforehand.
- A visible, horned **Lantern Eater boss creature** occupies the center of floor 40's open arena, with three glowing seal links. Rekindle the three independent seals to stop its periodic close-range exhalation and release the exit. This is a seal-and-survival boss, not an HP-based combat encounter.
- **30 persistent achievements and a lifetime statistics page**, tracking floors, steps, wins, keys, distinct relics, vaults, bursts, time and deaths across expeditions without double-counting reloads. Achievements unlock from actual run counters; the finish card displays earned badges.
- Persistent exploration fog, visible exit markers, a full atlas, steps/keys/deaths counters, a continuously timed run, and a five- or forty-row floor chronicle.
- Death rekindles you at the entrance with **+15 seconds**; collected keys and relics remain. Gold requires no deaths and under 2:30 per floor; silver is under 4:30 per floor; otherwise bronze.
- Personal-best route recording and translucent **speed-run ghost** replay for the same seed, mode and starting chapter. Save/resume, sound toggle, keyboard focus states and reduced-motion support.

## v5: final safe polish

- The complete bottom controls row has a 6px viewport margin at 1280x800 and 1024x768; the five-tool hotbar retains its 57px height. The journal shows its latest entry with a clean single-line ellipsis rather than clipping a wrapped line.
- Finish-card tile totals are **unique per run, keyed by floor and tile**. Repeated theft/re-light cycles at the same coordinate do not inflate either total. The live minimap/atlas counter still shows tiles **currently** forgotten; the banner records that live count at the event. These intentionally differ from the unique run totals. Walking, flares, bursts, switches, vault reveals and forced movement all use the same re-light accounting.
- The boss screenshot is captured through normal play after using saved flare charges, with 40-70% oil; no state injection or image editing. All four captures come from the final full forty-floor campaign.
- v5 uses independent `lantern-save-v5`, `lantern-ghost-v5:` and `lantern-lifetime-v5` storage, preserving submitted v4 data and avoiding reuse of legacy inflated counters. The title and implemented content counts are unchanged. No new features.

## v4: the dark steals your map back

- **Shadow theft is real state loss, not a cosmetic fog overlay.** Light-Eaters remove previously charted tiles within three tiles of their path; the unsealed floor 40 boss does so within seven tiles every 2.5 seconds. Both maps show dark violet smudges and an exact `TILES FORGOTTEN` counter. Walking back, flares, switches and lantern bursts can re-light affected tiles. Chalk marks survive theft to help reconstruct your route. Sealing the boss stops its theft.
- **Five actual tools**, usable through number keys or the illustrated bottom hotbar. Finite tools start with three charges, gain one on each new floor, and cap at nine. Chalk is unlimited. The original E vault interaction remains available as a slower-to-discover alternative; the pick is a dedicated shortcut to that action.
- **Lantern oil** drains 0.45 per successful step. Three seeded, reachable oil flasks per floor restore 45 each, clamped to 100; flares restore 15, and a new floor guarantees at least 65. Empty oil reduces the actual reveal radius and visible lantern bloom; it never makes the campaign impossible. The unsealed boss also steals four oil per theft pulse.
- **Score and combos:** keys are 150 base points, relics 225, and vault treasure a fixed 500. Consecutive scored pickups within 12 seconds build a multiplier, capped at x5. Floor clears award 300 plus five points per remaining second below 180 seconds. A blocked wrong turn costs +3 seconds with a two-second repeat guard. Floating score feedback, the top SCORE counter and the actual finish card all use the same run score.
- Default close follow camera, approximately doubled player/hunter sprites, 14px HUD body text, a glowing gold direction-arrow trail, durable white chalk circles and 2.8-second solid serif event panels make current action visible without opening the guide.
- v4 uses separate `lantern-save-v4`, `lantern-ghost-v4:` and `lantern-lifetime-v4` browser storage. No v3 saves, ghosts, tags or handoff artifacts are changed.

The title's thousand lanterns is the expedition's story, not a claim of one thousand distinct models or authored levels.

## v3: named depths, living threats and a lasting legacy

Solid atlas and victory surfaces isolate text from the dimmed, blurred world behind them. The living atlas is a large, high-contrast biome-colored map; victory brings a luminous medal, all five run counters, and a scrollable forty-floor chronicle. HUD body text is approximately 25% larger than v1, while counters remain bold and legible at 1280x800.

Each successive chapter adds two tiles to both maze dimensions. A seven-tile starting lantern radius, cached three-sample wall occlusion with soft shadow edges, layered warm torch bloom, luminous exit stairs, embers, bubbles, crystal motes and spores distinguish the environments. Readable hunter silhouettes and pursuit markers reflect actual AI decisions, not injected screenshot poses. The Z focus camera offers a closer view without replacing the full-maze overview or explored minimap. The medal has a separate, explicitly spaced label; the right rail reserves a scrollable journal above its always-visible controls.

## Source map

| File | Responsibility |
| --- | --- |
| `game/src/content.js` | Biomes, floor recipes, hunter definitions, relic effects, seeded RNG |
| `game/src/maze.js` | Connected maze generation, objective placement, BFS routes, exploration fog |
| `game/src/expedition.js` | Run state, movement, gates/switches/seals, AI, hazards, relics, medals, saves |
| `game/src/shadow.js` | Five tools, oil supplies, shadow theft, relighting, score and combo rules |
| `game/src/renderer.js` | Original isometric stone diorama, lantern lighting, entities and map rendering |
| `game/src/v3-render.js` | Twenty hunter silhouettes, animated traps, soft wall occlusion, visible boss and vaults |
| `game/src/progression.js` | Idempotent lifetime accumulation and earned achievement badges |
| `game/src/main.js` | Input, UI, dialogs, daily seed, local saves, ghost playback and game loop |
| `game/src/sound.js` | Original WebAudio oscillator effects |
| `game/index.html`, `game/style.css`, `game/layout.css`, `game/v2.css`, `game/v3.css`, `game/v4.css` | Accessible controls, opaque dialogs and readable dashboard |
| `main.ts` | Official output packager and deterministic `buildDossier` call |
| `vendor/makefun-game.ts` | Unmodified official competition helper |
| `tests/maze.test.mjs`, `tests/v3.test.mjs`, `tests/v4.test.mjs`, `tests/v5.test.mjs` | Content, reachability, campaign, progression, tools, oil, score, theft, saves and marker-layout regressions |
| `tests/browser-v5.mjs`, `tests/browser-ux-v5.mjs`, `tests/browser-performance-v5.mjs` | Current full campaign, screenshot provenance, input/UI regressions and unclocked frame cadence |

## Test and package

```sh
node --test tests/*.test.mjs
```

Optional browser regression tools (development only; not loaded by the game):

```sh
npm install --no-save --package-lock=false playwright@1.66.0
npx playwright install chromium
node tests/browser-ux-v5.mjs
node tests/browser-v5.mjs
```

Keep `node serve.ts` running in another terminal. To use installed Chromium/Chrome/Edge instead, set `CHROME_EXECUTABLE` to its absolute executable path. `LANTERN_BASE_URL` overrides the default local server. v5 tests write to ignored `out/browser-v5/`, never overwrite the submitted captures. The campaign driver plans routes from read-only diagnostics but only acts through keyboard/mouse input; it does not inject game state. Playwright's simulated clock advances the same update loop and preserves the resulting run counters; captured times are game simulation time, not the test's wall-clock duration. Older version drivers are retained for history; use browser-v5.mjs for this version.

Packaging needs no dependency install. Set `MAKEFUN_OUTPUT_DIR` to an empty destination, then run:

```sh
node main.ts
```

The output contains `game/`, four browser-rendered `screenshots/`, and the official `dossier.json`. Without that variable the official `/output` path is used. Repeated packaging of the same sources produces the same dossier bytes.

The four screenshots are unedited 1280x800 Chromium captures from one forty-floor campaign: **Emberglass** with three pursuing hunter types, a walked gold trail, chalk, a large event panel, tools and oil; its **atlas with actual stolen dark smudges**, an exact forgotten counter and persistent chalk; the **floor 40 Lantern Eater actively stealing light**, two lit seals and the third not yet bound; and the actual forty-floor victory with SCORE, a medal, stats and earned achievements. All retain the HUD and minimap. Their exact state, provenance and browser results accompany the version handoff.

## Provenance and license

Created for the make.fun maze bounty during its December 12-13, 2026 competition window, in a newly created repository. No previous contest code or third-party game assets were reused. Original code and art are MIT licensed; see `LICENSE`. The official vendor helper is supplied unchanged from the public kit. README badges are remote documentation images only; they are **not** referenced by the offline game.
