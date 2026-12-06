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

## 01:58 EST update
- ui-overlap: 852x393 (1x and 3x) clean on every screen. 956x440: the Settings Back button sat in the home-indicator strip since the spicy row was added (also on 896). FIXED: tighter grid, "Auto-saved" note beside Back; re-audit 0 violations at all 7 sizes (docs/qa/overnight/settings-956.png). Remaining flags are false positives: violin "CHROME" nameplate under the opaque together-beat panel; overlapping "hic!" particles on 844 only (not a target phone).
- pacing per chapter (tests/pacing-estimate.mjs): ch1 27, ch2 21, ch3 35, ch4 20, ch5 39, ch6 21, ch7 27, ch8 13, ch9 18, ch10 32 min; about 4.2 h total. Logged in BUILD_PROGRESS.
- story-order ALL PASS; tug-together + allstages re-run ALL PASS / 0 FAIL after test fixes.
- campaign.mjs gained --solo (one phone + AI partner through the full flow) for the solo campaign run.

## 02:20 EST update
- music-exclusive: full walk, title -> all 157 campaign steps -> credits, plus rapid switches and pause/resume: never two songs at once. ALL PASS.
- perf-coop (WebKit, DPR 3, both phones on one box): solo 60 fps everywhere (p95 17 ms); co-op 49-58 fps, p95 22-27 ms (37+ fps), above the p95 >= 30 fps bar. Lowest: host in the David boss, 48.7 fps avg. Results docs/qa/perf-overnight.json.

## 02:50 EST update
- perf-scenes (WebKit 956x440 DPR 3): 103 scenes, median 61.1 fps, worst p95 24 ms, 0 slow scenes, 0 errors. Results docs/qa/perf-overnight-956*.
- coop-direct: failed in the runner only because the long-lived local test server on :8787 was started Dec 5 06:10 (before today's server changes). On a fresh server with the current code (:8795): ALL PASS (Direct on both phones 5-8 ms, still Direct in a level, forced drop falls back to the server with no reset, pickups still sync).
- PREVIEW REDEPLOYED: big-build ec6bdef merged into preview (caa44cf), Render deploy dep-dcagvprrjlhs739vjmlg live at 2:34 AM EST. https://always-game-preview.onrender.com verified: gate shows, wrong password rejected, songs 401 without the cookie, right password loads the game, all 4 songs fetch AND decode/play in the page (Hypotheticals 245 s, Simple Life 136 s, Over My Head 236 s, Purple Pills 307 s), all chapters unlocked, two clients join a room and the guest follows into a step, no page errors.
- Running: two-phone campaign (runner, :8787), solo campaign (campaign.mjs --solo, :8795), then coop-campaign.

## 03:05 EST: report sent; still running
- Two-phone campaign (runner, log docs/qa/overnight/campaign.log): past ch4 with no softlocks so far.
- Solo campaign (log docs/qa/overnight/campaign-solo.log, results tests/campaign-solo-results.json): into ch3, cleared the ch2 Paranoia boss (a test race there was fixed).
- coop-campaign (latency) starts after the two-phone campaign; results docs/qa/overnight/coop-campaign.log.
- mini-scores.md: streetcar moved 3 -> 4 now that the sightseeing pass is in.

## Left
- Read the three campaign logs when they finish (SUMMARY.txt gets a DONE line).
- Jim: approve merge to main + east deploy; decide on the proposed mini fixes (docs/qa/mini-scores.md).
