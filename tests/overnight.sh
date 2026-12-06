#!/bin/bash
# Overnight verification run (Dec 6): every suite in sequence, one log per suite, summary in docs/qa/overnight/SUMMARY.txt
cd "$(dirname "$0")/.."; OUT=docs/qa/overnight; mkdir -p $OUT; U=http://127.0.0.1:8787/
run() { local name=$1 to=$2; shift 2; local t0=$(date +%s); timeout $to node "$@" > $OUT/$name.log 2>&1; local rc=$?; local dt=$(( $(date +%s) - t0 ));
  local f=$(grep -cE '^(FAIL|fail)' $OUT/$name.log); echo "$(date '+%H:%M') $name rc=$rc fails=$f ${dt}s | $(tail -1 $OUT/$name.log | cut -c1-120)" >> $OUT/SUMMARY.txt; }
: > $OUT/SUMMARY.txt
for t in smoke mechanics cap buttbump spicy jump-sfx jump-sfx-online passport ring kayak climb polish-shots streetcar-zoom hypo-ring jewel-niagara paths ch8-split escape luna-cat companions eggs gate fall touch menus; do run $t 900 tests/$t.mjs $U; done
run minis 1200 tests/minis.mjs $U
for t in online online-minis online-minis2 online-story online-companions online-billiards paths-online pont-online violin-online spartaints-two-phone tug-together; do run $t 1200 tests/$t.mjs $U; done
for t in boss-guns boss-curve storm-split stun-lite; do run $t 1200 tests/$t.mjs $U; done
for t in reach keepsakes allstages ui-overlap pacing-estimate story-order; do run $t 1800 tests/$t.mjs $U; done
run music-exclusive 3600 tests/music-exclusive.mjs $U
run perf-coop 1200 tests/perf-coop.mjs $U overnight
run perf-scenes 2400 tests/perf-scenes.mjs --engine webkit --vp 956x440 --dpr 3 --tag overnight-956 --url $U
run coop-direct 1200 tests/coop-direct.mjs $U overnight
run campaign 10800 tests/campaign.mjs $U
run coop-campaign 10800 tests/coop-campaign.mjs $U overnight
echo "DONE $(date '+%H:%M')" >> $OUT/SUMMARY.txt
