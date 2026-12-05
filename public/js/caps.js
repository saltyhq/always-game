// James and his cap: skins (one hidden in every chapter's explore hub), sprite cache, and the gentle cover-the-head gag lines.
// Orange and green are reserved for the health hearts, so no cap uses them.
import { HEROES, buildHero } from './chars.js';
export const CAP_SKINS = [
  { id: null, name: 'The Original Flat Cap', ch: 0, def: {} },
  { id: 'm301', name: 'Pool-Hall Charcoal Cap', ch: 1, def: { cap: '#4a4a52', capL: '#6a6a74', capD: '#2e2e36' }, lore: 'Found behind the walking-path sign. Smells faintly of chalk and courage.' },
  { id: 'm302', name: 'Rooftop Plaid Cap', ch: 2, def: { cap: '#a83a3a', capL: '#c85a5a', capD: '#6a2222', plaid: '#2a1a2a' }, lore: 'Left on a clothesline in the old neighborhood. Plaid, because Thursdays.' },
  { id: 'm303', name: 'Black & Gold Trucker', ch: 3, trucker: true, def: { cap: '#1e1a22', capL: '#3a3440', capD: '#0e0c12', capF: '#d8b04a' }, lore: 'A souvenir trucker from Jackson Square. Survived a five yard penalty.' },
  { id: 'm304', name: 'Vermont Wool Cap', ch: 4, def: { cap: '#e8dcc4', capL: '#fff6e0', capD: '#b8a888' }, lore: 'Hand-knit, slightly itchy, extremely warm. Hank swears it was his grandfather\'s.' },
  { id: 'm305', name: 'Deli Delivery Trucker', ch: 5, trucker: true, def: { cap: '#e84a5a', capL: '#ff7a8a', capD: '#a82a3a', capF: '#fff6e0' }, lore: '"BROOKLYN DELI - WE DELIVER (NOT REALLY)". Still smells like onions.' },
  { id: 'm306', name: 'Night Watch Navy Cap', ch: 6, def: { cap: '#22365c', capL: '#3a5a8a', capD: '#141f38' }, lore: 'Sgt. Ruiz\'s spare. "Unofficially deputized," he said, unofficially.' },
  { id: 'm307', name: 'Lupe\'s Burgundy Cap', ch: 7, def: { cap: '#7a2a3a', capL: '#9a4a5a', capD: '#4a1a24' }, lore: 'Lupe tossed it to him on the hardest night. "Chin up, mijo. Cap on."' },
  { id: 'm308', name: 'Station Tweed Cap', ch: 8, def: { cap: '#8a8478', capL: '#aaa498', capD: '#5a564e', plaid: '#6e6a60' }, lore: 'Bought on the platform the day his own cap went west with Sarah. Never quite fit.' },
  { id: 'm309', name: 'Road-Trip Trucker', ch: 9, trucker: true, def: { cap: '#4a6a9a', capL: '#6a8aba', capD: '#2a4a6a', capF: '#e8dcc4' }, lore: 'From Nell\'s diner. Mesh back, sun-faded, forty states of dust.' },
  { id: 'm310', name: 'Garden Straw Cap', ch: 10, def: { cap: '#d8b878', capL: '#f0d898', capD: '#a88848' }, lore: 'Woven from valley straw. Perfect for picking tomatoes. Hangs on the cottage hook.' },
];
export const CAP_LINES = ['Nobody look!', 'It\'s windy, okay?', 'My cap! My dignity!', 'Hairline\'s fine. Totally fine.', 'Don\'t look up here!', 'Cap! Cap! Cap!'];
export const CAP_SORRY = ['Oops! Sorry!', 'My bad!', 'Hehe. Sorry.'];
const cache = new Map();
// sprite set for James in a given cap skin (age 0 young, 2 old); skin 0 = the original
export function jamesCapSet(skin, age) { const k = skin + ':' + age; if (!cache.has(k)) { const S = CAP_SKINS[skin] || CAP_SKINS[0]; cache.set(k, buildHero({ ...HEROES.james, ...S.def, trucker: !!S.trucker }, age)); } return cache.get(k); }
export function ownedCaps(progress) { const a = new Set(progress.artifacts || []); return CAP_SKINS.map((c, i) => (!c.id || a.has(c.id)) ? i : -1).filter(i => i >= 0); }
// Sarah's hair ties: one hidden in every chapter's explore hub. She wears the one you pick (a little band at the back of her hair).
export const HAIR_TIES = [
  { id: null, name: 'Plain Brown Elastic', ch: 0, shape: 'hairtie', c1: '#6a4a3a', c2: '#8a6a5a' },
  { id: 't301', name: 'Black Elastic From the Gearshift', ch: 1, shape: 'hairtie', c1: '#2a2230', c2: '#e86a9a', lore: 'She always kept three on the gearshift. This one rolled under James\'s seat the first night.' },
  { id: 't302', name: 'Sunny Yellow Scrunchie', ch: 2, shape: 'scrunchie', c1: '#ffd76a', c2: '#fff6e0', lore: 'Worn to every Thursday ping pong game. Lucky. Allegedly.' },
  { id: 't303', name: 'Purple & Gold Bead Tie', ch: 3, shape: 'hairtie', c1: '#8a4ab0', c2: '#d8b04a', lore: 'Traded for a strand of parade beads on Frenchmen Street.' },
  { id: 't304', name: 'Red Flannel Scrunchie', ch: 4, shape: 'scrunchie', c1: '#c2453b', c2: '#2a1a2a', lore: 'Made from a scrap of the cabin curtain. Smells like woodsmoke.' },
  { id: 't305', name: 'Coiled Phone-Cord Tie', ch: 5, shape: 'hairtie', c1: '#e86a9a', c2: '#ffffff', lore: 'Spiral, pink, impossible to lose. Found anyway, behind the deli radiator.' },
  { id: 't306', name: 'Midnight Claw Clip', ch: 6, shape: 'claw', c1: '#3a5a9a', c2: '#c8f0ff', lore: 'Night-shift hair. Holds through a chase.' },
  { id: 't307', name: 'Velvet Burgundy Scrunchie', ch: 7, shape: 'scrunchie', c1: '#7a2a3a', c2: '#c86a7a', lore: 'Lupe\'s gift on the hardest week. "Pretty for the getting-back-up."' },
  { id: 't308', name: 'The One She Mailed Him', ch: 8, shape: 'hairtie', c1: '#b49ae0', c2: '#fff6e0', lore: 'Tucked in a letter with no note. He knew. He wore it on his wrist the whole year.' },
  { id: 't309', name: 'Sky Bandana Tie', ch: 9, shape: 'scrunchie', c1: '#6ab0e8', c2: '#ffffff', lore: 'Road-trip windows down, forty states of tangles.' },
  { id: 't310', name: 'Daisy Hair Tie', ch: 10, shape: 'hairtie', c1: '#ffffff', c2: '#ffd76a', lore: 'From the cottage garden. Every hair tie lives on James\'s wrist now.' },
];
export function ownedTies(progress) { const a = new Set(progress.artifacts || []); return HAIR_TIES.map((c, i) => (!c.id || a.has(c.id)) ? i : -1).filter(i => i >= 0); }

