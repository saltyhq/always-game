import { OLD_LADY } from './names.js';
// Campaign data: acts, chapters, levels, bosses, secret rooms, challenges, artifacts and lore.
import { CUT_KEEPS, MINI_KEEPS, LEVEL_KEEPS, HUBS, HUB_LINES, ALL_KEEPS } from './keepsakes.js';
export const ACTS = ['ACT I: TOGETHER', 'ACT II: APART', 'ACT III: HOME'];

export const CHAPTERS = [
  { id: 1, gray: 0, act: 0, title: 'First Night', age: 'Age 27', music: 'ch1', color: '#ff9a7a',
    steps: [['cut', 'intro'], ['level', '1-1'], ['level', '1-2'], ['level', '1-3'], ['boss', 'pigeon'], ['cut', 'trail_walk'], ['cut', 'car_kiss'], ['cut', 'shooters'], ['mini', 'billiards'], ['cut', 'afterpool'], ['cut', 'lot_back'], ['cut', 'stars'], ['mini', 'stars'], ['cut', 'his_bag'], ['cut', 'frontstep'], ['cut', 'sleepover'], ['cut', 'ch1end'], ['cut', 'brewhaha'], ['mini', 'comedy'], ['cut', 'brewhaha_after']] },
  { id: 2, gray: 0, act: 0, title: 'Cloud Nine', age: 'Age 28', music: 'ch2', color: '#c8a0ff',
    steps: [['cut', 'rooftop'], ['level', '2-1'], ['level', '2-2'], ['cut', 'luna_meet'], ['cut', 'garage'], ['mini', 'pingpong'], ['level', '2-3'], ['cut', 'pv_usual'], ['mini', 'tug'], ['boss', 'paranoia'], ['cut', 'ch2end']] },
  { id: 3, gray: 1, act: 0, title: 'The Big Easy', age: 'Age 29', music: 'nola', color: '#ffb05a',
    steps: [['cut', 'nola_arrive'], ['level', 'NO-1'], ['cut', 'jewel_stall'], ['mini', 'jewel'], ['cut', 'trombone'], ['mini', 'secondline'], ['cut', 'saints_in'], ['cut', 'saints'], ['mini', 'kisscam'], ['cut', 'saints_leave'], ['level', 'NO-2'], ['cut', 'violin_spot'], ['mini', 'violin'], ['cut', 'bite'], ['cut', 'circus'], ['mini', 'busker'], ['cut', 'sc_board'], ['mini', 'streetcar'], ['cut', 'pont_arrive'], ['cut', 'pont_lobby'], ['cut', 'pont_roof'], ['cut', 'pont_room'], ['cut', 'sandwich'], ['mini', 'sandwich'], ['cut', 'sandwich_eat'], ['cut', 'nola_postcard']] },
  { id: 4, gray: 1, act: 0, title: 'Cold Cabin', age: 'Age 30', music: 'vermont', color: '#c8603a',
    steps: [['cut', 'vt_arrive'], ['level', 'VT-1'], ['cut', 'vt_cabin'], ['mini', 'fire'], ['mini', 'vtstars'], ['cut', 'vt_night'], ['level', 'VT-2'], ['cut', 'vt_summit'], ['level', 'VT-3'], ['mini', 'hammock'], ['cut', 'vt_sunset'], ['cut', 'vt_postcard']] },
  { id: 5, gray: 1, act: 0, title: 'Brooklyn Deli', age: 'Age 31', music: 'deli', color: '#9ae86a',
    steps: [['cut', 'niagara_border'], ['mini', 'passport'], ['cut', 'niagara_arrive'], ['cut', 'hottub'], ['mini', 'hottub'], ['cut', 'falls_in'], ['level', 'NF-1'], ['cut', 'zipline_wish'], ['mini', 'zipline'], ['cut', 'niagara_postcard'], ['cut', 'deli_arrive'], ['level', 'BD-1'], ['mini', 'couch'], ['cut', 'deli_home'], ['cut', 'office'], ['boss', 'david'], ['cut', 'quit'], ['cut', 'kayak_putin'], ['mini', 'kayak'], ['cut', 'bridge'], ['mini', 'bridgejump'], ['cut', 'fishing_spot'], ['mini', 'fishing'], ['cut', 'kayak_after'], ['cut', 'dogsit'], ['mini', 'dogs'], ['level', 'BD-2'], ['cut', 'luna_goodbye'], ['cut', 'deli_night']] },
  { id: 6, gray: 2, act: 0, title: 'Night Watch', age: 'Age 32', music: 'nightwatch', color: '#7ab0ff',
    steps: [['mini', 'loading'], ['cut', 'robbery'], ['mini', 'rooftops'], ['level', '3-1'], ['level', '3-2'], ['level', '3-3'], ['boss', 'kingpin'], ['cut', 'ch3end']] },
  { id: 7, gray: 3, act: 1, title: 'The Fall', age: 'Age 35', music: 'fall', color: '#c09070',
    steps: [['cut', 'thefall'], ['mini', 'hold'], ['level', '4-1'], ['level', '4-2'], ['cut', 'rockbottom'], ['mini', 'kitchen'], ['level', '4-3'], ['boss', 'weight'], ['cut', 'ch4end'], ['cut', 'goodbye']] }, // the end of summer: two trains, back to their parents' houses
  { id: 8, gray: 3, act: 1, capSwap: true, title: 'Separate Ways', age: 'Ages 37-39', music: 'ch5', color: '#90a8c8', // Jim t161u-t166u: their real present day. A couple years back at their parents' houses; Sarah works at Spartaints (still does), James drives a delivery route. Opens on Spartaints, then the split screen: two roads that intertwine, their nights together implied, and the halves merge as he pulls up in a van of their own
    steps: [['cut', 'years_later'], ['cut', 'spartaints_in'], ['mini', 'spartaints'], ['cut', 'spartaints_out'], ['mini', 'split1'], ['cut', 'phonecall'], ['mini', 'split2'], ['mini', 'split3'], ['cut', 'reunion']] },
  { id: 9, gray: 7, act: 2, future: true, title: 'Life on the Road', age: 'Someday (50)', music: 'road', color: '#ffc06a', old: true,
    steps: [['cut', 'road_start'], ['level', 'RD-1'], ['cut', 'road_diner'], ['mini', 'roadtrip'], ['cut', 'road_montage'], ['level', 'RD-3'], ['level', 'RD-2'], ['cut', 'road_postcard']] },
  { id: 10, gray: 9, act: 2, future: true, title: 'Overgrown', age: 'Someday (58)', music: 'overgrown', color: '#8ad070', old: true,
    steps: [['cut', 'overgrown'], ['level', '6-1'], ['level', '6-2'], ['cut', 'campfire'], ['mini', 'drive'], ['level', '6-3'], ['level', '6-4'], ['boss', 'collapse'], ['cut', 'cottage'], ['mini', 'harvest'], ['cut', 'ending']] },
];

