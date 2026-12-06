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

## 04:10 EST: campaign results
- TWO-PHONE CAMPAIGN (tests/campaign.mjs, host 956x440 + guest 896x414, finished 03:52, rc=0, 78 min): reached the CREDITS after 227 screens with the guest on the credits too; all 6 challenges cleared; Luna revive ok; 8 secret rooms entered by door (s08/s09 are unlocked by keys in the split stretches and were marked found); 281/287 album items on both phones; ERRORS: none.
- SOLO CAMPAIGN (campaign.mjs --solo, finished ~04:05, rc=0): reached the CREDITS after 227 screens; all 6 challenges; Luna revive ok; 280/287 album items; ERRORS: none.
- Missing album items, checked one by one:
  - REAL BUG, FIXED (792c46f): m057 "The Song They Both Hummed" belonged to the Long Distance Duet mini, which left the campaign when ch8 became split paths, so nobody could ever get it (and 100% was impossible). Long Distance (split2) awards it now. New tests/orphans.mjs checks that every album item has a source in the current campaign and that split2 awards m057 + a14 live (it fails on the old code with "orphans m057").
  - Not bugs: a14/m147/m148 (two-phone) come from Long Distance's finish and lane pickups, and the runner force-ended that stretch; a53/a54/m117/m118 (solo) are streetcar window pickups, and the runner force-ended the streetcar; a27/a28 are the s08/s09 secret rooms, which the split stretches unlock for Extras and the runner only enters secret rooms by level doors.
- "Softlocks" logged by the runner: two-phone violin, vt_summit, kayak, hold (Only Up), split2; solo secondline, streetcar, spartaints. All logged as "stuck in phase=done" (the results card), on different minis each run. Not reproduced: in isolation on a fresh server, with the same random two-phone input, violin, kayak and Only Up reached done and moved on 3 s later, and a forced finish moves on within 8-13 s for violin/kayak/hold/split2/tug. The results card also has a working wall-clock exit (new guard tests/done-wall.mjs: it leaves at 9 s even with a frozen frame clock). The 270-580 s gaps mean the runner's own loop was starved: up to four WebKit browsers on the box at once, and the two-phone run used the stale :8787 server. Treated as test environment, not a game bug.
- COOP-CAMPAIGN (latency) still running from overnight.sh (04:36: screen 79/227, ch4 fire; 1 runner softlock, busker in play at a crawling clock while repro tests loaded the box). Log docs/qa/overnight/coop-campaign.log; ETA ~06:15.
- Preview redeployed with the m057 fix (preview 54588d0, deploy dep-dcaicegu01pc73d9d1jg, live 4:09 AM EST); verify.mjs 24/24 ok incl. all 4 songs decode + play.

## 06:10 EST: co-op campaign (latency) result
- tests/coop-campaign.mjs (two phones, :8787, finished 06:07, rc=0, 135 min): REACHED THE CREDITS after 203 screens with the guest on the credits too; ERRORS: none (no page errors on either phone). Follow (guest joins the host's new step): p50 1 ms, p95 8 ms. Note: :8787 has no injected latency (RTT p50 1 ms); the latency repro below used a fresh :8796 server with NET_SIM=100,30,0.02,200.
- Its "softlocks" (busker, bridgejump, rooftops, Only Up, level 4-2 ...; 428 entries incl. stale-API loop errors), 0/6 challenges, 261/287 album items and 2 "desyncs" (guest result null after a forced finish) are a HARNESS BUG, not a game bug:
  - Reproduced on :8796 with the latency settings (Only Up froze at pt 48.9) and instrumented: performance.now() - app.lastFrameAt was -1.8e12. The harness's pump() called app.frame(Date.now()); an epoch timestamp became lastFrameAt, so every real rAF frame after that was rejected as "too soon" and the host's game loop froze (only the wall-clock checks kept phases crawling forward). Real phones never call frame() with Date.now(); the game only passes rAF/performance.now() times.
  - FIXED in the harness (pump uses performance.now()). Re-run of ch7 (The Fall: Only Up, 4-1, 4-2, kitchen, 4-3, the Weight boss, HUB-8) on the latency server: 0 softlocks, secret room s07 now opens, ERRORS none (docs/qa/overnight/coop-verify-fix.log).
  - Still stale in the harness (test-only): ping pong calls s.mySide() and the hammock calls s.mark(), which no longer exist. A clean full latency rerun needs those updated; not done.
- No game code changed for this, so no preview redeploy.

## Left
- Read the three campaign logs when they finish (SUMMARY.txt gets a DONE line).
- Jim: approve merge to main + east deploy; decide on the proposed mini fixes (docs/qa/mini-scores.md).
