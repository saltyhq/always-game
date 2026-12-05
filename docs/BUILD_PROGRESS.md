# Build progress — approved batch (v60)

Resume rule: read this file, `git log --oneline -20`, then continue at the first unchecked item. Commit + push after each item.
Deploy: `trigger_deploy` on Render `srv-dca0r2ou01pc73biusl0` (always-game-east), then curl the changed JS to verify.
Perf rule: 60 fps on iPhone 15 / 16 Pro Max; `app._queue()` must run on every exit path of `frame()`.
Tests after each chunk: `node tests/smoke.mjs`, `node tests/audio-cues.mjs`, relevant scene test; `node tests/ui-overlap.mjs <url> - title` for UI.

Approved: 1 2 3 4 6 9 11 12 13 14 15 16 17 18 19 20 21 22 24 26 26a 27 28 29 31 32 33 34 35 36 37 38 39 40 41 + A (boss weapons) B (drunk stadium walk) C (Raven vote-to-skip + trim) D (roadside hammocks)
Not approved: 5 7 8 10 25 30. HOLD: 23 (no chapter reorder until Jim answers story questions).

## Status
- [ ] 41 loss bark
- [ ] 1 2 3 Luna (walks, no collar, smaller loaf, behaviors)
- [ ] C Raven vote-to-skip + trim
- [ ] 13 short Luna goodbye
- [ ] 14 17 B stadium sequence, Chrome, drunk walk
- [ ] 15 Kiss Cam mini
- [ ] 16 hand-in-hand crowd escape (NO-2)
- [ ] 18 NOLA pacing
- [ ] A boss weapons (3 guns)
- [ ] 26a David = Sarah's fight
- [ ] 11 Paranoia flashlight
- [ ] 28 Big Sal crane
- [ ] 32 Storm lightning rods
- [ ] 36 Collapse vines
- [ ] D roadside hammocks
- [ ] 19 hammock summit sunset
- [ ] 4 20 22 27 29 31 34 35 path types
- [ ] 6 9 12 21 24 26 33 minis
- [ ] 37 38 39 40 callbacks, Sarah, romance, mythic line