// GRAY HAIR (Jim t151u/t152u): the gray level (0..10, see chars.js) for every story step. Each chapter has a base level;
// the beats where the story jumps forward years step it up from that step on. Small creep up to today (Spartaints, ch8 end:
// still modest), then the big jumps are the future chapters (Act III: Someday), gentle salt-and-pepper at the cottage. Replays and the album use the level of the moment.
export const GRAY_BEATS = [
  // [chapter index, step id, level from this step on, why]
  [4, 'deli_arrive', 2, '"A couple of years later: moving day." (Brooklyn Deli)'],
  [7, 'years_later', 4, '"A COUPLE YEARS LATER": the years at their parents\' houses (ch8 opens here, Spartaints)'],
  [7, 'split2', 5, 'Ch8 split screen, Long Distance: a little more gray on both roads (Jim t161u: it ages them just a little)'],
  [9, 'cottage', 10, 'The cottage: thirty years after the first night'],
];
export const TIME_SKIPS = [ // chapter openers that jump years (their chapter base level steps up)
  ['rooftop', 'Ch2 Cloud Nine', '"A year later."', 0], ['nola_arrive', 'Ch3 The Big Easy', '"A year of Thursdays later."', 1],
  ['deli_arrive', 'Ch5 Brooklyn Deli', '"A couple of years later: moving day."', 2], ['thefall', 'Ch7 The Fall', '"Three years later."', 3],
  ['years_later', 'Ch8 Separate Ways', '"A COUPLE YEARS LATER" (their present day)', 4], ['road_start', 'Ch9 Life on the Road', '"SOMEDAY..." (Act III, the future)', 7],
  ['overgrown', 'Ch10 Overgrown', '"Years on the road."', 9], ['cottage', 'Ch10 the cottage', '"Thirty years."', 10],
];
export function grayAt(ci, si = 0) {
  const C = CHAPTERS[ci]; if (!C) return 0; let L = C.gray || 0;
  for (const [bc, id, lv] of GRAY_BEATS) if (bc === ci) { const k = C.steps.findIndex(s => s[1] === id); if (k >= 0 && si >= k) L = Math.max(L, lv); }
  return L;
}

