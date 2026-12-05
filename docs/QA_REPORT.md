# Always. - QA report: reachability + two-phone playthrough

Two independent checks:
1. **Static reachability** (tests/reach.mjs): every level/hub/secret room/challenge is built exactly as in game and flood-filled from spawn with the co-op move set (jump, boost up to 7 tiles, ladders, springs, movers). PASS = the item's tile is reachable. Keepsakes are also checked with a solo 4-tile jump.
2. **Full-campaign playthrough on two phones** (tests/campaign.mjs): host (iPhone 16 Pro Max viewport) + guest (iPhone XR viewport) online through every step to the credits, then every challenge. PASS = the item was actually collected through the game's own pickup/award code and synced.

## Playthrough result

- Reached the credits: **YES** after 211 screens; guest ended on CreditsScene.
- Softlocks / forced steps: **4** - 0-15 (stuck 613s in Comedy phase=play); 4-8 (stuck 297s in CutScene phase=undefined); 5-3 (stuck 335s in Rooftops phase=play); 9-4 (stuck 354s in Drive phase=play)
- Page errors on either phone: **2**
- Steps completed: 133
- Artifacts + keepsakes collected: host 251/251, guest copy 251/251
- Secret rooms entered: 10/10; challenges cleared: 6/6
- Luna moments seen: level:HUB-1, level:1-1, level:secret-s03, level:2-3, level:paranoia, level:NO-1, level:HUB-4, level:VT-3, level:3-2, level:secret-s06, level:4-1, level:4-2, level:secret-s07, level:HUB-7, level:weight, level:5-2, level:5-3, level:secret-s09, level:RD-2, level:6-2, level:6-4
- Dog companions: unlocked=true; seen helping in 32 levels

## Reachability checklist (every secret, artifact and keepsake)

