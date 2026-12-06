# Overnight run, Dec 6 (status log, newest at the bottom)

Runner: tests/overnight.sh (every suite in sequence, logs in docs/qa/overnight/<suite>.log, one-line results in docs/qa/overnight/SUMMARY.txt).

## Done before the runner
- Jump sounds, Kayak 2D race, Passports rework, Ring build, rooftops/loading polish, mini scores (docs/qa/mini-scores.md), streetcar pinch zoom + sights, aging grid labels, storm-split de-flake. All committed with tests passing (see BUILD_PROGRESS.md).

## Runner results so far (01:45 EST)
- PASS: smoke, mechanics, cap, buttbump, spicy, jump-sfx, jump-sfx-online, passport, ring, kayak, climb, polish-shots, streetcar-zoom, hypo-ring, paths, ch8-split, escape, luna-cat, companions, gate, fall, touch, menus, online, online-minis, online-minis2, online-story, online-companions, online-billiards, paths-online, pont-online, violin-online, spartaints-two-phone, boss-guns, boss-curve, storm-split, keepsakes.
- minis.mjs: every mini reaches done except violin (its 120 s clock is longer than the test's 75 s loop; violin-online plays it to the end and passes).
- reach: all 57 levels/hubs/secrets/challenges reachable (exit, artifacts, keepsakes, secret doors) with UP=7. (The runner first passed the URL as the UP arg; rerun by hand.)

## Bugs found and fixed
- GAME: chapter 8's cap, hair tie and earrings (m308/t308/j308) had no hub after ch8 became split paths, so they could never be found, and the album crashed (info.key on null) on the His & Hers / Jewelry pages. They now sit on the Station Platform hub (lore matches it). Reach confirms they can be reached.
- tests: jewel-niagara (m420 comes from the Passports mini, not the cut), eggs (cap swap check uses a split-paths step), allstages (minis whose L has no gems), tug-together (waits out the 0.5 s intro tap guard).

## Left
- ui-overlap (running), pacing-estimate, story-order, music-exclusive, perf-coop, perf-scenes, coop-direct, campaign (two phones, full), coop-campaign (latency).
- Then: commit the shots, redeploy the preview, verify, report.