// Enemy slots per level: [e, f, j, k]
export const LEVELS = {
  '1-1': { name: 'The Canal Trail', ts: 'meadow', bg: 'canal', noLuna: true, npcKey: 'ruiz_trail', en: ['critter', 'bee', 'frog', 'pigeon'], len: 13, mix: { flow: 6, coop: 3 }, tutorial: true,
    sig: ['boostwall', 'plategate', 'tosstower'], police: true, npc: 'ruiz', artifact: 'a01', secret: 's01', music: 'ch1' },
  '1-2': { name: 'Old Lock 12', ts: 'meadow', bg: 'sunset', noLuna: true, en: ['pigeon', 'bee', 'frog', 'critter'], len: 12, mix: { flow: 6, coop: 3, solo: 1 }, sig: ['heavycrate', 'split'], npc: 'nana', npcKey: 'nana_trail', artifact: 'a02', secret: 's02', music: 'ch1' },
  '1-3': { name: 'Fireflies on the Towpath', ts: 'meadow', bg: 'twilight', noLuna: true, en: ['critter', 'bee', 'frog', 'snail'], len: 13, mix: { flow: 6, coop: 3, solo: 1 }, sig: ['bridgebutton', 'cratestep'], artifact: 'a03', music: 'ch1' },
  '2-1': { song: 'purple', name: 'Rooftop Haze', ts: 'night', bg: 'rooftop', en: ['puff', 'bee', 'frog', 'puff'], len: 16, grav: 0.8, mix: { flow: 5, coop: 3, solo: 1 }, sig: ['callresp', 'doubleplate'], npc: 'kit', artifact: 'a04', secret: 's03', music: 'ch2' },
  '2-2': { song: 'purple', name: 'Cloud Nine', ts: 'haze', bg: 'cloud9', en: ['puff', 'bee', 'frog', 'wisp'], len: 17, grav: 0.62, mix: { flow: 6, coop: 2, solo: 1, hard: 1 }, sig: ['spring', 'mover', 'split2'], artifact: 'a05', secret: 's04', music: 'ch2' },
  '2-3': { name: 'Munchies Run', ts: 'city', bg: 'munchies', en: ['critter', 'pigeon', 'frog', 'snail'], len: 17, mix: { flow: 6, coop: 3, solo: 1 }, sig: ['heavycrate', 'callresp'], pvEnd: true, npc: 'lupe', artifact: 'a06', music: 'ch2' },
  'NO-1': { name: 'The French Market', ts: 'city', bg: 'nola', en: ['pigeon', 'critter', 'frog', 'bee'], len: 16, mix: { flow: 6, coop: 3, solo: 1 }, sig: ['parcelgap', 'bridgebutton'], npc: 'earl', landmark: 'market', gemSkin: 'beignet', artifact: 'a36', music: 'nola' },
  'NO-2': { name: 'Stadium Escape', ts: 'city', bg: 'stadium', en: ['pigeon', 'critter', 'frog', 'snail'], len: 17, mix: { flow: 6, coop: 3, hard: 1 }, sig: ['spring', 'parcelgap', 'bridge'], landmark: 'stadium', crowd: true, crowdFlow: true, artifact: 'a37', music: 'nola_stadium' },
  'VT-1': { name: 'Into the Woods', ts: 'autumn', bg: 'vtwoods', en: ['critter', 'crow', 'frog', 'beetle'], len: 17, mix: { flow: 6, coop: 3, solo: 1 }, sig: ['boostwall', 'belay', 'icepond'], npc: 'hank', landmark: 'cabin', cold: true, leaves: true, artifact: 'a41', music: 'woods' },
  'VT-3': { name: 'The Summit Trail', ts: 'autumn', bg: 'summit', en: ['critter', 'crow', 'beetle', 'frog'], len: 16, mix: { flow: 6, coop: 3, solo: 1 }, sig: ['towerclimb', 'tosstower', 'spring'], leaves: true, artifact: 'a51', music: 'vermont' },
  'VT-2': { name: 'Frosty Morning Trail', ts: 'snow', bg: 'vtsnow', en: ['critter', 'crow', 'frog', 'beetle'], len: 17, mix: { flow: 5, coop: 3, hard: 1 }, sig: ['icepond', 'belay', 'icepond'], cold: true, snow: true, artifact: 'a42', music: 'woods' },
  'BD-1': { lunaCat: true, lunaFollow: 'sarah', name: 'Three Flights Up', ts: 'city', bg: 'stairwell', en: ['onion', 'critter', 'onion', 'pigeon'], len: 16, mix: { flow: 5, coop: 3, solo: 1 }, sig: ['towerclimb', 'vmover', 'cratestep'], npc: 'vic', landmark: 'deli', stink: true, artifact: 'a44', music: 'deli' },
  'NF-1': { name: 'Behind the Falls', ts: 'cave', bg: 'fallstunnel', en: ['frog', 'bat', 'snail', 'critter'], len: 16, mix: { flow: 6, coop: 3, solo: 1 }, sig: ['mistwalk', 'currentrail', 'mistwalk'], npc: 'wren', wet: true, falls: true, poncho: true, dark: true, artifact: 'a52', music: 'falls', gemSkin: 'drop' },
  'BD-2': { name: 'Fire Escape Nights', ts: 'night', bg: 'delinight', en: ['thug', 'onion', 'critter', 'thug'], len: 17, mix: { flow: 5, coop: 3, solo: 1, hard: 1 }, sig: ['moverchain', 'timedoors', 'lanes'], npc: 'walt', stink: true, sirens: true, artifact: 'a45', music: 'deli' },
  'RD-1': { hammock: true, name: 'Desert Highway', ts: 'desert', bg: 'desert', en: ['critter', 'snail', 'crow', 'frog'], len: 17, mix: { flow: 6, coop: 3, solo: 1 }, sig: ['vanhop', 'bridgebutton', 'vanhop'], npc: 'nell', landmark: 'diner', gemSkin: 'postcard', artifact: 'a46', music: 'road' },
  'RD-3': { hammock: true, name: 'Redwood Giants', ts: 'highland', bg: 'redwoods', en: ['crow', 'bat', 'critter', 'beetle'], len: 19, mix: { flow: 6, coop: 3, solo: 1 }, sig: ['vanhop', 'belay', 'vmover'], landmark: 'van', gemSkin: 'postcard', artifact: 'a50', music: 'road' },
  'RD-2': { hammock: true, name: 'Coastal Highway', ts: 'meadow', bg: 'coast', en: ['crow', 'frog', 'critter', 'snapper'], len: 17, mix: { flow: 6, coop: 3, hard: 1 }, sig: ['bridge', 'vanhop', 'currentrail'], landmark: 'lighthouse', gemSkin: 'postcard', artifact: 'a47', music: 'road' },
  '3-1': { name: 'Back Alleys', ts: 'night', bg: 'alley', en: ['thug', 'drone', 'critter', 'thug'], len: 17, mix: { flow: 5, coop: 3, solo: 1, hard: 1 }, sig: ['plategate', 'cratestep'], npc: 'ruiz', artifact: 'a07', secret: 's05', music: 'nightwatch' },
  '3-2': { chase: true, name: 'Rooftop Chase', ts: 'night', bg: 'rooftoprain', en: ['thug', 'drone', 'pigeon', 'thug'], len: 19, mix: { flow: 6, coop: 2, solo: 1, hard: 2 }, sig: ['spotroof', 'timedoors', 'spotroof', 'moverchain'], artifact: 'a08', music: 'spy', pv: true },
  '3-3': { name: 'The Docks', ts: 'city', bg: 'docks', en: ['thug', 'drone', 'frog', 'snail'], len: 19, mix: { flow: 5, coop: 3, solo: 1, hard: 1 }, sig: ['bridge', 'lanes', 'doubleplate'], npc: 'otto', artifact: 'a09', secret: 's06', music: 'nightwatch' },
  '4-1': { name: 'Over My Head', ts: 'rubble', bg: 'collapse', grade: ['#ff6a2a', 0.28], en: [], escape: true, exitBld: 'roadsign', seq: ['start', 'esc_street', 'esc_street', 'esc_gap', 'esc_street', 'esc_rubble', 'esc_crack', 'esc_cp', 'esc_gap', 'esc_bridge', 'esc_street', 'esc_rubble', 'esc_gap', 'esc_cp', 'esc_toss', 'esc_crack', 'esc_boost', 'esc_gap', 'esc_street', 'esc_bridge', 'esc_cp', 'esc_rubble', 'esc_crack', 'esc_gap', 'esc_street', 'esc_bridge', 'esc_rubble', 'esc_cp', 'esc_gap', 'esc_crack', 'esc_boost', 'esc_street', 'esc_bridge', 'esc_gap', 'esc_rubble', 'esc_street', 'esc_ledge'], artifact: 'a10', music: 'fall', noLuna: true },
  '4-2': { name: 'Rock Bottom', ts: 'cave', bg: 'cave', en: ['beetle', 'bat', 'frog', 'snail'], len: 17, dark: true, mix: { flow: 5, coop: 3, solo: 1, hard: 1 }, sig: ['fragile', 'plategate', 'fragile'], npc: 'maya', artifact: 'a11', secret: 's07', music: 'grief' },
  '4-3': { name: 'The Climb', ts: 'highland', bg: 'climb', en: ['beetle', 'bat', 'crow', 'snail'], len: 19, mix: { flow: 5, coop: 4, hard: 1 }, sig: ['towerclimb', 'tosstower', 'fragile', 'vmover'], artifact: 'a12', music: 'strings', pv: true },
  '5-1': { name: 'Two Roads', ts: 'highland', bg: 'station', en: ['crow', 'bee', 'frog', 'snail'], len: 17, mix: { flow: 3, solo: 6 }, sig: ['lanes', 'split', 'lanes'], npc: 'conductor', artifact: 'a13', secret: 's08', music: 'lonely' },
  '5-2': { luna: true, name: 'Long Distance', ts: 'highland', bg: 'storm', en: ['crow', 'bat', 'frog', 'beetle'], len: 19, wind: 18, mix: { flow: 5, solo: 4, hard: 2 }, sig: ['split2', 'moverchain'], artifact: 'a14', music: 'lonely' },
  '5-3': { name: 'The Way Back', ts: 'meadow', bg: 'dawnroad', en: ['critter', 'bee', 'frog', 'pigeon'], len: 19, mix: { flow: 6, coop: 4, solo: 1 }, sig: ['mover', 'doubleplate', 'currentrail'], pvEnd: true, npc: 'lupe', artifact: 'a15', secret: 's09', music: 'lonely' },
  '6-1': { name: 'Reclaimed City', ts: 'ruin', bg: 'ruins', en: ['rover', 'drone', 'frog', 'snapper'], len: 19, mix: { flow: 5, coop: 3, solo: 1, hard: 1 }, sig: ['timedoors', 'fragile', 'parcelgap'], npc: 'ranger', artifact: 'a16', music: 'ch6' },
  '6-2': { name: 'Flooded Highway', ts: 'ruin', bg: 'flood', en: ['rover', 'crow', 'frog', 'snapper'], len: 19, mix: { flow: 6, coop: 3, hard: 2 }, sig: ['vinegap', 'floodpads', 'vinegap', 'floodpads'], artifact: 'a17', secret: 's10', music: 'ch6', pv: true },
  '6-3': { name: 'Wild Pass', ts: 'highland', bg: 'wild', en: ['beetle', 'crow', 'frog', 'snapper'], len: 20, mix: { flow: 5, coop: 3, solo: 1, hard: 2 }, sig: ['mover', 'mistwalk', 'split2'], npc: 'ranger', artifact: 'a18', music: 'ch6' },
  '6-4': { luna: true, name: 'The Last Mile', ts: 'valley', bg: 'valley', en: ['rover', 'bee', 'frog', 'snapper'], len: 20, mix: { flow: 5, coop: 4, solo: 1, hard: 1 }, sig: ['floodpads', 'vinegap', 'heavycrate', 'callresp'], artifact: 'a19', music: 'ch6' },
};