// Sarah's rings and earrings: one hidden in most chapter hubs, plus the custom French Market ring from Evie's stall.
// Orange and green stay reserved for health hearts, so jewelry uses gold, silver, rose, cream and jewel tones.
export const JEWELS = [
  { id: 'j301', name: 'Tiny Gold Hoops', ch: 1, kind: 'earring', shape: 'hoop', c1: '#e8c878', c2: '#fff6e0', lore: 'The little hoops she wore to the parking lot. She takes them off to sleep and never remembers where.' },
  { id: 'j302', name: 'Thursday Signet', ch: 2, kind: 'ring', shape: 'ring', c1: '#c8c8d0', c2: '#fff6e0', lore: 'A cheap silver band from a street cart after ping pong. She twists it when she is thinking.' },
  { id: 'j303', name: 'French Market Hoops', ch: 3, kind: 'earring', shape: 'hoop', c1: '#d8b04a', c2: '#9a4ad0', lore: 'Simple gold hoops from a tray in Jackson Square, an hour before the custom one. She bought both.' },
  { id: 'j304', name: 'Birch-Bark Studs', ch: 4, kind: 'earring', shape: 'earring', c1: '#e8dcc4', c2: '#8a5a3a', lore: 'Hank carved them from a fallen birch. Slightly itchy. Extremely Vermont.' },
  { id: 'j311', name: 'Horseshoe Studs', ch: 'NF', kind: 'earring', shape: 'earring', c1: '#c8d0e0', c2: '#7ab8e8', lore: 'Little silver horseshoes from a rack at the lodge. She said they were lucky. The zip line later agreed.' },
  { id: 'j305', name: 'Fire-Escape Ring', ch: 5, kind: 'ring', shape: 'ring', c1: '#c8904a', c2: '#8a4a2a', lore: 'A thin copper band from the fire escape. Resized with pliers and a lot of hope.' },
  { id: 'j306', name: 'Night-Shift Studs', ch: 6, kind: 'earring', shape: 'earring', c1: '#c8d0ff', c2: '#3a5a9a', lore: 'Small, dark, and they stay in through a chase. Night-shift jewelry.' },
  { id: 'j308', name: 'Platform Drop Earrings', ch: 8, kind: 'earring', shape: 'earring', c1: '#b49ae0', c2: '#fff6e0', lore: 'She wore them to the station. They caught the light when she turned around one last time.' },
  { id: 'j309', name: 'Road-Trip Pinky Ring', ch: 9, kind: 'ring', shape: 'ring', c1: '#d8a0c8', c2: '#fff6e0', lore: 'Picked up at a rest-stop case in Wyoming. Forty states of sun, still shiny.' },
  { id: 'j310', name: 'Cottage Garden Studs', ch: 10, kind: 'earring', shape: 'earring', c1: '#fff6e0', c2: '#ffd76a', lore: 'Little daisies. She wears them to pick tomatoes. James pretends not to notice how they catch the sun.' },
];
export function ownedJewels(progress) { const a = new Set(progress.artifacts || []); return JEWELS.filter(j => a.has(j.id)); }
export const JEWEL_CHARMS = [
  { id: 'cat', name: 'the little black cat', ring: 'a slim gold band with a tiny black cat charm', wish: 'Luna would have approved. She is judging it from the next sunbeam.' },
  { id: 'star', name: 'the shooting star', ring: 'a slim gold band with a tiny star charm', wish: 'The same star as the field by the path. She never took it off.' },
  { id: 'moon', name: 'the crescent moon', ring: 'a slim silver band with a little moon charm', wish: 'It catches every streetlight. James notices. Every time.' },
  { id: 'nine', name: 'the lucky nine', ring: 'a slim gold band with a tiny nine-ball charm', wish: 'Loser buys the next round, forever. The charm says so.' },
];
