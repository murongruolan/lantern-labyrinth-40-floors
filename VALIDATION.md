# v1 validation

Validated locally on December 13, 2026 using Node.js 22.23.4, installed desktop Chrome in headless mode, and Playwright 1.66.0.

- Unit tests: 5 passed, 0 failed. Checks include all 40 floors across three seeds (120 generated floors), reachable locked-gate objectives, repeatable generation, monotonic fog, all 24 relics and an entire campaign.
- Browser UX regression: 7 checks passed. Exact clicked-tile routing, atlas pause, 36 field-guide entries, WebAudio toggle, save/reload/resume, daily UTC seed with chapter selection, and the HUD/minimap at 1024x768.
- Full browser campaign: all 40 floors completed with normal keyboard/mouse inputs; 7,365 steps, 80 keys, 24/24 relics, 3 deaths, 45 penalty seconds, final run time 29:40.5, silver medal. Final boss seals were activated and the end screen was reached. A personal-best ghost loaded on retry.
- Browser page/console errors: 0. External requests: 0. Failed requests: 0. Maze planning reads diagnostics; no game-state injection is used. Playwright advances simulated browser time through the normal update loop, not a fabricated timer.
- Four screenshots: actual 1280x800 JPEG browser renders, unedited. All retain timer, steps, keys, deaths, the explored minimap and exit marker. The completion capture is from the full forty-floor run above.
- Packaging uses only the official immutable helper. Its SHA-256 is `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`. Both the working file and committed Git blob match the public kit bytes.

Run the reproducible tests described in README. Machine-readable browser reports, final official check results, package hashes, and the authentic coding-session transcript bundle accompany the Qingran handoff. The official check is not the server's game grade; public ownership and remote commit checks occur at submission. No entry or submission was performed by the builder.