export const BOSSES = {
  pigeon: { name: 'The Pigeon King', sub: 'Lord of the Trail Benches (Dusk)', ts: 'meadow', bg: 'twilight', hp: 7, phaseNames: ['HIS MAJESTY', 'THE KING IS ANGRY'], music: 'boss_pigeon', key: 'k3' },
  paranoia: { name: 'Paranoia', sub: 'It Comes at 3 AM', ts: 'haze', bg: 'cloud9', hp: 8, phaseNames: ['3 AM', '3:30 AM', '4 AM'], music: 'boss_paranoia', key: 'k4' },
  kingpin: { name: 'Big Sal, the Kingpin', sub: 'Owns Half the Docks', ts: 'night', bg: 'docks', hp: 9, phaseNames: ['THE CAR', 'THE CRANE', 'THE CREW'], music: 'boss_crime', key: 'k5' },
  weight: { name: 'The Weight', sub: 'Everything That Holds You Down', ts: 'cave', bg: 'cave', hp: 10, phaseNames: ['THE WEIGHT', 'THE CRACKS', 'THE DEBT'], music: 'boss_weight', key: 'k6', dark: true },
  storm: { name: 'The Storm', sub: 'The Distance Between Us', ts: 'highland', bg: 'storm', hp: 11, phaseNames: ['THE DISTANCE', 'THE RODS', 'THE EYE'], music: 'boss_storm', key: 'k7' },
  david: { name: 'David', sub: 'Brooke Team - "Team" Leader', ts: 'city', bg: 'office', hp: 7, phaseNames: ['TEAMWORK!', 'EXCELLENCE!', 'PER MY LAST EMAIL'], music: 'boss_david', key: 'k13' },
  collapse: { name: 'The Collapse', sub: 'Last Guardian of the Old World', ts: 'ruin', bg: 'ruins', hp: 12, phaseNames: ['THE HANDS', 'THE CORE', 'THE DUST', 'THE ROOTS'], music: 'boss_collapse', key: 'k8' },
};

