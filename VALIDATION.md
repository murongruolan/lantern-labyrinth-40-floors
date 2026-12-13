# v2 validation

Validated locally on December 13, 2026 using Node.js 22.23.4, installed desktop Chrome in headless mode, and Playwright 1.66.0.

- Unit tests: **8 passed, 0 failed**. Includes the advertised counts, exact README/in-game title agreement, all eight grid sizes, real hunter chase/stun behavior, 120 generated-floor reachability cases, deterministic generation, monotonic fog, a complete campaign, damage and save restoration.
- Browser UX regression: **10 checks passed**. Exact mouse routing, 1280x800 HUD fit, paused atlas simulation, opaque 455px square atlas with dimmed/blurred world, enlarged body text, Z focus camera, 36 field-guide entries, WebAudio, save/reload/resume, daily UTC seed/chapter selection, and 1024x768 HUD/minimap visibility.
- Full headless campaign: **40/40 floors, 80 keys, 24/24 relics**, all final boss seals activated, actual victory screen reached, and a saved personal-best ghost loaded on retry. Exact time, steps, deaths and per-floor chronicle are in the handoff's machine-readable browser report.
- **0 page/console errors, 0 external requests, 0 failed requests.** The driver reads diagnostics only to plan routes. Every action is a normal keyboard/mouse input; Playwright advances the real update loop with its simulated clock. No game-state injection, fabricated timer or screenshot post-processing.
- Four real **1280x800** JPEG captures, each below **262,144 bytes**: Emberglass with at least three visible hunters and a genuine pursuit; a 42-65% charted Drowned atlas; an Amethyst switch/key puzzle using the focus camera; and the Eclipse boss floor's full-campaign victory. CSS transitions finish before capture. All retain run counters, explored minimap and an exit marker.
- Atlas/victory dialogs use opaque panels. The world behind them is dimmed and blurred. The HUD is larger and the maze grows each chapter from 25x25 to 39x39, with stronger biome colors, lantern bloom, atmospheric motes and luminous exit stairs. No extra content counts were invented.
- The full browser report records SHA-256 hashes for all ten game files. Packaging verifies those exact bytes, then creates two fresh outputs and compares every output file byte-for-byte.
- The unchanged official vendor helper has SHA-256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`. Its working-tree bytes and Git blob match the kit copy.
- Official kit preflight: **ok=true, zero failures; 16 pass, 7 skip, 5 submission-only**. The final commit-specific receipt and authentic three-session transcript bundle accompany `handoff/v2/`. The site's ownership, intake and game-grade decisions are not local check results.

The v1 tag and v1 handoff are preserved. A teammate's ownership-file commit on remote main was fast-forwarded and retained unchanged. No bounty entry, sign-in or submission was performed by this builder; Qingran owns those actions.
