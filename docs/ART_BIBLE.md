# Always. - Art Bible

**Look:** chunky, warm 16-px-tile pixel art drawn entirely in code (no image files except the app icon). Brown rock with speckles, grassy ledges with a light top edge, pastel gradient skies with parallax layers, blue gems, a hearts-plus-gem-counter HUD. Every sprite has a 1-px dark outline (#1a1220) so it reads on any background. Nearest-neighbour scaling only; integer pixel positions.

## Global palette rules
- Outline #1a1220; UI ink #3a2018; paper #f2e4c4; gold accent #ffd75e; gem blue #5aa8ff / #c8ecff.
- Each chapter owns one **signature color** (map node, chapter title chip, album page header) and one sky family. Hard chapters desaturate; Act III re-greens.
- **Orange and green are reserved for the health hearts** (James orange #ff8a2a, Sarah green #4ac05a). They are not used as character or UI theme colors.

## Characters
| Who | Look | Notes |
|---|---|---|
| **James** | chibi (2.5 heads), brown hair, **blue eyes**, **newsboy flat cap** worn for life, teal jacket | Grey hair from Ch9 (old set). Ch8: capless (full hair) while Sarah wears the cap |
| **Sarah** | chibi, **long flowing brown hair** that sways, **green eyes**, warm yellow top | Grey from Ch9. Ch8: wears James's cap over her long hair |
| Sprite sets | 8: james, james_old, james_nocap, james_old_nocap, sarah, sarah_old, sarah_cap, sarah_old_cap | 216 drawn frames (idle, run, jump, fall, climb, punch, carry, toss, cheer, sad, sit, lie, bubble...) |
| Portraits | 23 characters x 7 moods (161) | dialogue boxes |
| NPCs | 22: Ruiz, Lupe, Dex, Big Sal, Nana Bea, Kit, the Conductor, Ranger Oak, Maya, Big Earl, Miss Mae, Roxy Strings, Mr. Ansel, Corvin "The Raven", Hank, David, Vic, Walt, Rosa, Nell, Otto, Bubba (loud fan, Row 40) | 252 frames; instrument NPCs play note bursts |

## Companions
- **Luna**: tiny black cat with a brass bell. *Alive* (Ch1-2): ground sprite with walk, sit, lick-paw, pounce and curled-asleep poses. *Angel* (Ch3+): gold halo, soft white glow, little wings; floats with a bob; hint pose, a pulsing ring + "TAP LUNA!" when a friend is down, a dim "Luna rests" cooldown. Also a cutscene prop (doormat, front step, field, her last sunbeam, Deli window, overgrown, cottage window).
- **Fredrick**: stocky brown digger with a white chest blaze. **Levi**: lanky grey barker with floppy ears. **Biscuit**: small golden callback dog. Poses: run, sit, pant, dig, bark, fetch. Name tags only for the first 5 s of a level.

## Chapters: palette, tiles, landmarks
| Ch | Signature | Tilesets | Backgrounds | Landmarks / hub |
|---|---|---|---|---|
| 1 First Night | coral #ff9a7a | meadow, city | dusk, rooftop, park at night | police station, Shooters pool hall; hub The Walking Path |
| 2 Cloud Nine | lilac #c8a0ff | city, night, haze | rooftop, cloud nine, munchies | Puerta Vallarta; hub The Old Neighborhood |
| 3 The Big Easy | apricot #ffb05a | city, meadow | NOLA, stadium, Garden District; later: falls / fallsdusk / fallsnight / fallstunnel | French Market, stadium, green streetcar; hub Jackson Square |
| 4 Cold Cabin | rust #c8603a | autumn, snow | Vermont woods, Vermont snow | primitive cabin; hub The Cabin Clearing |
| 5 Brooklyn Deli + Niagara summer | mint #9ae86a | city, night | deli night, stairwell | "Brooklyn Deli" storefront; hub The Deli Block |
| 6 Night Watch | night blue #7ab0ff | night, city | alley, rooftop, docks | police plaza; hub Precinct Plaza |
| 7 The Fall | dust #c09070 | meadow, cave, city, highland | quarry, cave, munchies, climb | Lupe's; hub Lupe's Street |
| 8 Separate Ways | slate #90a8c8 | highland, meadow | station, storm, dawn road | train station; hub The Station Platform |
| 9 Life on the Road | sun #ffc06a | desert, highland, meadow | desert, wild, coast | Nell's diner, the van, lighthouse; hub The Diner Lot |
| 10 Overgrown | leaf #8ad070 | ruin, highland, valley | ruins, flood, wild, valley | the cottage; hub The Cottage Garden |
30 backgrounds (93 parallax layers), 11 tilesets (16 edge/corner variants each), 14 buildings, 170 props in themed groups (city/deli, office, NOLA, Vermont, desert, coast, dog park, stairwell, station, ruins, valley/cottage, park) scattered per background.

## Enemies and bosses
15 enemy types (critter, bee, frog, pigeon, puff, snail, thug, drone, bat, beetle, crow, snapper, rover, onion, wisp), 6 frames each: a 4-frame cycle (base, bob, step, squash) + white hurt flash + stomp squash (90 frames); stunned enemies show orbiting stars. 7 bosses, each with intro, idle, attack, hurt flash, special and death states; David has posters, a trophy shelf and a two-sided ego balloon.

## Artifacts and keepsakes
- 12x12 silhouettes, 156 shapes, two story colors each (213 unique icon images for 215 items). **One clear shape** per item (pool ball, ticket stub, streetcar token, onion, bell, pinecone, mitten, van keychain, tomato, Luna's paw...).
- **Tell:** a soft cream glow plus one orbiting 4-point twinkle (never a big flashing burst); a pickup plays a small sparkle and chime.
- **Placement:** off the main path, in the explore pockets (loft, overlook, hollow), visible from the path so players see them and choose to detour.
- **Album:** polaroids with washi tape (gold tape for key artifacts), one page per chapter. Full list with palettes and captions: ARTIFACT_CATALOG.md.

## UI art (scrapbook)
Kraft paper panels with grain, washi tape corners, polaroids, pixel buttons with a dark base, light top edge and corner rivets. See UX_UI.md.

## App icon
45x45 pixel design scaled x4/x11: the wordmark **"Always."** in cream with a dark outline and drop shadow, over a sunset (purple to peach), crescent moon and stars, and a grassy brown-rock ledge with blue gems. Generated by tools/make-icons.py.