// Secret co-op puzzle rooms (entered through hidden doors). Each is a chain of puzzle chunks.
export const SECRETS = {
  s01: { name: 'The Lost Ball Room', ts: 'meadow', bg: 'park', chunks: ['boostwall', 'cratestep'], artifact: 'a20' },
  s02: { name: 'Under the Old Rail Bridge', ts: 'meadow', bg: 'sunset', chunks: ['heavycrate', 'plategate'], artifact: 'a21' },
  s03: { name: 'Chimney Garden', ts: 'night', bg: 'rooftop', chunks: ['tosstower', 'bridgebutton'], artifact: 'a22' },
  s04: { name: 'Above the Clouds', ts: 'haze', bg: 'cloud9', chunks: ['spring', 'doubleplate', 'mover'], artifact: 'a23', grav: 0.62 },
  s05: { name: 'Evidence Locker', ts: 'night', bg: 'alley', chunks: ['plategate', 'split'], artifact: 'a24' },
  s06: { name: 'Shipping Container 7', ts: 'city', bg: 'docks', chunks: ['heavycrate', 'cratestep', 'tosstower'], artifact: 'a25' },
  s07: { name: 'Crystal Hollow', ts: 'cave', bg: 'cave', chunks: ['doubleplate', 'vmover'], artifact: 'a26', dark: true },
  s08: { name: 'Platform 9', ts: 'highland', bg: 'station', chunks: ['split2', 'boostwall'], artifact: 'a27' },
  s09: { name: 'The Old Bench', ts: 'meadow', bg: 'dawnroad', chunks: ['bridgebutton', 'tosstower'], artifact: 'a28' },
  s10: { name: 'Sunken Diner', ts: 'ruin', bg: 'flood', chunks: ['heavycrate', 'doubleplate', 'split'], artifact: 'a29' },
};
// Optional challenge levels (unlock after the chapter is cleared)
export const CHALLENGES = {
  c1: { chapter: 1, name: 'Trick Shot Alley', ts: 'city', bg: 'dusk', en: ['pigeon', 'bee', 'frog', 'snail'], len: 12, mix: { hard: 5, flow: 3, coop: 2 }, artifact: 'a30', music: 'ch1' },
  c2: { chapter: 2, name: 'Zero-G Zigzag', ts: 'haze', bg: 'cloud9', en: ['puff', 'bee', 'frog', 'wisp'], len: 12, grav: 0.5, mix: { hard: 5, flow: 4, coop: 1 }, artifact: 'a31', music: 'ch2' },
  c3: { chapter: 6, name: 'Lights Out', ts: 'night', bg: 'alley', en: ['thug', 'drone', 'critter', 'thug'], len: 13, dark: true, mix: { hard: 4, flow: 4, coop: 2 }, artifact: 'a32', music: 'ch3' },
  c4: { chapter: 7, name: 'Freefall Gauntlet', ts: 'cave', bg: 'quarry', en: ['beetle', 'bat', 'frog', 'snail'], len: 13, mix: { hard: 6, flow: 3, coop: 1 }, artifact: 'a33', music: 'ch4' },
  c5: { chapter: 8, name: 'Two Lanes, One Heart', ts: 'highland', bg: 'storm', en: ['crow', 'bat', 'frog', 'beetle'], len: 13, wind: 24, mix: { solo: 5, hard: 3, flow: 2 }, artifact: 'a34', music: 'ch5' },
  c6: { chapter: 10, name: 'Root & Rust', ts: 'ruin', bg: 'ruins', en: ['rover', 'drone', 'frog', 'snapper'], len: 14, mix: { hard: 5, coop: 3, flow: 3 }, artifact: 'a35', music: 'ch6' },
};