| Item | Where | Kind | Static reach | Collected in playthrough |
|---|---|---|---|---|
| Lost Dog Flyer | Ch1 1-1 The Walk Back | level | PASS | PASS |
| Shooters Coaster | Ch1 1-2 Hazy Downtown | level | PASS | PASS |
| Firefly Jar | Ch1 1-3 Park After Dark | level | PASS | PASS |
| Rooftop Lawn Chair | Ch2 2-1 Rooftop Haze | level | PASS | PASS |
| Cloud in a Bottle | Ch2 2-2 Cloud Nine | level | PASS | PASS |
| Hot Sauce Packet | Ch2 2-3 Munchies Run | level | PASS | PASS |
| Torn Ski Mask | Ch6 3-1 Back Alleys | level | PASS | PASS |
| Rooftop Antenna Bit | Ch6 3-2 Rooftop Chase | level | PASS | PASS |
| Ledger of Big Sal | Ch6 3-3 The Docks | level | PASS | PASS |
| Cracked Hard Hat | Ch7 4-1 Crumbling Ground | level | PASS | PASS |
| Miner's Candle | Ch7 4-2 Rock Bottom | level | PASS | PASS |
| Climbing Rope | Ch7 4-3 The Climb | level | PASS | PASS |
| Platform Clock Hand | Ch8 5-1 Two Roads | level | PASS | PASS |
| Unsent Postcard | Ch8 5-2 Long Distance | level | PASS | PASS |
| Thursday Calendar | Ch8 5-3 The Way Back | level | PASS | PASS |
| Ivy-Covered Sign | Ch10 6-1 Reclaimed City | level | PASS | PASS |
| Floating Diner Menu | Ch10 6-2 Flooded Highway | level | PASS | PASS |
| Pressed Mountain Flower | Ch10 6-3 Wild Pass | level | PASS | PASS |
| Valley Map | Ch10 6-4 The Last Mile | level | PASS | PASS |
| The 8-Ball | Ch1 1-1 The Walk Back | secret room | PASS | PASS |
| Chalk Cube (Blue) | Ch1 1-2 Hazy Downtown | secret room | PASS | PASS |
| Chimney Seedling | Ch2 2-1 Rooftop Haze | secret room | PASS | PASS |
| Rainbow Shard | Ch2 2-2 Cloud Nine | secret room | PASS | PASS |
| Case File #27 | Ch6 3-1 Back Alleys | secret room | PASS | PASS |
| Ship in a Bottle | Ch6 3-3 The Docks | secret room | PASS | PASS |
| Heart Crystal | Ch7 4-2 Rock Bottom | secret room | PASS | PASS |
| Lost Glove | Ch8 5-1 Two Roads | secret room | PASS | PASS |
| Carved Initials | Ch8 5-3 The Way Back | secret room | PASS | PASS |
| Jukebox Coin | Ch10 6-2 Flooded Highway | secret room | PASS | PASS |
| Golden Cue Tip | Challenge: Trick Shot Alley | challenge | PASS | PASS |
| Anti-Gravity Sneaker | Challenge: Zero-G Zigzag | challenge | PASS | PASS |
| Night Vision Goggles | Challenge: Lights Out | challenge | PASS | PASS |
| Bottomless Pit Pebble | Challenge: Freefall Gauntlet | challenge | PASS | PASS |
| Two-Way Radio | Challenge: Two Lanes, One Heart | challenge | PASS | PASS |
| Rusted Robot Heart | Challenge: Root & Rust | challenge | PASS | PASS |
| Powdered Sugar Beignet | Ch3 NO-1 The French Market | level | PASS | PASS |
| Foam Finger | Ch3 NO-2 Stadium Escape | level | PASS | PASS |
| St. Charles Streetcar Pass | Ch3 St. Charles Streetcar | mini | PASS | PASS |
| The Raven's Guitar Pick | Ch3 The Raven's Song | mini | n/a (awarded on completion) | PASS |
| Second Line Handkerchief | Ch3 Second Line | mini | n/a (awarded on completion) | PASS |
| Perfect Pinecone | Ch4 VT-1 Into the Woods | level | PASS | PASS |
| Frost-Fern Window Sketch | Ch4 VT-2 Frosty Morning Trail | level | PASS | PASS |
| Cabin Guestbook Page | Ch4 Frozen Night | cut | n/a (awarded on completion) | PASS |
| The Onion Doormat | Ch5 BD-1 Three Flights Up | level | PASS | PASS |
| Walt's Drumsticks | Ch5 BD-2 Fire Escape Nights | level | PASS | PASS |
| Fuzzy Dice | Ch9 RD-1 Desert Highway | level | PASS | PASS |
| Frost Constellation Sketch | Ch4 Too Cold to Sleep | mini | n/a (awarded on completion) | PASS |
| Silver Whistle B.E.C. | Ch3 Silver Whistle B.E.C. | mini | n/a (awarded on completion) | PASS |
| Oak Beads | Ch3 St. Charles Streetcar | mini | n/a (awarded on completion) | PASS |
| Garden District Postcard | Ch3 St. Charles Streetcar | mini | n/a (awarded on completion) | PASS |
| A Stone from Behind the Falls | Ch5 NF-1 Behind the Falls | level | ? | PASS |
| Summit Logbook Page | Ch4 VT-3 The Summit Trail | level | PASS | PASS |
| Redwood Bark Rubbing | Ch9 RD-3 Redwood Giants | level | PASS | PASS |
| The Lighthouse Postcard | Ch9 RD-2 Coastal Highway | level | PASS | PASS |
| Evie's Tray Cloth (keepsake) | Ch3 Evie's Stall | cut | n/a (awarded on completion) | PASS |
| The Guest-Suite Key (keepsake) | Ch5 Little Falls Lodge | cut | n/a (awarded on completion) | PASS |
| Two Yellow Ponchos (keepsake) | Ch5 Behind the Falls | cut | n/a (awarded on completion) | PASS |
| Horseshoe Falls Postcard (keepsake) | Ch5 Horseshoe Postcard | cut | n/a (awarded on completion) | PASS |
| The Lamp on the Path (keepsake) | Ch1 The Lamp on the Path | cut | n/a (awarded on completion) | PASS |
| Luna's Collar Tag (keepsake) | Ch2 The Last Sunbeam | cut | n/a (awarded on completion) | PASS |
| Red Trail Blaze (keepsake) | Ch4 vt_summit | cut | n/a (awarded on completion) | PASS |
| Two Carabiners, Clipped Together (keepsake) | Ch4 vt_sunset | cut | n/a (awarded on completion) | PASS |
| Soggy Preserve Map (keepsake) | Ch5 kayak_putin | cut | n/a (awarded on completion) | PASS |
| Austin's Waterproof Speaker (keepsake) | Ch5 bridge | cut | n/a (awarded on completion) | PASS |
| Lucky Red Bobber (keepsake) | Ch5 fishing_spot | cut | n/a (awarded on completion) | PASS |
| Spartaints Apron (keepsake) | Ch5 spartaints_in | cut | n/a (awarded on completion) | PASS |
| Order Ticket #86 (keepsake) | Ch5 spartaints_out | cut | n/a (awarded on completion) | PASS |
| Heart-Line River Stone (keepsake) | Ch5 kayak_after | cut | n/a (awarded on completion) | PASS |
| Sarah's Rearview Mirror (keepsake) | Ch1 The Parking Lot | cut | n/a (awarded on completion) | PASS |
| The Shooters Nine Ball (keepsake) | Ch1 Shooters | cut | n/a (awarded on completion) | PASS |
| Last-Call Pint Glass (keepsake) | Ch1 Last Call | cut | n/a (awarded on completion) | PASS |
| Trunk Blanket Fringe (keepsake) | Ch1 The Field Blanket | cut | n/a (awarded on completion) | PASS |
| The Star They Both Picked (keepsake) | ? | ? | ? | PASS |
| Green Front-Step Lighter (keepsake) | Ch1 The Front Step | cut | n/a (awarded on completion) | PASS |
| Morning-After Coffee (keepsake) | Ch1 Morning After | cut | n/a (awarded on completion) | PASS |
| Brewhaha Ticket Stub (keepsake) | Ch1 Brewhaha | cut | n/a (awarded on completion) | PASS |
| Open Mic Sign-Up Sheet (keepsake) | Ch1 After the Show | cut | n/a (awarded on completion) | PASS |
| Rooftop String Bulb (keepsake) | Ch2 The Rooftop | cut | n/a (awarded on completion) | PASS |
| Dented Ping Pong Ball (keepsake) | Ch2 The Garage | cut | n/a (awarded on completion) | PASS |
| Extra Lime Wedge (keepsake) | Ch2 The Usual | cut | n/a (awarded on completion) | PASS |
| Thursday Mix Tape (keepsake) | Ch2 Thursdays | cut | n/a (awarded on completion) | PASS |
| Balcony Beads (keepsake) | Ch3 Arriving in NOLA | cut | n/a (awarded on completion) | PASS |
| Big Earl's Practice Mute (keepsake) | Ch3 Big Earl | cut | n/a (awarded on completion) | PASS |
| Saints Game Program (keepsake) | Ch3 The Saints Game | cut | n/a (awarded on completion) | PASS |
| The Bite Mark (keepsake) | Ch3 bite | cut | n/a (awarded on completion) | PASS |
| The Yellow Penalty Flag (keepsake) | Ch3 saints_leave | cut | n/a (awarded on completion) | PASS |
| A Snowflake That Didn't Melt (keepsake) | Ch4 Frozen Night | cut | n/a (awarded on completion) | PASS |
| Chrome's Extra String (keepsake) | Ch3 Outside the Dome | cut | n/a (awarded on completion) | PASS |
| Mississippi Skipping Stone (keepsake) | Ch3 By the River | cut | n/a (awarded on completion) | PASS |
| The Raven's Feather (keepsake) | Ch3 The Raven | cut | n/a (awarded on completion) | PASS |
| Silver Whistle Order Slip (keepsake) | Ch3 Silver Whistle Cafe | cut | n/a (awarded on completion) | PASS |
| Postcard: The Pontchartrain (keepsake) | Ch3 The Pontchartrain (exterior, dusk) | cut | n/a (awarded on completion) | PASS |
| Skeleton Key with Red Tassel (keepsake) | Ch3 Keys with Red Tassels (lobby) | cut | n/a (awarded on completion) | PASS |
| Hot Tin Matchbook (keepsake) | Ch3 Hot Tin Rooftop (night) | cut | n/a (awarded on completion) | PASS |
| Do Not Disturb Tag (keepsake) | Ch3 Room 1427 | cut | n/a (awarded on completion) | PASS |
| Chicory Coffee Cup (keepsake) | Ch3 Absolutely Delicious | cut | n/a (awarded on completion) | PASS |
| Green Streetcar Token (keepsake) | Ch3 NOLA Postcard | cut | n/a (awarded on completion) | PASS |
| Hank's Cabin Hatchet (keepsake) | Ch4 Into the Woods | cut | n/a (awarded on completion) | PASS |
| Wood-Stove Kettle (keepsake) | Ch4 The Cabin | cut | n/a (awarded on completion) | PASS |
| Pressed Maple Leaf (keepsake) | Ch4 Vermont Postcard | cut | n/a (awarded on completion) | PASS |
| The Brooklyn Deli Onion (keepsake) | Ch5 The Brooklyn Deli | cut | n/a (awarded on completion) | PASS |
| Apartment 3F Key (keepsake) | Ch5 Third Floor | cut | n/a (awarded on completion) | PASS |
| Brookstone Name Badge (keepsake) | Ch5 Brookstone Team Realty | cut | n/a (awarded on completion) | PASS |
| Two Weeks Notice (keepsake) | Ch5 Two Weeks Notice | cut | n/a (awarded on completion) | PASS |
| Rosa's Dog Whistle (keepsake) | Ch5 Rosa's Dogs | cut | n/a (awarded on completion) | PASS |
| Siren Earplugs (keepsake) | Ch5 Onions and Sirens | cut | n/a (awarded on completion) | PASS |
| Officer Ruiz's Card (keepsake) | Ch6 Trouble Downstairs | cut | n/a (awarded on completion) | PASS |
| Night Watch Flashlight (keepsake) | Ch6 Heroes | cut | n/a (awarded on completion) | PASS |
| The Eviction Notice (keepsake) | Ch7 The Fall | cut | n/a (awarded on completion) | PASS |
| The Bottom Rock (keepsake) | Ch7 Rock Bottom | cut | n/a (awarded on completion) | PASS |
| Lupe's Apron String (keepsake) | Ch7 Getting Up | cut | n/a (awarded on completion) | PASS |
| One-Way Train Ticket (keepsake) | Ch8 The Goodbye | cut | n/a (awarded on completion) | PASS |
| Lucky Phone Quarter (keepsake) | Ch8 The Phone Call | cut | n/a (awarded on completion) | PASS |
| Platform Hug Ticket Punch (keepsake) | Ch8 Reunion | cut | n/a (awarded on completion) | PASS |
| Tiny Van Keychain (keepsake) | Ch9 Hit the Road | cut | n/a (awarded on completion) | PASS |
| Nell's Cherry Pie Slice (keepsake) | Ch9 Roadside Diner | cut | n/a (awarded on completion) | PASS |
| State-Line Postcards (keepsake) | Ch9 Miles and Miles | cut | n/a (awarded on completion) | PASS |
| Marked-Up Road Atlas (keepsake) | Ch9 Road Postcard | cut | n/a (awarded on completion) | PASS |
| Traffic-Light Bird's Nest (keepsake) | Ch10 Where Nature Won | cut | n/a (awarded on completion) | PASS |
| Marshmallow Stick (keepsake) | Ch10 Campfire | cut | n/a (awarded on completion) | PASS |
| Sunflower by the Door (keepsake) | Ch10 The Cottage | cut | n/a (awarded on completion) | PASS |
| The Last Postcard (keepsake) | Ch10 Always | cut | n/a (awarded on completion) | PASS |
| Brass Bell-Cord Tassel (keepsake) | Ch3 St. Charles Streetcar | mini | n/a (awarded on completion) | PASS |
| The French Market Ring (key) | Ch3 The French Market Ring | mini | n/a (awarded on completion) | PASS |
| Two Stamped Passports (keepsake) | Ch5 Two Passports | mini | n/a (awarded on completion) | PASS |
| Deck Towel, Still Damp (keepsake) | Ch5 The Deck at Night | mini | n/a (awarded on completion) | PASS |
| Zip Line Tag (keepsake) | Ch5 The Zip Line We Never Took | mini | n/a (awarded on completion) | PASS |
| Angel Feather (keepsake) | ? | ? | ? | PASS |
| Gus's Pizza Peel (keepsake) | Ch5 Spartaints | mini | n/a (awarded on completion) | PASS |
| The Orange Hammock (keepsake) | Ch4 The Orange Hammock | mini | n/a (awarded on completion) | PASS |
| Red Tandem Paddle (keepsake) | Ch5 Down the Preserve | mini | n/a (awarded on completion) | PASS |
| The Bridge-Jump Photo (keepsake) | Ch5 The Bridge Jump | mini | n/a (awarded on completion) | PASS |
| Sunfish Polaroid (keepsake) | Ch5 Gone Fishing | mini | n/a (awarded on completion) | PASS |
| Kit's Open-Mic Microphone (keepsake) | Ch1 Brewhaha Open Mic | mini | n/a (awarded on completion) | PASS |
| Lupe's Hot Pepper (keepsake) | Ch2 The Last Chip | mini | n/a (awarded on completion) | PASS |
| Chrome's Signed Setlist (keepsake) | Ch3 Chrome at the Dome | mini | n/a (awarded on completion) | PASS |
| The 99% Hourglass (keepsake) | Ch6 Please Wait | mini | n/a (awarded on completion) | PASS |
| Thief's Lost Sneaker (keepsake) | Ch6 Thief on the Roofs | mini | n/a (awarded on completion) | PASS |
| Worn Work Glove (keepsake) | Ch7 Hold On | mini | n/a (awarded on completion) | PASS |
| Lupe's Spatula (keepsake) | Ch7 Kitchen Rush | mini | n/a (awarded on completion) | PASS |
| The Song They Both Hummed (keepsake) | Ch8 Long Distance Duet | mini | n/a (awarded on completion) | PASS |
| Too-Salty Popcorn Bucket (keepsake) | Ch3 Salty Popcorn | mini | n/a (awarded on completion) | PASS |
| Dashboard Compass (keepsake) | Ch10 Night Drive | mini | n/a (awarded on completion) | PASS |
| Tunnel Ticket Stub (keepsake) | Ch5 NF-1 Behind the Falls | level | ? | PASS |
| A Pocketful of Mist (keepsake) | Ch5 NF-1 Behind the Falls | level | ? | PASS |
| Summit Pinecone (keepsake) | Ch4 VT-3 The Summit Trail | level | PASS | PASS |
| Wild Blueberries (keepsake) | Ch4 VT-3 The Summit Trail | level | PASS | PASS |
| Walking Path Mile Marker (keepsake) | Ch1 1-1 The Walk Back | level | PASS | PASS |
| Police Station Parking Stub (keepsake) | Ch1 1-1 The Walk Back | level | PASS | PASS |
| Shooters Cue Chalk Wrapper (keepsake) | Ch1 1-2 Hazy Downtown | level | PASS | PASS |
| Downtown Bar Matchbook (keepsake) | Ch1 1-2 Hazy Downtown | level | PASS | PASS |
| Park Bench Plaque (keepsake) | Ch1 1-3 Park After Dark | level | PASS | PASS |
| Swing-Set Chain Link (keepsake) | Ch1 1-3 Park After Dark | level | PASS | PASS |
| Rooftop Lawn Flamingo (keepsake) | Ch2 2-1 Rooftop Haze | level | PASS | PASS |
| Rooftop Radio Dial (keepsake) | Ch2 2-1 Rooftop Haze | level | PASS | PASS |
| Cloud Nine Snow Globe (keepsake) | Ch2 2-2 Cloud Nine | level | PASS | PASS |
| Daydream Paper Plane (keepsake) | Ch2 2-2 Cloud Nine | level | PASS | PASS |
| Midnight Taco Wrapper (keepsake) | Ch2 2-3 Munchies Run | level | PASS | PASS |
| Corner Store Gummy Worm (keepsake) | Ch2 2-3 Munchies Run | level | PASS | PASS |
| French Market Hot Sauce (keepsake) | Ch3 NO-1 The French Market | level | PASS | PASS |
| Praline in Wax Paper (keepsake) | Ch3 NO-1 The French Market | level | PASS | PASS |
| Superdome Seat Cushion (keepsake) | Ch3 NO-2 Stadium Escape | level | PASS | PASS |
| Stadium Foam Fleur (keepsake) | Ch3 NO-2 Stadium Escape | level | PASS | PASS |
| Garden District Iron Leaf (keepsake) | Ch3 St. Charles Streetcar | mini | PASS | PASS |
| Live Oak Acorn (keepsake) | Ch3 St. Charles Streetcar | mini | PASS | PASS |
| Birch Bark Note (keepsake) | Ch4 VT-1 Into the Woods | level | PASS | PASS |
| Maple Syrup Bucket Tap (keepsake) | Ch4 VT-1 Into the Woods | level | PASS | PASS |
| Frozen Snowflake (keepsake) | Ch4 VT-2 Frosty Morning Trail | level | PASS | PASS |
| Lost Wool Mitten (keepsake) | Ch4 VT-2 Frosty Morning Trail | level | PASS | PASS |
| Third-Floor Mailbox Label (keepsake) | Ch5 BD-1 Three Flights Up | level | PASS | PASS |
| Stairwell Lightbulb (keepsake) | Ch5 BD-1 Three Flights Up | level | PASS | PASS |
| Fire Escape Flowerpot (keepsake) | Ch5 BD-2 Fire Escape Nights | level | PASS | PASS |
| Walt's Guitar Pick (keepsake) | Ch5 BD-2 Fire Escape Nights | level | PASS | PASS |
| Desert Roadrunner Feather (keepsake) | Ch9 RD-1 Desert Highway | level | PASS | PASS |
| Little Cactus in a Can (keepsake) | Ch9 RD-1 Desert Highway | level | PASS | PASS |
| Redwood Cone (keepsake) | Ch9 RD-3 Redwood Giants | level | PASS | PASS |
| Fern Fossil (keepsake) | Ch9 RD-3 Redwood Giants | level | PASS | PASS |
| Coastal Sea Glass (keepsake) | Ch9 RD-2 Coastal Highway | level | PASS | PASS |
| Spiral Seashell (keepsake) | Ch9 RD-2 Coastal Highway | level | PASS | PASS |
| Alley Cat Bell (keepsake) | Ch6 3-1 Back Alleys | level | PASS | PASS |
| Spray Can Cap (keepsake) | Ch6 3-1 Back Alleys | level | PASS | PASS |
| Rooftop Pigeon Band (keepsake) | Ch6 3-2 Rooftop Chase | level | PASS | PASS |
| Water Tower Bolt (keepsake) | Ch6 3-2 Rooftop Chase | level | PASS | PASS |
| Dockside Rope Knot (keepsake) | Ch6 3-3 The Docks | level | PASS | PASS |
| Harbor Gull Feather (keepsake) | Ch6 3-3 The Docks | level | PASS | PASS |
| Quarry Hard Hat Sticker (keepsake) | Ch7 4-1 Crumbling Ground | level | PASS | PASS |
| Cracked Geode (keepsake) | Ch7 4-1 Crumbling Ground | level | PASS | PASS |
| Miner's Lucky Coin (keepsake) | Ch7 4-2 Rock Bottom | level | PASS | PASS |
| Glow Worm Jar (keepsake) | Ch7 4-2 Rock Bottom | level | PASS | PASS |
| Carabiner Clip (keepsake) | Ch7 4-3 The Climb | level | PASS | PASS |
| Summit Prayer Flag (keepsake) | Ch7 4-3 The Climb | level | PASS | PASS |
| Station Platform Pigeon Snack (keepsake) | Ch8 5-1 Two Roads | level | PASS | PASS |
| Departure Board Letter (keepsake) | Ch8 5-1 Two Roads | level | PASS | PASS |
| Storm-Soaked Letter (keepsake) | Ch8 5-2 Long Distance | level | PASS | PASS |
| Long Distance Phone Card (keepsake) | Ch8 5-2 Long Distance | level | PASS | PASS |
| Dawn Road Sunflower Seed (keepsake) | Ch8 5-3 The Way Back | level | PASS | PASS |
| Thursday Dinner Reservation (keepsake) | Ch8 5-3 The Way Back | level | PASS | PASS |
| Ivy-Wrapped Street Sign (keepsake) | Ch10 6-1 Reclaimed City | level | PASS | PASS |
| Rooftop Garden Tomato Seed (keepsake) | Ch10 6-1 Reclaimed City | level | PASS | PASS |
| Floating Rubber Duck (keepsake) | Ch10 6-2 Flooded Highway | level | PASS | PASS |
| Waterlogged Jukebox Coin (keepsake) | Ch10 6-2 Flooded Highway | level | PASS | PASS |
| Mountain Goat Bell (keepsake) | Ch10 6-3 Wild Pass | level | PASS | PASS |
| Wildflower Seed Pod (keepsake) | Ch10 6-3 Wild Pass | level | PASS | PASS |
| Valley Fence Post Nail (keepsake) | Ch10 6-4 The Last Mile | level | PASS | PASS |
| Luna's Paw Print (keepsake) | Ch10 6-4 The Last Mile | level | PASS | PASS |
| Sarah's Car Air Freshener (keepsake) | Ch1 Explore: The Walking Path | level | PASS | PASS |
| Path Map Brochure (keepsake) | Ch1 Explore: The Walking Path | level | PASS | PASS |
| Duck Pond Bread Bag (keepsake) | Ch1 Explore: The Walking Path | level | PASS | PASS |
| Pool-Hall Charcoal Cap (keepsake) | Ch1 Explore: The Walking Path | level | PASS | PASS |
| Black Elastic From the Gearshift (keepsake) | Ch1 Explore: The Walking Path | level | PASS | PASS |
| Tiny Gold Hoops (keepsake) | Ch1 Explore: The Walking Path | level | ? | PASS |
| Brewhaha Drink Coaster (keepsake) | Ch2 Explore: The Old Neighborhood | level | PASS | PASS |
| Laundromat Lost Sock (keepsake) | Ch2 Explore: The Old Neighborhood | level | PASS | PASS |
| Neighborhood Cat Treat (keepsake) | Ch2 Explore: The Old Neighborhood | level | PASS | PASS |
| Rooftop Plaid Cap (keepsake) | Ch2 Explore: The Old Neighborhood | level | PASS | PASS |
| Sunny Yellow Scrunchie (keepsake) | Ch2 Explore: The Old Neighborhood | level | PASS | PASS |
| Thursday Signet (keepsake) | Ch2 Explore: The Old Neighborhood | level | ? | PASS |
| Tarot Card: The Lovers (keepsake) | Ch3 Explore: Jackson Square | level | PASS | PASS |
| Street Painter's Brush (keepsake) | Ch3 Explore: Jackson Square | level | PASS | PASS |
| Beignet Sugar Packet (keepsake) | Ch3 Explore: Jackson Square | level | PASS | PASS |
| Black & Gold Trucker (keepsake) | Ch3 Explore: Jackson Square | level | PASS | PASS |
| Purple & Gold Bead Tie (keepsake) | Ch3 Explore: Jackson Square | level | PASS | PASS |
| French Market Hoops (keepsake) | Ch3 Explore: Jackson Square | level | ? | PASS |
| Woodpile Splinter (keepsake) | Ch4 Explore: The Cabin Clearing | level | PASS | PASS |
| Outhouse Moon Cutout (keepsake) | Ch4 Explore: The Cabin Clearing | level | PASS | PASS |
| Snowshoe Strap (keepsake) | Ch4 Explore: The Cabin Clearing | level | PASS | PASS |
| Vermont Wool Cap (keepsake) | Ch4 Explore: The Cabin Clearing | level | PASS | PASS |
| Red Flannel Scrunchie (keepsake) | Ch4 Explore: The Cabin Clearing | level | PASS | PASS |
| Birch-Bark Studs (keepsake) | Ch4 Explore: The Cabin Clearing | level | ? | PASS |
| Corner Bodega Bell (keepsake) | Ch5 Explore: The Deli Block | level | PASS | PASS |
| Neighbor's Spare Umbrella (keepsake) | Ch5 Explore: The Deli Block | level | PASS | PASS |
| Laundry Quarter Roll (keepsake) | Ch5 Explore: The Deli Block | level | PASS | PASS |
| Deli Delivery Trucker (keepsake) | Ch5 Explore: The Deli Block | level | PASS | PASS |
| Coiled Phone-Cord Tie (keepsake) | Ch5 Explore: The Deli Block | level | PASS | PASS |
| Fire-Escape Ring (keepsake) | Ch5 Explore: The Deli Block | level | ? | PASS |
| Junior Detective Badge (keepsake) | Ch6 Explore: Precinct Plaza | level | PASS | PASS |
| Precinct Donut (keepsake) | Ch6 Explore: Precinct Plaza | level | PASS | PASS |
| Neighborhood Watch Whistle (keepsake) | Ch6 Explore: Precinct Plaza | level | PASS | PASS |
| Night Watch Navy Cap (keepsake) | Ch6 Explore: Precinct Plaza | level | PASS | PASS |
| Midnight Claw Clip (keepsake) | Ch6 Explore: Precinct Plaza | level | PASS | PASS |
| Night-Shift Studs (keepsake) | Ch6 Explore: Precinct Plaza | level | ? | PASS |
| Help Wanted Sign (keepsake) | Ch7 Explore: Lupe's Street | level | PASS | PASS |
| Community Board Flyer (keepsake) | Ch7 Explore: Lupe's Street | level | PASS | PASS |
| Bus Pass, Monthly (keepsake) | Ch7 Explore: Lupe's Street | level | PASS | PASS |
| Lupe's Burgundy Cap (keepsake) | Ch7 Explore: Lupe's Street | level | PASS | PASS |
| Velvet Burgundy Scrunchie (keepsake) | Ch7 Explore: Lupe's Street | level | PASS | PASS |
| Platform Penny, Flattened (keepsake) | Ch8 Explore: The Station Platform | level | PASS | PASS |
| Station Clock Key (keepsake) | Ch8 Explore: The Station Platform | level | PASS | PASS |
| Window Fog Heart (keepsake) | Ch8 Explore: The Station Platform | level | PASS | PASS |
| Station Tweed Cap (keepsake) | Ch8 Explore: The Station Platform | level | PASS | PASS |
| The One She Mailed Him (keepsake) | Ch8 Explore: The Station Platform | level | PASS | PASS |
| Platform Drop Earrings (keepsake) | Ch8 Explore: The Station Platform | level | ? | PASS |
| Neon Diner Letter (keepsake) | Ch9 Explore: The Diner Lot | level | PASS | PASS |
| Jukebox Song Card (keepsake) | Ch9 Explore: The Diner Lot | level | PASS | PASS |
| Road Trip Sunglasses (keepsake) | Ch9 Explore: The Diner Lot | level | PASS | PASS |
| Road-Trip Trucker (keepsake) | Ch9 Explore: The Diner Lot | level | PASS | PASS |
| Sky Bandana Tie (keepsake) | Ch9 Explore: The Diner Lot | level | PASS | PASS |
| Road-Trip Pinky Ring (keepsake) | Ch9 Explore: The Diner Lot | level | ? | PASS |
| Maple Leaf Magnet (keepsake) | Ch5 Explore: The Guest Suite Deck | level | ? | PASS |
| Listing Printout (keepsake) | Ch5 Explore: The Guest Suite Deck | level | ? | PASS |
| Deck Lantern (keepsake) | Ch5 Explore: The Guest Suite Deck | level | ? | PASS |
| Horseshoe Studs (keepsake) | Ch5 Explore: The Guest Suite Deck | level | ? | PASS |
| Garden Trowel (keepsake) | Ch10 Explore: The Cottage Garden | level | PASS | PASS |
| Watering Can Rose (keepsake) | Ch10 Explore: The Cottage Garden | level | PASS | PASS |
| Luna's Garden Stone (keepsake) | Ch10 Explore: The Cottage Garden | level | PASS | PASS |
| Garden Straw Cap (keepsake) | Ch10 Explore: The Cottage Garden | level | PASS | PASS |
| Daisy Hair Tie (keepsake) | Ch10 Explore: The Cottage Garden | level | PASS | PASS |
| Cottage Garden Studs (keepsake) | Ch10 Explore: The Cottage Garden | level | ? | PASS |
| The First Cue Chalk (key) | Ch1 Billiards | mini | n/a (awarded on completion) | PASS |
| The Garage Ping Pong Ball (key) | Ch2 Ping Pong | mini | n/a (awarded on completion) | PASS |
| The Pigeon King's Crown (key) | Ch1 The Pigeon King | boss | n/a (awarded on completion) | PASS |
| The Lucky Lighter (key) | Ch2 Paranoia | boss | n/a (awarded on completion) | PASS |
| Sgt. Ruiz's Spare Badge (key) | Ch6 Big Sal, the Kingpin | boss | n/a (awarded on completion) | PASS |
| The Lantern (key) | Ch7 The Weight | boss | n/a (awarded on completion) | PASS |
| The Train Ticket Stub (key) | Ch8 The Storm | boss | n/a (awarded on completion) | PASS |
| The Seed Packet (key) | Ch10 The Collapse | boss | n/a (awarded on completion) | PASS |
| The Old-Camera Tintype (key) | Ch3 The Old Camera | mini | n/a (awarded on completion) | PASS |
| The Brooklyn Deli Key (key) | Ch5 Moving Day | mini | n/a (awarded on completion) | PASS |
| The Postcard Box (key) | Ch9 Road Trip | mini | n/a (awarded on completion) | PASS |
| Fredrick & Levi's Leashes (key) | Ch5 Dog Sitting | mini | n/a (awarded on completion) | PASS |
| The Unspoken Wish (key) | Ch1 Stargazing | mini | n/a (awarded on completion) | PASS |
| Lupe's Recipe Card (key) | Ch10 Tomatoes & Mashed Potatoes | mini | n/a (awarded on completion) | PASS |
| Luna's Little Bell (key) | Ch8 Reunion | cut | n/a (awarded on completion) | PASS |
| The Resignation Letter (key) | Ch5 David | boss | n/a (awarded on completion) | PASS |
| The Two-Person Blanket (key) | Ch4 Keep the Fire Going | mini | n/a (awarded on completion) | PASS |

