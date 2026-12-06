import { CAP_SKINS, HAIR_TIES, JEWELS } from './caps.js';
// Keepsakes: one small, themed memory in every section of the game (cutscene, mini-game, level pocket, explore hub).
// Low cognitive load: 1 per scene/mini, 3 per level (the main artifact + 2 in explore pockets), 3 per hub.
// [id, name, shape, mainColor, accentColor, memory caption]
const K = (id, name, shape, c1, c2, cap) => ({ id, name, shape, c1, c2, lore: cap });
// ---- one per cutscene (awarded when the memory plays out)
export const CUT_KEEPS = {
  jewel_stall: K('m421', "Evie's Tray Cloth", 'hanky', '#fff6e0', '#d8b04a', 'A square of black velvet from the stall. It still has the shape of a ring pressed into it.'),
  niagara_arrive: K('m422', 'The Guest-Suite Key', 'suitekey', '#c8c8d0', '#d8b04a', 'A brass key on a wooden tag: LITTLE FALLS LODGE, UNIT 3. The listing photos did not do the hot tub justice.'),
  falls_in: K('m423', 'Two Yellow Ponchos', 'poncho', '#e8c040', '#1a1622', 'One-size-fits-nobody. They rustled down every tunnel and came out dripping, laughing, a little bit deaf.'),
  niagara_postcard: K('m426', 'Horseshoe Falls Postcard', 'lighthouse', '#7ab8e8', '#fff6e0', 'Written on the deck, never mailed. "We went behind it. We went over it. We still hear it."'),
  car_kiss: K('m416', 'The Longest Red Light', 'streetlamp', '#ff4a4a', '#3a3a4a', 'One red light on the way to Shooters. It turned green and nobody noticed. The guy behind them honked twice; the second one sounded like he was smiling.'),
  luna_goodbye: K('m417', 'Luna\'s Whisker', 'feather', '#f4efe6', '#1a1622', 'Found on the windowsill above the deli, in her sunny spot. Sewn into James\'s cap that night. She stayed in the lining and in the sky.'),
  vt_summit: K('m401', 'Red Trail Blaze', 'sign', '#d84a4a', '#fff6e0', 'Painted on a birch: SUMMIT 1.2 MI. Sarah read it as "basically there." It was not basically there.'),
  vt_sunset: K('m402', 'Two Carabiners, Clipped Together', 'rope', '#8a8aa8', '#ffd75e', 'Clipped together on the walk down in the dark. Never unclipped.'),
  kayak_putin: K('m403', 'Soggy Preserve Map', 'map', '#e8dcc4', '#3a7ab0', 'Folded wrong and dripping. Austin insists he knew where they were the whole time.'),
  bridge: K('m404', 'Austin\'s Waterproof Speaker', 'speaker', '#3a6ab0', '#ffd75e', 'Played one song on loop down the whole river. Nobody asked him to change it.'),
  fishing_spot: K('m405', 'Lucky Red Bobber', 'ball', '#d84a4a', '#ffffff', 'Alex\'s lucky bobber. "It\'s never caught anything. That\'s what makes it lucky."'),
  years_later: K('m445', 'The Thursday Calendar', 'calendar', '#fff6e0', '#5aa8ff', 'Two years of Thursdays, every one circled. James kept his on the back of his door at his dad\'s, right next to the Orioles schedule.'),
  spartaints_in: K('m413', 'Spartaints Apron', 'apron', '#fff6e0', '#c84a3a', 'Two aprons, embroidered SPARTAINTS in red. Sarah\'s has a garlic stain shaped like Vermont.'),
  spartaints_out: K('m414', 'Order Ticket #86', 'ticket', '#fff6e0', '#c84a3a', '"BADA-BING x3, EXTRA BING." The first ticket they ever got right. Sarah keeps it in the cap lining, next to the whisker.'),
  kayak_after: K('m406', 'Heart-Line River Stone', 'pebble', '#8a8a98', '#ffffff', 'Sarah found it in the shallows: a white line runs through it like a heart. It lives on the windowsill.'),
  intro: K('m001', 'Sarah\'s Rearview Mirror', 'mirror', '#8ab8d8', '#5a3a2a', 'She checked it four times before he walked up. He checked his flat cap twice.'),
  shooters: K('m002', 'The Shooters Nine Ball', 'poolball', '#ffd23a', '#1a1220', 'Sarah racked, James broke, nobody sank anything for ten minutes. Best worst game ever.'),
  afterpool: K('m003', 'Last-Call Pint Glass', 'beermug', '#e8a83a', '#c8d8e8', 'Two drinks over three games, then a tall water. Exactly enough courage for "same time next week?"'),
  stars: K('m004', 'Trunk Blanket Fringe', 'blanket', '#c84a5a', '#ffd75e', 'A thread from the blanket in her trunk. This blanket keeps showing up for the rest of their lives.'),
  kiss: K('m005', 'The Star They Both Picked', 'star', '#fff6c0', '#8ab8ff', 'They pointed at the same star at the same time. Then nobody was looking at stars.'),
  frontstep: K('m006', 'Green Front-Step Lighter', 'lighter', '#5ac08a', '#fff6c0', 'From the white stoop at her sister\'s. Half full, a little sticky. Their first smoke together started with one click.'),
  ch1end: K('m007', 'Morning-After Coffee', 'coffee', '#f4efe6', '#6a4024', 'Sarah\'s, on the white steps at 6:40 AM. James left for landscaping with a feather in his cap and zero sleep.'),
  brewhaha: K('m008', 'Brewhaha Ticket Stub', 'ticket', '#ffb05a', '#3a2018', 'ADMIT TWO. Basement. Mind the stairs and the heckler named Gary.'),
  brewhaha_after: K('m009', 'Open Mic Sign-Up Sheet', 'menu', '#fff6e0', '#e85a4a', 'Their names at the bottom, written as a joke. Kit circled them anyway.'),
  rooftop: K('m010', 'Rooftop String Bulb', 'streetlamp', '#ffd75e', '#fff6c0', 'One warm bulb from the string lights. It still flickers when someone laughs.'),
  garage: K('m011', 'Dented Ping Pong Ball', 'pingball', '#ffffff', '#e85a4a', 'Dented from the time James spiked it straight into the paint cans.'),
  pv_usual: K('m012', 'Extra Lime Wedge', 'lime', '#4a9a3a', '#c8f07a', 'The usual table. Lupe already knows: two, extra lime, keep the chips coming.'),
  ch2end: K('m013', 'Thursday Mix Tape', 'cassette', '#5a8ad0', '#fff6e0', 'Side A: songs for the drive to dinner. Side B: songs for the long way home.'),
  nola_arrive: K('m014', 'Balcony Beads', 'beads', '#9a4ad0', '#ffd23a', 'Caught off a French Quarter balcony in the first ten minutes. Purple, gold, a little sticky.'),
  trombone: K('m015', 'Big Earl\'s Practice Mute', 'trombone', '#e8b040', '#fff6c0', 'Earl tossed it into James\'s cap. "Play loud, live louder."'),
  saints: K('m016', 'Saints Game Program', 'football', '#8a5a32', '#fff6e0', 'They left in the third quarter. Neither of them has ever checked the final score.'),
  bite: K('m048', 'The Bite Mark', 'bitemark', '#f0c8a8', '#e8508a', 'Outside The Blacksmith\'s Rest, past midnight, he did the pirate voice. She could not handle it. Chomp. It still hurts to this day. He still does the voice.'),
  saints_leave: K('m049', 'The Yellow Penalty Flag', 'penaltyflag', '#ffd23a', '#e8e0d0', 'Row 40 threw it: "FLAG ON THE PLAY! TOO MUCH TONGUE! FIVE YARD PENALTY!" Penalty accepted. Repeat the down.'),
  vt_night: K('m060', 'A Snowflake That Didn\'t Melt', 'snowflake', '#c8e8ff', '#ffffff', '2:13 AM outside the cabin. It landed on the blanket and stayed perfect for one whole minute. They both counted.'),
  violin_spot: K('m017', 'Chrome\'s Extra String', 'drop', '#c8c8d0', '#fff6e0', 'A spare string off the metal violin. He tossed it into the plaza after the drop. Sarah caught it.'),
  riverwalk: K('m018', 'Mississippi Skipping Stone', 'pebble', '#8a8a9a', '#c8d8e8', 'Flat, smooth, perfect for skipping. Sarah kept it instead.'),
  circus: K('m019', 'The Raven\'s Feather', 'feather', '#fffaf0', '#8a7ab8', 'Corvin dropped it on the river steps between songs. Nobody saw him pick it back up.'),
  sandwich: K('m020', 'Silver Whistle Order Slip', 'nametag', '#e85a4a', '#3a2018', 'Two B.E.C., "applewood, over-medium, cheddar, Tabasco aioli, brioche - and keep them coming."'),
  pont_arrive: K('m440', 'Postcard: The Pontchartrain', 'postcard', '#e8dcc0', '#3affa0', 'The cream-colored tower on St. Charles Avenue, red awning at the door, a long green neon sign down the side, and two oaks hung with beads out front. "We stayed here."'),
  pont_lobby: K('m441', 'Skeleton Key with Red Tassel', 'suitekey', '#d8a848', '#c83a3a', 'A real brass key with a red silk tassel from the front desk of the Pontchartrain. Room 1427.'),
  pont_roof: K('m442', 'Hot Tin Matchbook', 'card', '#2a2a3c', '#d8a848', 'From the rooftop bar on the fourteenth floor. Inside the cover, in pen: "Eleven stars. No, twelve. Start over."'),
  pont_room: K('m443', 'Do Not Disturb Tag', 'sign', '#b8383a', '#f4efe6', 'Red, tasseled, and hung on the door at ten in the morning. They disturbed nobody and nobody disturbed them.'),
  sandwich_eat: K('m021', 'Chicory Coffee Cup', 'coffee', '#c8a070', '#fff6e0', 'Cafe au lait with chicory. James pretended to like it. Then he actually liked it.'),
  nola_postcard: K('m022', 'Green Streetcar Token', 'token', '#3a9a5a', '#fff6c0', 'One token they never used. The conductor waved them on.'),
  vt_arrive: K('m023', 'Hank\'s Cabin Hatchet', 'axe', '#c8c8d0', '#8a5a32', 'Hank lent it. James chopped wood for an hour and produced four pieces.'),
  vt_cabin: K('m024', 'Wood-Stove Kettle', 'kettle', '#5a6a7a', '#e8b040', 'Tea at 7, tea at 9, tea at 2 a.m. because it was 12 degrees inside.'),
  vt_postcard: K('m025', 'Pressed Maple Leaf', 'leaf', '#e85a2a', '#ffd75e', 'Pressed in the cabin guestbook. Red as the cabin door.'),
  deli_arrive: K('m026', 'The Brooklyn Deli Onion', 'onion', '#e8d0a8', '#7ab85a', 'Not in Brooklyn. Not a deli. Definitely onions.'),
  deli_home: K('m027', 'Apartment 3F Key', 'key', '#c8c8d0', '#e85a4a', 'Three flights up. The lock sticks unless you lift the door and say please.'),
  office: K('m028', 'Brooke Team Name Badge', 'nametag', '#2a5aa0', '#e85a4a', '"SARAH - TEAM PLAYER." The word TEAM is printed twice as big as her name.'),
  quit: K('m029', 'Two Weeks Notice', 'envelope', '#fff6e0', '#e85a4a', 'One sentence long. Signed with the pen David told her to "own."'),
  dogsit: K('m030', 'Rosa\'s Dog Whistle', 'whistle', '#c8c8d0', '#e85a4a', 'Fredrick ignores it. Levi howls along. Both get a treat anyway.'),
  deli_night: K('m031', 'Siren Earplugs', 'headphones', '#e8b040', '#3a3040', 'Foam earplugs. They work on sirens. They do not work on onions.'),
  robbery: K('m032', 'Officer Ruiz\'s Card', 'card', '#2a5aa0', '#fff6e0', '"Call me BEFORE you do anything heroic." They did not call first.'),
  ch3end: K('m033', 'Night Watch Flashlight', 'flashlight', '#3a3a4a', '#ffd75e', 'Batteries from the corner store. Courage from each other.'),
  thefall: K('m034', 'The Eviction Notice', 'paper', '#fff6e0', '#e85a4a', 'BROOKE TEAM. 30 DAYS. Printed in a font called Synergy.'),
  rockbottom: K('m035', 'The Bottom Rock', 'pebble', '#5a5060', '#8a7a90', 'James picked it up at the lowest point. "Well. Something to stand on."'),
  ch4end: K('m036', 'Lupe\'s Apron String', 'apron', '#e85a4a', '#fff6e0', 'She tied an apron on each of them. "One plate at a time."'),
  goodbye: K('m037', 'One-Way Train Ticket', 'ticket', '#c8d8e8', '#2a5aa0', 'One way. Not forever. She tucked the stub into his cap.'),
  phonecall: K('m038', 'Lucky Phone Quarter', 'coin', '#c8c8d0', '#fff6e0', 'For calls that ran long. Every call ran long.'),
  reunion: K('m039', 'Platform Hug Ticket Punch', 'stamp', '#5aa8ff', '#ffd75e', 'The conductor punched both tickets with a heart. He says he does not do that.'),
  road_start: K('m040', 'Tiny Van Keychain', 'van', '#e8b040', '#5a8ad0', 'Old van, new start. The keychain is a tiny version of the van.'),
  road_diner: K('m041', 'Nell\'s Cherry Pie Slice', 'slice', '#e85a4a', '#e8c890', 'Cherry, warm, on the house "for the couple who aren\'t a couple."'),
  road_montage: K('m042', 'State-Line Postcards', 'postcard', '#e8703a', '#5aa8ff', 'Forty-one postcards, one from every state line, all addressed to "us."'),
  road_postcard: K('m043', 'Marked-Up Road Atlas', 'map', '#e8d8a8', '#e85a4a', 'The route drawn in two markers: hers green, his blue.'),
  overgrown: K('m044', 'Traffic-Light Bird\'s Nest', 'nest', '#a8703a', '#8ab8ff', 'Built inside an old traffic light. The world is going green and quiet.'),
  campfire: K('m045', 'Marshmallow Stick', 'wood', '#8a5a32', '#fff6e0', 'Toasted, burnt, perfect. Another shooting star; the same wish.'),
  cottage: K('m046', 'Sunflower by the Door', 'sunflower', '#ffd23a', '#8a5a32', 'Planted the day they arrived. By summer it was taller than James\'s cap.'),
  ending: K('m047', 'The Last Postcard', 'stamp', '#e85a4a', '#ffd75e', 'Addressed to everyone they ever met. It just says: "Always."'),
};
// ---- one per mini-game that had none
export const MINI_KEEPS = {
  streetcar: K('m444', 'Brass Bell-Cord Tassel', 'bell', '#d8b048', '#c83a3a', 'The red tassel off the bell cord. The conductor let them keep it. "Ding ding. That\'s our stop."'),
  jewel: Object.assign(K('m419', 'The French Market Ring', 'charmring', '#e8c878', '#1a1622', 'A custom ring from a stall at the edge of the French Market. You built it together, on two phones: band, setting, charm, engraving. She has not taken it off since.'), { key: true }),
  passport: K('m420', 'Two Stamped Passports', 'passport', '#3a5a4a', '#c84a4a', 'A shared joke of a border crossing. The officer stamped both on the same second and said "Try not to fall in." They did not fall in.'),
  hottub: K('m425', 'Deck Towel, Still Damp', 'hanky', '#6a8ab0', '#fff6e0', 'They left it on the rail under the summer stars. It smelled like chlorine and a very large amount of water.'),
  zipline: K('m424', 'Zip Line Tag', 'ziptag', '#e8c040', '#1a1622', 'The zip line they never took, until the game gave it back. Sarah was ecstatic. The tag still says ALWAYS.'),
  onetake: K('m446', 'Over My Head, One Take', 'badge', '#ff6a2a', '#fff6e0', 'The whole run, start to finish, without a single slip. The ground fell. They didn\'t.'), // the 7-1 chase: a perfect clear only (never on a skip)
  luna_angel: K('m418', 'Angel Feather', 'feather', '#ffffff', '#ffe680', 'Left behind the first time Luna brought someone back. It weighs nothing. It glows a little when you are down.'),
  spartaints: K('m415', 'Gus\'s Pizza Peel', 'paddle', '#c8904a', '#c84a3a', 'Gus handed it over at closing: "For the Saturday double. You two run my kitchen better than me."'),
  hammock: K('m407', 'The Orange Hammock', 'hammock', '#ff8a3a', '#5a3a28', 'Two-person, orange, a little sun-faded. Tied between two trees on every good day since that summit.'),
  kayak: K('m408', 'Red Tandem Paddle', 'paddle', '#d84a4a', '#c8a070', 'Austin\'s spare. One blade chipped on a rock. The turtles will never let them forget it.'),
  bridgejump: K('m409', 'The Bridge-Jump Photo', 'splashphoto', '#3a7ab0', '#ff9ac8', 'Alex\'s photo: four people mid-air in their underwear, screaming. Framed. Hung by the door.'),
  fishing: K('m410', 'Sunfish Polaroid', 'fish', '#e8c040', '#6a9ad8', 'Sarah\'s first catch, held up proudly for one second, then sent home. "Bye, little guy."'),
  comedy: K('m050', 'Kit\'s Open-Mic Microphone', 'mic', '#3a3a4a', '#c8c8d0', 'Kit let them keep the dented spare. "For the next first date."'),
  tug: K('m051', 'Lupe\'s Hot Pepper', 'chili', '#e84a3a', '#4a8a3a', 'The tie-breaker for the last chip. James lost, then cried a little.'),
  violin: K('m052', 'Chrome\'s Signed Setlist', 'violin', '#c8c8d0', '#fff6e0', 'Scribbled in Sharpie: "To the loudest fan in the plaza. You were LOUD." Sarah framed it.'),
  loading: K('m053', 'The 99% Hourglass', 'clock', '#5aa8ff', '#fff6e0', 'Stuck at 99% until they both pressed the button. Coincidence? No.'),
  rooftops: K('m054', 'Thief\'s Lost Sneaker', 'shoe', '#e85a4a', '#fff6e0', 'Size 11. He ran the rest of the way in one shoe.'),
  hold: K('m055', 'Worn Work Glove', 'glove', '#c8a070', '#fff6e0', 'From the night neither of them let go.'),
  kitchen: K('m056', 'Lupe\'s Spatula', 'spoon', '#c8c8d0', '#5a3a22', 'Twelve plates, zero on the floor. She engraved it: "BACK ON YOUR FEET."'),
  split2: K('m057', 'The Song They Both Hummed', 'music', '#ff8ab8', '#fff6e0', 'Two houses, one tune. His dad asked who he was singing to. Everybody knew.'),
  kisscam: K('m059', 'Too-Salty Popcorn Bucket', 'popcorn', '#e84a3a', '#fff0b0', 'Section 112. More salt than corn. They finished every last kernel, then drank a gallon of water.'),
  drive: K('m058', 'Dashboard Compass', 'compass', '#3a8a5a', '#e85a4a', 'It spun wildly the whole drive, then settled pointing at the valley.'),
};
// ---- two per level, hidden in explore pockets (lofts, hollows, overlooks)
export const LEVEL_KEEPS = {
  'NF-1': [K('m433', 'Tunnel Ticket Stub', 'ticket', '#fff6e0', '#3a5a8a', 'Torn at the gate in a yellow poncho. The roar starts before you see the light.'), K('m434', 'A Pocketful of Mist', 'drop', '#c8e8ff', '#fff6e0', 'It was just water. It felt like a secret.')],
  'VT-3': [K('m411', 'Summit Pinecone', 'pinecone', '#8a5a3a', '#c8a070', 'From the last tree before the top. Sarah wanted a souvenir that was free.'), K('m412', 'Wild Blueberries', 'packet', '#4a5ab0', '#c8d0ff', 'Picked off the trail in a flat cap. The cap was purple for a week.')],
  '1-1': [K('m101', 'Canal Trail Mile Marker', 'sign', '#3a8a5a', '#fff6e0', 'Farmington Canal Heritage Trail, mile 0.5. They walked it twice that night and did not notice.'), K('m102', 'Police Station Parking Stub', 'ticket', '#c8d8e8', '#2a5aa0', 'Sarah parked in the visitor spot. Ruiz let it slide. Twice.')],
  '1-2': [K('m103', 'Smooth Canal Stone', 'pebble', '#8a9aa8', '#c8d8e0', 'Sarah skipped it four times off the old lock. James\'s sank. He kept hers.'), K('m104', 'Lock Keeper\'s Brochure', 'card', '#3a8a5a', '#ffd75e', 'History of Lock 12. Neither of them read it. James folded it into a very bad paper boat.')],
  '1-3': [K('m105', 'Trail Bench Plaque', 'sign', '#a8703a', '#ffd75e', '"For everyone who walked a little farther than they meant to." They did.'), K('m106', 'Cattail', 'leaf', '#8a6a3a', '#7ac08a', 'Picked from the canal edge. Sarah used it as a sword. James surrendered immediately.')],
  '2-1': [K('m107', 'Rooftop Lawn Flamingo', 'feather', '#ff8ab8', '#ffd75e', 'Plastic, pink, and somehow on the roof. Nobody knows how.'), K('m108', 'Rooftop Radio Dial', 'radio', '#5a6a7a', '#ffd75e', 'Stuck on the oldies station. They never changed it.')],
  '2-2': [K('m109', 'Cloud Nine Snow Globe', 'bubble', '#c8ecff', '#ff8ab8', 'Inside: two tiny figures on a cloud. Shake it and it rains glitter.'), K('m110', 'Daydream Paper Plane', 'paper', '#fff6e0', '#5aa8ff', 'Folded from a napkin. It flew farther than either of them expected.')],
  '2-3': [K('m111', 'Midnight Taco Wrapper', 'taco', '#e8c060', '#e84a3a', 'Two tacos, three a.m., zero regrets.'), K('m112', 'Corner Store Gummy Worm', 'rope', '#ff8ab8', '#7ad0a0', 'The last one. They split it lengthwise. Precisely.')],
  'NO-1': [K('m113', 'French Market Hot Sauce', 'bottle', '#e84a3a', '#ffd75e', 'Label: "Not for Tourists." They bought two.'), K('m114', 'Praline in Wax Paper', 'coin', '#c8904a', '#fff6e0', 'Melted in James\'s pocket by noon. Still delicious.')],
  'NO-2': [K('m115', 'Superdome Seat Cushion', 'chair', '#ffd23a', '#2a2030', 'Section 300, row way-up-there. They left it on the seat and came back for it.'), K('m116', 'Stadium Foam Fleur', 'flower', '#ffd23a', '#2a2030', 'Black and gold. Sarah wore it as a hat all the way to the hotel.')],
  'NO-3': [K('m117', 'Garden District Iron Leaf', 'leaf', '#3a3a4a', '#7ab85a', 'A curl of wrought-iron fence, fallen off and polished by the rain.'), K('m118', 'Live Oak Acorn', 'seed', '#8a5a32', '#c8a070', 'From the oak arch over St. Charles. Planted later, at the cottage.')],
  'VT-1': [K('m119', 'Birch Bark Note', 'bark', '#fff6e0', '#3a3a4a', 'Written on birch bark with a pencil stub: "We should get lost more."'), K('m120', 'Maple Syrup Bucket Tap', 'drop', '#c8703a', '#fff6c0', 'Hank showed them how to tap a tree. It took six hours to make a spoonful.')],
  'VT-2': [K('m121', 'Frozen Snowflake', 'snowflake', '#c8ecff', '#ffffff', 'It landed on James\'s mitten and somehow never melted in the memory.'), K('m122', 'Lost Wool Mitten', 'mitten', '#c84a5a', '#fff6e0', 'Sarah lost the left one. James gave her his. Both his hands froze.')],
  'BD-1': [K('m123', 'Third-Floor Mailbox Label', 'nametag', '#c8a070', '#3a2018', 'Their names on one strip of tape, slightly crooked.'), K('m124', 'Stairwell Lightbulb', 'streetlamp', '#ffd75e', '#3a3040', 'The landing bulb blinked for two years. They named it Gerald.')],
  'BD-2': [K('m125', 'Fire Escape Flowerpot', 'sprout', '#c8703a', '#7ab85a', 'One basil plant, three floors up, surviving on onion fumes.'), K('m126', 'Walt\'s Guitar Pick', 'pick', '#5aa8ff', '#fff6e0', 'Walt plays the blues on his fire escape every night at ten.')],
  'RD-1': [K('m127', 'Desert Roadrunner Feather', 'feather', '#8a6a4a', '#5aa8ff', 'Found by the highway. The roadrunner did not stop to explain.'), K('m128', 'Little Cactus in a Can', 'cactus', '#4a9a3a', '#ff8ab8', 'Rode on the dashboard for 3,000 miles. Still alive. Barely.')],
  'RD-3': [K('m129', 'Redwood Cone', 'pinecone', '#8a5a32', '#4a8a3a', 'Tiny cone from the tallest tree they ever saw. Funny how that works.'), K('m130', 'Fern Fossil', 'leaf', '#7a8a6a', '#c8c8b0', 'A fern pressed into a river stone, older than everything.')],
  'RD-2': [K('m131', 'Coastal Sea Glass', 'shard', '#7ad0c8', '#ffffff', 'Green sea glass, frosted by the Pacific.'), K('m132', 'Spiral Seashell', 'nest', '#f0c8a8', '#ff8ab8', 'Hold it to your ear: the sound of the van\'s heater.')],
  '3-1': [K('m133', 'Alley Cat Bell', 'bell', '#ffd75e', '#e85a4a', 'A stray\'s bell. It jingled the way Luna\'s used to.'), K('m134', 'Spray Can Cap', 'cube', '#e85a4a', '#2a2030', 'From the alley mural. Someone painted two tiny heroes in a flat cap.')],
  '3-2': [K('m135', 'Rooftop Pigeon Band', 'collar', '#c8c8d0', '#5aa8ff', 'A racing pigeon\'s leg band. The Pigeon King\'s cousin, probably.'), K('m136', 'Water Tower Bolt', 'bolt', '#8a8a9a', '#c8c8d0', 'Came loose during the chase. James says he meant to do that.')],
  '3-3': [K('m137', 'Dockside Rope Knot', 'rope', '#c8a070', '#8a5a32', 'Otto taught them a bowline. It held the whole night.'), K('m138', 'Harbor Gull Feather', 'feather', '#ffffff', '#8a8a9a', 'The gulls watched the whole showdown. Rude.')],
  '4-1': [K('m139', 'Quarry Hard Hat Sticker', 'badge', '#ffd23a', '#2a2030', '"SAFETY THIRD." Someone thought it was funny. It was.'), K('m140', 'Cracked Geode', 'shard', '#9a4ad0', '#e8c8ff', 'Plain rock outside, purple crystals inside. James said "like us." Sarah groaned.')],
  '4-2': [K('m141', 'Miner\'s Lucky Coin', 'coin', '#c8904a', '#fff6c0', 'Maya says every miner carries one. "For the way back up."'), K('m142', 'Glow Worm Jar', 'jar', '#7affb0', '#c8ecff', 'A little light at the very bottom. There always is.')],
  '4-3': [K('m143', 'Carabiner Clip', 'link', '#e85a4a', '#c8c8d0', 'Clipped together for the whole climb. Then for a lot longer.'), K('m144', 'Summit Prayer Flag', 'flag', '#5aa8ff', '#ffd23a', 'Tied at the top. Sarah wrote "up" on it. Just "up."')],
  // ch8 split screen (Jim t161u-t166u): one keepsake per road per stretch, each a small echo of the other person
  '5-1': [K('m145', 'Spartaints Box, Porch Delivery', 'card', '#f0e8d8', '#c84a3a', 'On his route: a Spartaints box on a stranger\'s porch. He knew who folded it.'), K('m146', 'His Cap, Slow Night', 'cap', '#6e5e50', '#fff6e0', 'Sarah wore it behind the counter when the dining room was empty. Gus pretended not to notice.')],
  '5-2': [K('m147', 'Rain-Soaked Shipping Label', 'envelope', '#c8d8e8', '#5a6a7a', 'Smudged in the rain. The street was hers. The house wasn\'t. He drove past it anyway.'), K('m148', 'Sister\'s Selfie', 'card', '#ff8ab8', '#fff6e0', 'Two sisters on the white condo steps. In the corner, a white van, very small, going by.')],
  '5-3': [K('m149', 'Same Sunset, Two Windshields', 'seed', '#ffb070', '#ffd23a', 'They each sent the other a photo of the same sunset, one minute apart.'), K('m150', 'Thursday, Circled', 'calendar', '#e85a4a', '#fff6e0', 'Every Thursday circled. Not a date. Not nothing. Thursday.')],
  '6-1': [K('m151', 'Ivy-Wrapped Street Sign', 'sign', '#4a8a3a', '#c8c8d0', 'MAIN ST. Mostly ivy now. Still points the right way.'), K('m152', 'Rooftop Garden Tomato Seed', 'tomato', '#e84a3a', '#4a8a3a', 'Someone kept a garden on a ruined roof. The tomatoes kept going.')],
  '6-2': [K('m153', 'Floating Rubber Duck', 'drop', '#ffd23a', '#e8703a', 'Bobbed past the flooded diner like it had somewhere to be.'), K('m154', 'Waterlogged Jukebox Coin', 'token', '#c8c8d0', '#5aa8ff', 'Still plays B-7 if you hum it.')],
  '6-3': [K('m155', 'Mountain Goat Bell', 'bell', '#c8904a', '#8a5a32', 'Rang from somewhere on the cliffs every time they made a good jump.'), K('m156', 'Wildflower Seed Pod', 'sprout', '#ff8ab8', '#4a8a3a', 'Scattered on the pass. Next spring it was all pink.')],
  '6-4': [K('m157', 'Valley Fence Post Nail', 'bolt', '#8a5a32', '#c8c8d0', 'From the old fence at the edge of the valley. Almost home.'), K('m158', 'Luna\'s Paw Print', 'paw', '#2a2030', '#c8a0ff', 'Pressed in the mud on the last mile, glowing faintly. She led them here.')],
};
// ---- explore hubs: one walkable space per chapter, three keepsakes each, no enemies
export const HUBS = {
  'HUB-1': { landmark: 'poolhall', ch: 0, after: 'intro', name: 'Farmington Canal Trail', ts: 'meadow', bg: 'dusk', noLuna: true, npc: 'ruiz', npcKey: 'hub1', music: 'ch1', police: true, keeps: [K('m201', 'Sarah\'s Car Air Freshener', 'leaf', '#7ad0a0', '#fff6e0', 'Pine-scented, shaped like a tree, absolutely not pine-scented.'), K('m202', 'Path Map Brochure', 'map', '#7ab85a', '#fff6e0', '"Farmington Canal Heritage Trail. Lit till 10." They took the long way anyway.'), K('m203', 'Duck Pond Bread Bag', 'packet', '#e8c890', '#e85a4a', 'For the ducks by the canal. James ate one slice. The ducks were furious.')] },
  'HUB-2': { landmark: 'pv', ch: 1, after: 'rooftop', name: 'The Old Neighborhood', ts: 'city', bg: 'rooftop', npc: 'kit', npcKey: 'hub2', music: 'ch2', keeps: [K('m204', 'Brewhaha Drink Coaster', 'coin', '#6a4024', '#ffd75e', '"Laugh responsibly." There is a phone number on the back. It is Kit\'s.'), K('m205', 'Laundromat Lost Sock', 'shoe', '#ff8ab8', '#ffffff', 'One pink sock, never claimed. James wears it on Thursdays.'), K('m206', 'Neighborhood Cat Treat', 'packet', '#c8a0ff', '#fff6e0', 'For the porch cats. One of them looks a lot like Luna.')] },
  'HUB-3': { landmark: 'market', ch: 2, after: 'nola_arrive', name: 'Jackson Square', ts: 'city', bg: 'nola', npc: 'mae', npcKey: 'hub3', music: 'nola', keeps: [K('m207', 'Tarot Card: The Lovers', 'card', '#9a4ad0', '#ffd23a', 'Miss Mae read their cards. "No, honey. The Friends card. I just made it up."'), K('m208', 'Street Painter\'s Brush', 'pick', '#c8703a', '#5aa8ff', 'He painted them in two minutes. Sarah\'s hair got extra flowy.'), K('m209', 'Beignet Sugar Packet', 'packet', '#ffffff', '#c8904a', 'Powdered sugar on everything for three days.')] },
  'HUB-4': { landmark: 'cabin', ch: 3, after: 'vt_cabin', name: 'The Cabin Clearing', ts: 'autumn', bg: 'vtwoods', npc: 'hank', npcKey: 'hub4', music: 'ch4', keeps: [K('m210', 'Woodpile Splinter', 'wood', '#a8703a', '#e8c890', 'From the woodpile James built with great pride and four logs.'), K('m211', 'Outhouse Moon Cutout', 'moon', '#ffd75e', '#3a3040', 'The little moon on the outhouse door. At night, the only light for a mile.'), K('m212', 'Snowshoe Strap', 'rope', '#5a3a22', '#c8c8d0', 'Sarah fell face-first into a drift. James laughed so hard he fell too.')] },
  'HUB-5': { lunaCat: true, lunaFollow: 'sarah', landmark: 'deli', ch: 4, after: 'deli_arrive', name: 'The Deli Block', ts: 'city', bg: 'delinight', npc: 'rosa', npcKey: 'hub5', music: 'deli', keeps: [K('m213', 'Corner Bodega Bell', 'bell', '#c8c8d0', '#e8b040', 'Dings when the door opens. The bodega cat ignores it.'), K('m214', 'Neighbor\'s Spare Umbrella', 'parasol', '#5a8ad0', '#fff6e0', 'Mr. Vic leaves it by the stoop "for whoever needs it." Usually them.'), K('m215', 'Laundry Quarter Roll', 'coin', '#c8c8d0', '#5a8ad0', 'Four flights to the laundry room. Twelve quarters. Every Sunday.')] },
  'HUB-6': { ch: 5, after: 'robbery', name: 'Precinct Plaza', ts: 'night', bg: 'alley', npc: 'ruiz', npcKey: 'hub6', music: 'nightwatch', police: true, keeps: [K('m216', 'Junior Detective Badge', 'badge', '#ffd23a', '#2a5aa0', 'Ruiz gave them each a plastic one. "Unofficial. Very unofficial."'), K('m217', 'Precinct Donut', 'coin', '#ff8ab8', '#c8904a', 'Strawberry frosting. Ruiz said it was evidence. Then ate half.'), K('m218', 'Neighborhood Watch Whistle', 'whistle', '#e8b040', '#3a3040', 'Blown once. Twelve people came running. Mostly with dogs.')] },
  'HUB-7': { landmark: 'pv', ch: 6, after: 'rockbottom', name: 'Lupe\'s Street', ts: 'city', bg: 'munchies', npc: 'lupe', npcKey: 'hub7', music: 'ch7', keeps: [K('m219', 'Help Wanted Sign', 'sign', '#e85a4a', '#fff6e0', 'Taped in Lupe\'s window the week they needed it. She swears it was a coincidence.'), K('m220', 'Community Board Flyer', 'paper', '#ffd23a', '#3a2018', '"Two friends, will work hard, very good at billiards."'), K('m221', 'Bus Pass, Monthly', 'card', '#5aa8ff', '#ffd23a', 'Getting back up looks like a lot of bus rides.')] },
  'HUB-8': { landmark: 'station', ch: 6, keepCh: 8, after: 'goodbye', name: 'The Station Platform', ts: 'highland', bg: 'station', npc: 'conductor', npcKey: 'hub8', music: 'ch8', keeps: [K('m222', 'Platform Penny, Flattened', 'coin', '#c8703a', '#e8c890', 'Left on the rails and squashed flat by the train that took her away.'), K('m223', 'Station Clock Key', 'key', '#c8904a', '#3a3040', 'The conductor winds the clock every day. "Time keeps going. So do people."'), K('m224', 'Window Fog Heart', 'heart', '#c8ecff', '#ffffff', 'Drawn on the train window. Gone in a minute. Remembered for years.')] },
  'HUB-9': { landmark: 'diner', ch: 8, after: 'road_diner', name: 'The Diner Lot', ts: 'desert', bg: 'desert', npc: 'nell', npcKey: 'hub9', music: 'ch9', keeps: [K('m225', 'Neon Diner Letter', 'bolt', '#ff5a8a', '#ffd23a', 'The "E" from EAT. It had been flickering since 1987.'), K('m226', 'Jukebox Song Card', 'cassette', '#e8703a', '#fff6e0', 'B-7: their song. Nell plays it whenever the van pulls in.'), K('m227', 'Road Trip Sunglasses', 'goggles', '#2a2030', '#e85a4a', 'Gas station sunglasses, $4. Survived four states and one sneeze.')] },
  'HUB-NF': { landmark: 'lodge', ch: 4, after: 'niagara_arrive', name: 'The Guest Suite Deck', ts: 'meadow', bg: 'fallsdusk', npc: 'wren', npcKey: 'hubnf', music: 'prosecco', steam: true, hottub: true, keeps: [K('m430', 'Maple Leaf Magnet', 'leaf', '#c84a3a', '#fff6e0', 'From a rack by the door. It lives on the cottage fridge forever, slightly crooked.'), K('m431', 'Listing Printout', 'paper', '#fff6e0', '#5a7a4a', '"Cozy suite, private deck, hot tub, falls in the distance." The photos were terrible. The place was perfect.'), K('m432', 'Deck Lantern', 'streetlamp', '#e8c878', '#3a3a4a', 'They left it on until the bats came out. Then they left it on some more.')] },
  'HUB-10': { landmark: 'cottage', ch: 9, after: 'cottage', name: 'The Cottage Garden', ts: 'valley', bg: 'valley', npc: 'lupe', npcKey: 'hub10', music: 'ending', keeps: [K('m228', 'Garden Trowel', 'spoon', '#7a8a6a', '#8a5a32', 'For the tomato patch. And the potato patch. And, eventually, a third patch.'), K('m229', 'Watering Can Rose', 'drop', '#5aa8ff', '#c8c8d0', 'Sprinkles like a tiny rainstorm. Fredrick hates it. Levi loves it.'), K('m230', 'Luna\'s Garden Stone', 'paw', '#2a2030', '#ffd75e', 'A stone painted with a little black cat with a halo, set by the window.')] },
};
export const HUB_LINES = {
  hub1: [['ruiz', 'Evening. Canal trail runs for miles. Lit till ten. Take your time.'], ['ruiz', 'And try the duck pond. Bring bread. Do not eat the bread.']],
  hub2: [['kit', 'You two again! The neighborhood\'s full of stories. Look up, look down, look behind the laundromat.']],
  hub3: [['mae', 'Jackson Square, sugar. Painters, readers, music on every corner. Go find yourselves a little magic.']],
  hub4: [['hank', 'Clearing\'s all yours. Woodpile, creek, the outhouse with the moon. Watch for ice.'], ['hank', 'What happened to your arm, son?'], ['james', 'New Orleans happened. It still hurts to this day.'], ['sarah', 'He loves it.']],
  hub5: [['rosa', 'Welcome to the block! Bodega on the corner, laundry in the basement, onions... everywhere.']],
  hub6: [['ruiz', 'Plaza\'s quiet tonight. Thanks to you two, honestly. Look around. Unofficially.']],
  hub7: [['lupe', 'Mijos. Walk around a little. Breathe. The street is not going anywhere, and neither are you.']],
  hub8: [['conductor', 'Train leaves when it leaves. Walk the platform. People leave things here. Memories, mostly.']],
  hub9: [['nell', 'Pie\'s in the oven. Stretch your legs, check the lot. Folks leave all kinds of things out here.']],
  hub10: [['lupe', 'Your garden! Look at it. Go on, see what grew. Dinner at six.']],
  hubnf: [['wren', 'Unit 3 is yours. Deck, hot tub, the falls are louder after dark. Watch your step on the wet boards.'], ['wren', 'And if anyone asks, I never told you the path behind the falls is the good one.']],
};
// James's caps and Sarah's hair ties: one of each in every chapter hub (cap on the boost pillar, hair tie in the nook)
for (const [hid, h] of Object.entries(HUBS)) {
  // chapter collectibles live on the numbered chapter hub (HUB-5), not the Niagara detour hub
  if (hid !== 'HUB-NF') {
    // keepCh: the station platform sits in chapter 7 (the goodbye) but holds chapter 8's set (the year apart), which has no hub of its own
    const kc = h.keepCh ?? h.ch + 1;
    const c = CAP_SKINS.find(x => x.ch === kc), t = HAIR_TIES.find(x => x.ch === kc), jw = JEWELS.find(x => x.ch === kc);
    if (c && !h.keeps.some(k => k.id === c.id)) h.keeps.push({ ...K(c.id, c.name, c.trucker ? 'truckercap' : 'flatcap', c.def.cap, c.def.capF || c.def.capL, c.lore), cap: true });
    if (t && !h.keeps.some(k => k.id === t.id)) h.keeps.push({ ...K(t.id, t.name, t.shape, t.c1, t.c2, t.lore), tie: true });
    if (jw && !h.keeps.some(k => k.id === jw.id)) h.keeps.push({ ...K(jw.id, jw.name, jw.shape, jw.c1, jw.c2, jw.lore), jewel: true });
  } else {
    const jw = JEWELS.find(x => x.ch === 'NF');
    if (jw && !h.keeps.some(k => k.id === jw.id)) h.keeps.push({ ...K(jw.id, jw.name, jw.shape, jw.c1, jw.c2, jw.lore), jewel: true });
  }
}
export const ALL_KEEPS = [...Object.values(CUT_KEEPS), ...Object.values(MINI_KEEPS), ...Object.values(LEVEL_KEEPS).flat(), ...Object.values(HUBS).flatMap(h => h.keeps)];