// Artifacts: [name, icon shape, main color, accent, lore]
export const ARTIFACTS = {
  a01: ['Lost Dog Flyer', 'paper', '#f4efe6', '#e85a4a', 'Taped to the lamp post by the station: "Biscuit, answers to snacks." Sarah called the number. Biscuit was home by 9.'],
  a02: ['Lock 12 Postcard', 'ticket', '#e8a86a', '#2a4a5a', 'From the little box by the old canal lock. The lock keeper\'s house, 1830-something. On the back, in Sarah\'s handwriting: "quick walk???"'],
  a03: ['Firefly Jar', 'jar', '#ffe08a', '#7ac08a', 'Caught on the towpath at dusk on the first night. They let them all go before the walk back. Sarah says that is the whole point of a jar.'],
  a04: ['Rooftop Lawn Chair', 'chair', '#ff8a8a', '#ffffff', 'Rescued from a dumpster. Wobbles left. Has seen more sunrises than any chair deserves.'],
  a05: ['Cloud in a Bottle', 'bottle', '#e8f0ff', '#c0a0ff', 'Uncork it and it smells like rain and laughing too hard at nothing.'],
  a06: ['Hot Sauce Packet', 'packet', '#e85a3a', '#ffd75e', 'From Puerta Vallarta. "Extra Fuego." James keeps one in every jacket, just in case.'],
  a07: ['Torn Ski Mask', 'mask', '#3a3a4a', '#e8e0d0', 'Dropped by a very surprised burglar. Size: XXL. Smell: regrettable.'],
  a08: ['Rooftop Antenna Bit', 'bolt', '#b8b8c8', '#ff4a4a', 'Sarah snapped it off mid-chase and used it as a baton. The neighbours lost cable. Worth it.'],
  a09: ['Ledger of Big Sal', 'book', '#7a3a2a', '#ffd75e', 'Every crooked deal on the waterfront, in neat cursive. Sgt. Ruiz cried a little reading it.'],
  a10: ['Cracked Hard Hat', 'hat', '#ffcf3a', '#3a2a2a', 'The quarry closed the week James got laid off. He kept the hat. Some days you need armor.'],
  a11: ['Miner\'s Candle', 'candle', '#f4efe6', '#ffb050', 'Burns for exactly as long as you need it to. Nobody knows who left it at rock bottom.'],
  a12: ['Climbing Rope', 'rope', '#c8a070', '#8a5a3a', 'Frayed in two places. Held both of them anyway.'],
  a13: ['Platform Clock Hand', 'clock', '#f4efe6', '#2a2a2a', 'Stopped at 6:14, the minute the train left. Sarah still checks her watch at 6:14.'],
  a14: ['Unsent Postcard', 'card', '#ffe8c8', '#5a9ad0', '"Wish you were here. No really. Everything is boring without you." Never mailed.'],
  a15: ['Thursday Calendar', 'calendar', '#ffffff', '#e85a4a', 'Every Thursday circled for nine years. Some circles are just very sad question marks.'],
  a16: ['Ivy-Covered Sign', 'sign', '#3a7a5a', '#6aaa4a', 'It used to say WELCOME TO DOWNTOWN. Now it mostly says EL OME and supports a family of finches.'],
  a17: ['Floating Diner Menu', 'menu', '#e8d8b8', '#c2453b', 'Laminated, so it survived the flood. Pancakes $2.99. Hope: priceless.'],
  a18: ['Pressed Mountain Flower', 'flower', '#ff9ac0', '#6aaa4a', 'Grows only where the old highway cracked open. Life finds the gaps.'],
  a19: ['Valley Map', 'map', '#e8d8a8', '#5aa060', 'Hand-drawn by a stranger at a campfire. The X is a sea, a meadow, and the word "home".'],
  a20: ['The 8-Ball', 'ball', '#1a1a1a', '#ffffff', 'Rolled off table four at Shooters, the first table they ever played on. Ask it anything. It always says "Outlook good."'],
  a21: ['Chalk Cube (Blue)', 'cube', '#3a7ad0', '#9ad0ff', 'Dex sells them at Shooters for a quarter. Sarah has 41 of them. She will not explain.'],
  a22: ['Chimney Seedling', 'sprout', '#6aaa4a', '#8a5a3a', 'Growing out of a brick chimney, stubborn as anything. They named it Gary.'],
  a23: ['Rainbow Shard', 'shard', '#ff9ad0', '#9ad0ff', 'A piece of the sky that fell off. Warm to the touch, like a good memory.'],
  a24: ['Case File #27', 'folder', '#e8c87a', '#7a5a2a', 'Subject: two civilians who keep "helping". Status: deputize them already.'],
  a25: ['Ship in a Bottle', 'bottle', '#a8d8f0', '#8a5a3a', 'Found in container 7, the only thing Big Sal never sold.'],
  a26: ['Heart Crystal', 'gem', '#ff7ab0', '#ffd0e8', 'Glows brighter when two people stand near it. Science cannot explain it. Sarah can.'],
  a27: ['Lost Glove', 'glove', '#e85a4a', '#ffffff', 'Left on Platform 9. Its twin is in James\'s coat pocket, back at his dad\'s.'],
  a28: ['Carved Initials', 'wood', '#c08a5a', '#6a3a2a', 'J + S, FRIENDS 4 EVER, carved into the old bench. Spelling: questionable. Meaning: clear.'],
  a29: ['Jukebox Coin', 'coin', '#ffd75e', '#b8862a', 'Plays one song. It is always the right one.'],
  a30: ['Golden Cue Tip', 'tip', '#ffd75e', '#3a7ad0', 'Awarded for shots nobody should have made. James calls it skill.'],
  a31: ['Anti-Gravity Sneaker', 'shoe', '#c0a0ff', '#ffffff', 'Left foot only. Walking in circles is a small price to pay.'],
  a32: ['Night Vision Goggles', 'goggles', '#3a5a3a', '#7aff7a', 'Everything is green and dramatic. Sarah wears them to the grocery store.'],
  a33: ['Bottomless Pit Pebble', 'pebble', '#8a8a9a', '#c8c8d8', 'They fell for a full minute before landing. It was very calm, actually.'],
  a34: ['Two-Way Radio', 'radio', '#4a4a5a', '#ff4a4a', 'Channel 27. Static, then: "...you there?" "Always."'],
  a35: ['Rusted Robot Heart', 'gear', '#a86a3a', '#6aaa4a', 'Still ticking under the moss. Even machines want to belong somewhere.'],
  a36: ['Powdered Sugar Beignet', 'beignet', '#fff6e0', '#e8c88a', 'From Miss Mae\'s stall in the French Market. Sarah wore the powdered sugar like a badge of honor for the rest of the day.'],
  a37: ['Foam Finger', 'glove', '#e8c040', '#1a1a1a', 'Bought at a Saints game they never actually watched. Final score: unknown. Nachos: 10/10.'],
  a38: ['St. Charles Streetcar Pass', 'ticket', '#6a9a62', '#f4efe6', 'A paper pass for the green streetcar. They rode it out under the oaks to the park and all the way back to the Pontchartrain, window down, bell pulled twice. Punched, folded and kept.'],
  a39: ['The Raven\'s Guitar Pick', 'pick', '#2e2670', '#d8a032', 'Given by a patchwork-jacketed busker with a white feather in his hat, on the steps by the Mississippi. He sang an old river song and they sang along. They still hum it.'],
  a40: ['Second Line Handkerchief', 'hanky', '#ffd75e', '#7a3a8a', 'Big Earl\'s handkerchief, waved high while dancing down Decatur Street to a trombone that laughed.'],
  a41: ['Perfect Pinecone', 'pinecone', '#a86a3a', '#6a3a1a', 'Stolen from Vermont. Hank knows. Hank is okay with it.'],
  a42: ['Frost-Fern Window Sketch', 'frost', '#e8f0ff', '#7a9ac8', 'Traced from the frost on the cabin window at sunrise. It looked like ferns. It looked like magic.'],
  a43: ['Cabin Guestbook Page', 'book', '#e8d8b8', '#5a3a22', '"No heat. Froze. Saw every star in the sky. Best trip ever. 5 stars. - S & J"'],
};
Object.assign(ARTIFACTS, {
  a44: ['The Onion Doormat', 'doormat', '#c8a070', '#9ae86a', 'WELCOME HOME, it says. It smells like onions. Everything above the Brooklyn Deli smells like onions. You stop noticing after a year. Guests do not.'],
  a45: ['Walt\'s Drumsticks', 'drumsticks', '#c8905a', '#ffe8c8', 'Walt played jazz in clubs for thirty years before life knocked him down. He tapped a bucket on the corner every night. He gave Sarah and James a pair of sticks "for the next time you two need a beat."'],
  a46: ['Fuzzy Dice', 'dice', '#ff8ab0', '#ffffff', 'Hung from the van mirror for twelve states. Lost one in a car wash in Ohio. Kept the other.'],
  a48: ['Frost Constellation Sketch', 'frost', '#c8e8ff', '#ffffff', 'Drawn in the frost on the cabin window with a fingertip at 2 AM: The Moose and The Stolen Pinecone. Gone by sunrise. Kept here.'],
  a49: ['Silver Whistle B.E.C.', 'napkin', '#fff6e0', '#e8a040', 'The Silver Whistle Cafe, Pontchartrain Hotel. Applewood smoked bacon, over-medium egg, cheddar cheese, Tabasco aioli, warm brioche bun. Absolutely delicious. Sarah wrote the whole order on the napkin so they would never forget it.'],
  a53: ['Oak Beads', 'beads', '#8a3ac8', '#ffd75e', 'Purple, gold and green Mardi Gras beads, plucked from a live oak on St. Charles Avenue as the streetcar rolled under it. Some hang there for years.'],
  a54: ['Garden District Postcard', 'postcard', '#f2d8c0', '#3a8a5a', 'A tall white mansion with iron lace balconies and a magnolia out front, spotted from the streetcar window near Washington Avenue. "Wish we lived here. Dear Us."'],
  a52: ['A Stone from Behind the Falls', 'stone', '#8aa0b0', '#c8e8ff', 'Cold, always a little wet. They took one each. Years later, both still feel like the roar.'],
  a51: ['Summit Logbook Page', 'book', '#e8dcc4', '#8a5a3a', 'They signed the register at the top: "S + J were here. Always." Someone below them had written "me too."'],
  a50: ['Redwood Bark Rubbing', 'bark', '#a8603a', '#5a3a2a', 'Crayon on paper, pressed against a tree older than every city they ever lived in. They hugged it. It did not hug back.'],
  a47: ['The Lighthouse Postcard', 'lighthouse', '#5aa8e8', '#c2453b', 'Written, stamped, never mailed. Who would they send it to? Everyone they love was in the van.'],
});
export const KEY_ARTIFACTS = {
  k1: ['The First Cue Chalk', 'cube', '#3aa06a', '#d0ffe0', 'Key story artifact. The chalk from their first game at Shooters, on a nervous first night. Half used by Sarah, a quarter used by James, the rest on James\'s jeans.'],
  k2: ['The Garage Ping Pong Ball', 'ball', '#ffffff', '#ff8a3a', 'Key story artifact. Dented, signed by both. Longest rally: unforgettable.'],
  k3: ['The Pigeon King\'s Crown', 'crown', '#ffd75e', '#8a8aa8', 'Key story artifact. Bottle caps and breadcrumbs. Heavy is the head.'],
  k4: ['The Lucky Lighter', 'lighter', '#5ad0a0', '#ffd75e', 'Key story artifact. From the rooftop nights. It never lights on the first try, which became the point.'],
  k5: ['Sgt. Ruiz\'s Spare Badge', 'badge', '#ffd75e', '#2f4a7a', 'Key story artifact. "Honorary. Do NOT show this to anyone." They showed everyone.'],
  k6: ['The Lantern', 'lantern', '#ffcf6a', '#5a3a2a', 'Key story artifact. What got them through rock bottom. They still light it on bad nights.'],
  k7: ['The Train Ticket Stub', 'ticket', '#ffe8c8', '#c2453b', 'Key story artifact. One way. Sarah keeps it in her wallet, behind her license. As a joke. Mostly.'],
  k8: ['The Seed Packet', 'seed', '#8ad070', '#c08a5a', 'Key story artifact. Planted in the valley. Became a whole garden. Became a home.'],
  k9: ['The Old-Camera Tintype', 'tintype', '#c8a878', '#5a3a22', 'Key story artifact. A sepia portrait from a very old camera by the Mississippi. Sarah is laughing. James is trying very hard to hold still.'],
  k11: ['The Brooklyn Deli Key', 'delikey', '#c8a040', '#9ae86a', 'Key story artifact. Apartment 3, third floor, above a store that is neither in Brooklyn nor a deli. Their first home together: small, loud, onion-scented, and theirs.'],
  k12: ['The Postcard Box', 'shoebox', '#ffc06a', '#5ab0a0', 'Key story artifact. A shoebox of postcards from the road, one for every place they parked the van. They never mailed them. They kept them for each other.'],
  k14: ['Fredrick & Levi\'s Leashes', 'leash', '#d83a3a', '#3a8ae8', 'Key story artifact. One red leash (Fredrick, digs), one blue leash (Levi, barks). Sarah\'s first day of dog sitting. They chose her, really.'],
  k15: ['The Unspoken Wish', 'wish', '#fff6c0', '#8ac8ff', 'Key story artifact. A shooting star over a parking lot. Two people on one blanket wished at the exact same moment. Neither has ever said what for.'],
  k16: ['Lupe\'s Recipe Card', 'recipe', '#fff6e0', '#e8402a', 'Key story artifact. "Tomatoes from your own garden. Mashed potatoes, extra butter. Serve to the people you love. Don\'t argue." In Lupe\'s handwriting, splattered from thirty years of use.'],
  k17: ['Luna\'s Little Whisker', 'feather', '#f4efe6', '#1a1622', 'Key story artifact. One white whisker from a small black cat. Sewn into a flat cap, carried to her mom\'s, carried back. Sometimes the cap feels warm when nobody is wearing it.'],
  k13: ['The Resignation Letter', 'paper', '#fff6e0', '#c2453b', 'Key story artifact. Four words long: "I quit, David. -S". Written on the back of a TEAMWORK poster. Framed in the Brooklyn Deli apartment, right next to the tintype.'],
  k10: ['The Two-Person Blanket', 'quilt', '#c84a5a', '#ffd75e', 'Key story artifact. One blanket, one freezing Vermont cabin, one friend burrito. Science.'],
};
const KEEP_BY_ID = Object.fromEntries(ALL_KEEPS.map(k => [k.id, k]));
export function artifactInfo(id) { const k = KEEP_BY_ID[id]; if (k) return { id, name: k.name, shape: k.shape, c1: k.c1, c2: k.c2, lore: k.lore, key: !!k.key, keep: true }; const a = ARTIFACTS[id] || KEY_ARTIFACTS[id]; return a ? { id, name: a[0], shape: a[1], c1: a[2], c2: a[3], lore: a[4], key: !!KEY_ARTIFACTS[id] } : null; }
export const ALL_ARTIFACT_IDS = [...Object.keys(ARTIFACTS), ...ALL_KEEPS.map(k => k.id), ...Object.keys(KEY_ARTIFACTS)];
export { CUT_KEEPS, MINI_KEEPS };