**285 pass, 0 fail of 285.**

## Secret doors and rooms

| Secret | Door in level | Door reachable | Room artifact reachable | Entered in playthrough |
|---|---|---|---|---|
| The Lost Ball Room | 1-1 | PASS | PASS | PASS |
| Back of the Pool Hall | 1-2 | PASS | PASS | PASS |
| Chimney Garden | 2-1 | PASS | PASS | PASS |
| Above the Clouds | 2-2 | PASS | PASS | PASS |
| Evidence Locker | 3-1 | PASS | PASS | PASS |
| Shipping Container 7 | 3-3 | PASS | PASS | PASS |
| Crystal Hollow | 4-2 | PASS | PASS | PASS |
| Platform 9 | 5-1 | PASS | PASS | PASS |
| The Old Bench | 5-3 | PASS | PASS | PASS |
| Sunken Diner | 6-2 | PASS | PASS | PASS |

## Every step in the playthrough

| Screen | Type | Id | Seconds | Forced |
|---|---|---|---|---|
| 0-0 | cut | intro | 4.6 |  |
| 0-1 | level | HUB-1 | 2.6 |  |
| results::0 | results |  | 1.4 |  |
| 0-2 | cut | shooters | 4.3 |  |
| 0-3 | mini | billiards | 54.7 |  |
| 0-4 | cut | afterpool | 2.3 |  |
| 0-5 | level | 1-1 | 1.3 |  |
| secret:s01: | secret | s01 | 1.4 |  |
| results:: | results |  | 1.4 |  |
| 0-5 | level | 1-1 | 1.1 |  |
| results::0 | results |  | 1.4 |  |
| 0-6 | cut | stars | 2.3 |  |
| 0-7 | mini | stars | 10.8 |  |
| 0-8 | cut | kiss | 2.1 |  |
| 0-9 | cut | frontstep | 4.7 |  |
| 0-10 | level | 1-2 | 1.4 |  |
| secret:s02: | secret | s02 | 1.4 |  |
| results:: | results |  | 1.4 |  |
| 0-10 | level | 1-2 | 1.1 |  |
| results::0 | results |  | 1.4 |  |
| 0-11 | level | 1-3 | 2 |  |
| results::0 | results |  | 1.4 |  |
| 0-12 | boss | pigeon | 20.7 |  |
| results::0 | results |  | 1.4 |  |
| 0-13 | cut | ch1end | 2.1 |  |
| 0-14 | cut | brewhaha | 2.5 |  |
| 0-15 | mini | comedy | 616.4 | YES |
| 0-16 | cut | brewhaha_after | 2.4 |  |
| 1-0 | cut | rooftop | 2.7 |  |
| 1-1 | level | HUB-2 | 2.7 |  |
| results::1 | results |  | 1.4 |  |
| 1-2 | level | 2-1 | 1.4 |  |
| secret:s03: | secret | s03 | 1.4 |  |
| results:: | results |  | 1.4 |  |
| 1-2 | level | 2-1 | 1.2 |  |
| results::1 | results |  | 1.4 |  |
| 1-3 | level | 2-2 | 1.4 |  |
| secret:s04: | secret | s04 | 1.4 |  |
| results:: | results |  | 1.4 |  |
| 1-3 | level | 2-2 | 1.1 |  |
| results::1 | results |  | 1.4 |  |
| 1-4 | cut | garage | 1.4 |  |
| 1-5 | mini | pingpong | 98.9 |  |
| 1-6 | level | 2-3 | 2.1 |  |
| results::1 | results |  | 1.4 |  |
| 1-7 | cut | pv_usual | 1.9 |  |
| 1-8 | mini | tug | 22.7 |  |
| 1-9 | boss | paranoia | 6.2 |  |
| results::1 | results |  | 1.4 |  |
| 1-10 | cut | ch2end | 1.5 |  |
| 2-0 | cut | nola_arrive | 1.7 |  |
| 2-1 | level | HUB-3 | 2.7 |  |
| results::2 | results |  | 1.4 |  |
| 2-2 | level | NO-1 | 2.2 |  |
| results::2 | results |  | 1.4 |  |
| 2-3 | cut | trombone | 1.5 |  |
| 2-4 | mini | secondline | 49.8 |  |
| 2-5 | cut | saints | 2.7 |  |
| 2-6 | mini | popcorn | 38.8 |  |
| 2-7 | cut | saints_leave | 1.2 |  |
| 2-8 | level | NO-2 | 2 |  |
| results::2 | results |  | 1.4 |  |
| 2-9 | cut | violin_spot | 1.4 |  |
| 2-10 | mini | violin | 34.3 |  |
| 2-11 | cut | bite | 3.4 |  |
| 2-12 | cut | riverwalk | 1.6 |  |
| 2-13 | mini | photo | 23.4 |  |
| 2-14 | cut | circus | 1.7 |  |
| 2-15 | mini | busker | 46.7 |  |
| 2-16 | level | NO-3 | 2 |  |
| results::2 | results |  | 1.4 |  |
| 2-17 | cut | sandwich | 0.9 |  |
| 2-18 | mini | sandwich | 76.8 |  |
| 2-19 | cut | sandwich_eat | 0.6 |  |
| 2-20 | cut | nola_postcard | 0.7 |  |
| 3-0 | cut | vt_arrive | 1.6 |  |
| 3-1 | level | VT-1 | 2 |  |
| results::3 | results |  | 1.4 |  |
| 3-2 | cut | vt_cabin | 1.6 |  |
| 3-3 | level | HUB-4 | 2.6 |  |
| results::3 | results |  | 1.4 |  |
| 3-4 | mini | fire | 46.3 |  |
| 3-5 | mini | vtstars | 11 |  |
| 3-6 | cut | vt_night | 1.7 |  |
| 3-7 | level | VT-2 | 2 |  |
| results::3 | results |  | 1.4 |  |
| 3-8 | cut | vt_summit | 1.6 |  |
| 3-9 | level | VT-3 | 2 |  |
| results::3 | results |  | 1.4 |  |
| 3-10 | mini | hammock | 37.9 |  |
| 3-11 | cut | vt_sunset | 2 |  |
| 3-12 | cut | vt_postcard | 0.7 |  |
| 4-0 | cut | deli_arrive | 3.2 |  |
| 4-1 | level | HUB-5 | 2.6 |  |
| results::4 | results |  | 1.4 |  |
| 4-2 | level | BD-1 | 2 |  |
| results::4 | results |  | 1.4 |  |
| 4-3 | mini | couch | 54.4 |  |
| 4-4 | cut | deli_home | 4.2 |  |
| 4-5 | cut | office | 3.9 |  |
| 4-6 | boss | david | 14.2 |  |
| results::4 | results |  | 1.4 |  |
| 4-7 | cut | quit | 2.3 |  |
| 4-8 | cut | kayak_putin | 297.9 | YES |
| 4-9 | mini | kayak | 143 |  |
| 4-10 | cut | bridge | 1.9 |  |
| 4-11 | mini | bridgejump | 35.2 |  |
| 4-12 | cut | fishing_spot | 1.4 |  |
| 4-13 | mini | fishing | 76.7 |  |
| 4-14 | cut | kayak_after | 1.8 |  |
| 4-15 | cut | spartaints_in | 1.4 |  |
| 4-16 | mini | spartaints | 126.6 |  |
| 4-17 | cut | spartaints_out | 1.3 |  |
| 4-18 | cut | dogsit | 3.1 |  |
| 4-19 | mini | dogs | 50.6 |  |
| 4-20 | level | BD-2 | 2 |  |
| results::4 | results |  | 1.4 |  |
| 4-21 | cut | deli_night | 3.5 |  |
| 5-0 | mini | loading | 24.6 |  |
| 5-1 | cut | robbery | 1.7 |  |
| 5-2 | level | HUB-6 | 2.6 |  |
| results::5 | results |  | 1.4 |  |
| 5-3 | mini | rooftops | 338 | YES |
| 5-4 | level | 3-1 | 1.3 |  |
| secret:s05: | secret | s05 | 1.4 |  |
| results:: | results |  | 18.9 |  |
| 5-4 | level | 3-1 | 1.7 |  |
| results::5 | results |  | 1.4 |  |
| 5-5 | level | 3-2 | 2.1 |  |
| results::5 | results |  | 1.4 |  |
| 5-6 | level | 3-3 | 1.3 |  |
| secret:s06: | secret | s06 | 1.4 |  |
| results:: | results |  | 1.4 |  |
| 5-6 | level | 3-3 | 1.1 |  |
| results::5 | results |  | 1.4 |  |
| 5-7 | boss | kingpin | 17.4 |  |
| results::5 | results |  | 1.4 |  |
| 5-8 | cut | ch3end | 1.4 |  |
| 6-0 | cut | thefall | 2.3 |  |
| 6-1 | mini | hold | 27 |  |
| 6-2 | level | 4-1 | 2 |  |
| results::6 | results |  | 1.4 |  |
| 6-3 | level | 4-2 | 1.3 |  |
| secret:s07: | secret | s07 | 1.4 |  |
| results:: | results |  | 1.4 |  |
| 6-3 | level | 4-2 | 1.1 |  |
| results::6 | results |  | 1.4 |  |
| 6-4 | cut | rockbottom | 1.8 |  |
| 6-5 | level | HUB-7 | 2.6 |  |
| results::6 | results |  | 1.4 |  |
| 6-6 | mini | kitchen | 76.3 |  |
| 6-7 | level | 4-3 | 2 |  |
| results::6 | results |  | 1.4 |  |
| 6-8 | boss | weight | 5.2 |  |
| results::6 | results |  | 1.4 |  |
| 6-9 | cut | ch4end | 2.3 |  |
| 7-0 | cut | goodbye | 3.7 |  |
| 7-1 | level | HUB-8 | 2.6 |  |
| results::7 | results |  | 1.4 |  |
| 7-2 | level | 5-1 | 1.3 |  |
| secret:s08: | secret | s08 | 1.4 |  |
| results:: | results |  | 1.4 |  |
| 7-2 | level | 5-1 | 1.1 |  |
| results::7 | results |  | 1.4 |  |
| 7-3 | cut | phonecall | 2.2 |  |
| 7-4 | mini | duet | 37.8 |  |
| 7-5 | level | 5-2 | 2 |  |
| results::7 | results |  | 1.4 |  |
| 7-6 | boss | storm | 23.5 |  |
| results::7 | results |  | 1.4 |  |
| 7-7 | level | 5-3 | 1.3 |  |
| secret:s09: | secret | s09 | 1.4 |  |
| results:: | results |  | 1.4 |  |
| 7-7 | level | 5-3 | 1.1 |  |
| results::7 | results |  | 1.4 |  |
| 7-8 | cut | reunion | 3 |  |
| 8-0 | cut | road_start | 3.3 |  |
| 8-1 | level | RD-1 | 2 |  |
| results::8 | results |  | 1.4 |  |
| 8-2 | cut | road_diner | 2.1 |  |
| 8-3 | level | HUB-9 | 2.6 |  |
| results::8 | results |  | 1.4 |  |
| 8-4 | mini | roadtrip | 57.7 |  |
| 8-5 | cut | road_montage | 3.1 |  |
| 8-6 | level | RD-3 | 2 |  |
| results::8 | results |  | 1.4 |  |
| 8-7 | level | RD-2 | 2 |  |
| results::8 | results |  | 1.4 |  |
| 8-8 | cut | road_postcard | 0.7 |  |
| 9-0 | cut | overgrown | 2.8 |  |
| 9-1 | level | 6-1 | 2 |  |
| results::9 | results |  | 1.4 |  |
| 9-2 | level | 6-2 | 1.3 |  |
| secret:s10: | secret | s10 | 1.4 |  |
| results:: | results |  | 1.4 |  |
| 9-2 | level | 6-2 | 1.1 |  |
| results::9 | results |  | 1.4 |  |
| 9-3 | cut | campfire | 1.8 |  |
| 9-4 | mini | drive | 357.8 | YES |
| 9-5 | level | 6-3 | 18.2 |  |
| results::9 | results |  | 1.4 |  |
| 9-6 | level | 6-4 | 2.1 |  |
| results::9 | results |  | 1.4 |  |
| 9-7 | boss | collapse | 19.5 |  |
| results::9 | results |  | 1.4 |  |
| 9-8 | cut | cottage | 1.9 |  |
| 9-9 | level | HUB-10 | 2.7 |  |
| results::9 | results |  | 1.4 |  |
| 9-10 | mini | harvest | 46.4 |  |
| 9-11 | cut | ending | 9.2 |  |
| credits:: | credits |  | 0 |  |