// NPC lines spoken in levels (tap ACT near them)
export const NPC_LINES = {
  ruiz: [['ruiz', 'Evening, you two. Streets are quiet tonight. Mostly.'], ['ruiz', 'If you see anything weird, the station\'s right there.'], ['james', 'Define "weird".'], ['ruiz', 'Squirrels with attitude. Keep moving.']],
  ruiz_trail: [['ruiz', 'Evening again, you two. Canal\'s pretty this time of night.'], ['james', 'We\'re doing a quick walk. Very quick. Normal amount of quick.'], ['ruiz', 'Mm-hm. Ducks bite, by the way. Stay on the trail.']],
  ruiz_buzz: [['ruiz', 'Evening again, you two. Walking a nice straight line there, I see.'], ['james', 'Officer, this is the straightest line in the whole county.'], ['ruiz', 'Son, you just walked a full circle around me.'], ['sarah', 'He\'s artistic.'], ['ruiz', 'Mm-hm. Drink some water. Parking lot\'s that way. Stay off the swings.']],
  dex: [['dex', 'Hey! My table-four lovebirds! I\'m off shift. You two are STILL out?'], ['sarah', 'We are NOT lovebirds. We\'re... figuring it out.'], ['dex', 'Tip from an old shark: lean on each other\'s strengths. Also chalk.'], ['sarah', 'He means me. I\'m the strengths.']],
  nana: [['nana', 'Oh! Young people in the park at two in the morning. Holding hands?'], ['sarah', 'We\'re... figuring it out, ' + OLD_LADY.short + '.'], ['nana', 'Friends who figure it out last the longest. Here, take a gem, I found it in my purse.']],
  nana_trail: [['nana', 'Oh! Young people on the canal trail at sunset. Are we holding hands yet?'], ['sarah', 'It\'s a quick walk, ' + OLD_LADY.short + '. A normal, quick walk.'], ['nana', 'That\'s how mine started. Fifty-one years ago, right by this lock. Here, take a gem, I found it in my purse.']],
  kit: [['kit', 'Duuude. The stars are, like... so close tonight.'], ['james', 'Kit, you\'re standing on a chair.'], ['kit', 'Exactly.']],
  lupe: [['lupe', 'Hola, mis amigos! The usual table is waiting.'], ['lupe', 'Chips are fresh. Salsa is spicy. Go save the world, then eat.']],
  otto: [['otto', 'Shipping container numbers don\'t add up. Big Sal\'s hiding something on Pier 9.'], ['sarah', 'Thanks, Otto. Stay out of sight.']],
  maya: [['maya', 'You fell too? Everyone falls down here eventually.'], ['maya', 'The trick is: you climb out together. Nobody does it alone.'], ['james', 'Good trick.']],
  conductor: [['conductor', 'Tickets, please. One to the east, one to the west?'], ['sarah', '...Yeah. Different trains.'], ['conductor', 'Tracks always meet again somewhere. Railroad secret.']],
  ranger: [['ranger', 'Not many folks trek this far anymore. Cities gave up. Nature didn\'t.'], ['ranger', 'Head for the valley by the sea. Folks are starting over there.'], ['james', 'Starting over. We\'re good at that.']],
};
Object.assign(NPC_LINES, {
  vic: [['vic', 'Welcome to Brooklyn Deli! We got lotto, we got milk, we got onions.'], ['james', 'Do you have... deli meats?'], ['vic', 'No. Never. Is not that kind of deli.'], ['sarah', 'Is this Brooklyn?'], ['vic', 'Also no. My cousin named it. Upstairs is yours, third floor. Stairs are good exercise!']],
  walt: [['walt', 'Evening, neighbors. Cold one tonight. Thanks for the coffee yesterday.'], ['sarah', 'Any time, Walt. You want the other half of this sandwich?'], ['walt', 'Only if James stops pretending he\'s not hungry.'], ['walt', 'Watch yourselves on the corner after midnight. Not everybody out here is having a good year.'], ['james', 'Neither were you. You still look out for us.'], ['walt', 'That\'s what a block is for.']],
  rosa: [['rosa', 'You two are the new kids on three? Welcome. I\'m Rosa. I sleep by the laundromat, it\'s warm.'], ['sarah', 'We made too much soup. Like, way too much.'], ['rosa', 'Then I\'ll help. Neighbors help.']],
  nell: [['nell', 'Welcome to the last diner for ninety miles, hon. Pie\'s cherry. Coffee\'s eternal.'], ['james', 'We live in that van now.'], ['nell', 'Honey, half my regulars live in a van. Sit anywhere.']],

  earl: [['earl', 'Big Earl, best trombone on Decatur Street! Listen to this!'], ['earl', 'Wah-WAAAH! That one\'s for the beignet lady.'], ['sarah', 'Do another one!'], ['earl', 'Tip jar\'s hungry, baby!']],
  hank: [['hank', 'Woods are pretty this time of year. Watch for moose. And mud. Mostly mud.'], ['james', 'Is there really no heat in the cabin?'], ['hank', 'There\'s a stove! And character!']],
});
export const PV_LINES = [
  [['lupe', 'Welcome to Puerta Vallarta! Table for two?'], ['james', 'Is there any other kind?'], ['lupe', 'Chips on the house. Hearts refilled!']],
  [['lupe', 'Back again! The usual?'], ['sarah', 'The usual.'], ['lupe', 'Two combo platters, extra guac. Hearts refilled!']],
  [['lupe', 'You two look tired. Sit. Eat. The world can wait.'], ['james', 'This salsa fixes everything.'], ['lupe', 'Hearts refilled!']],
  [['lupe', 'Same booth as always. I never let anyone else sit there.'], ['sarah', 'Lupe, you\'re the best.'], ['lupe', 'I know. Hearts refilled!']],
];

// ---- keepsakes wiring: 2 per level (explore pockets), one walkable explore hub per chapter (3 keepsakes, no enemies)
for (const [id, ks] of Object.entries(LEVEL_KEEPS)) if (LEVELS[id]) LEVELS[id].keeps = ks.map(k => k.id);
for (const [id, h] of Object.entries(HUBS)) {
  LEVELS[id] = { name: h.name, landmark: h.landmark, ts: h.ts, bg: h.bg, npc: h.npc, npcKey: h.npcKey, music: h.music, police: h.police, hottub: h.hottub, steam: h.steam, falls: h.falls, wet: h.wet, poncho: h.poncho, noLuna: h.noLuna, lunaCat: h.lunaCat, lunaFollow: h.lunaFollow, hub: true, en: [], keeps: h.keeps.map(k => k.id),
    chunks: ['plaza', 'loft', 'meadow', 'capperch', 'hollow', 'steps', 'tienook', 'overlook', 'jewelnook', 'plaza2'] };
  const steps = CHAPTERS[h.ch].steps; const at = steps.findIndex(st => st[0] === 'cut' && st[1] === h.after);
  if (!steps.some(st => st[1] === id)) steps.splice(at + 1, 0, ['level', id]);
}
Object.assign(NPC_LINES, HUB_LINES);
