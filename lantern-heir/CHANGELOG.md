# Lantern Heir

## 1.7.2

The heir is Nick's own sprite, recovered from the sheet pixel for pixel. The label column is dropped. Up, left, right, and down are the four rows, and each row's four frames play in order at 9 frames a second while he walks. The right-facing row is the one drawn on the sheet. Standing still uses the first frame, the one with the feet together. The figure is the native pixels, drawn crisp, with the feet on the tile. Townsfolk and monsters are unchanged. The key is still `lantern-heir-save-v3`.

## 1.7.1

New Game and Options on the title screen opened a menu the game never drew, so the lantern stayed put. With a save, New Game now asks "Start over? Your saved game will be erased". Yes erases the record and starts at the naming screen. No leaves the save. Options opens from the title and from the field menu. Speed, fast growth, and sound each change with left, right, or A, and B closes the page.

The heir is the shorter chibi sheet, the same size as the townsfolk. His left-facing walk is the right-facing stride turned around. Each step puts the feet apart, swings the cloak, and sits one pixel higher than the stand. Holding a direction plays step, stand, step, stand at 9 frames a second, and letting go returns to the stand. Townsfolk out in the square use that same beat while they pace. The key is still `lantern-heir-save-v3`.

## 1.7.0

The heir, the townsfolk, and the bestiary are taken from painted sheets instead of being drawn in code. The heir walks in four directions. Townsfolk have a front and a back, and a left turn is the front flipped. Each foe uses one of sixteen creatures, recolored for its family, and a boss is the larger sheet. The maps, the step, and the save are unchanged. The key is still `lantern-heir-save-v3`.

## 1.6.0

Tiles, people, and monsters are drawn at 32×32. The screen is the same twelve by fourteen tiles, so the maps, the step, and the save are unchanged. Grass, forest, water, and rock are painted with several shades: tree canopies overlap into clumps, water carries short highlights, and a mountain face continues across the tiles. Houses keep a roof, timber, and a window. The heir wears a bronze helm, a teal cloak, and a lantern. Townsfolk are the same size, with a large head and a prop for the work they do: a spear, a crown, a staff, a lamp, a lute. Foes are larger than the heir, and bosses larger still. Nothing here is a slime.

The dungeon floors from 1.5.0 are replaced. Each floor is a set of rooms of different sizes, joined by short doors, with a branch, a dead end, and one landmark: a pool, a pillar hall, a collapse, a bridge, or an altar. Stairs up and stairs down sit in different rooms. No floor is a corridor that doubles back on itself. Dewspring’s first floor has no lock. Every other floor hides a key off the straight walk. A save that is standing in a wall is moved to that floor’s stair up. The key is still `lantern-heir-save-v3`.

The new rooms are a shorter walk than the 1.3.0 corridors. The required dungeon route is about 13,600 steps, about 15,200 after the same ×1.12 chest allowance, against 35,846 in the 1.3.0 table. Encounter rates on those floors are raised, up to 0.36, so a straight walk still meets about as many fights as the old per-floor spine, roughly 1,415 on the required routes. The walk is about an hour shorter. The 1× model is about 40 hours. The 1.3.0 table is unchanged.

## 1.5.0

Three short original jingles play over the music. Finding something (a chest, a gift, a drop, or a key) plays a bright fanfare of about a second and a half. Learning a spell plays a slower one of about two seconds. A level plays a longer triumphant one of about three seconds. The field music ducks until the fanfare ends, then comes back. If a fight levels the heir and teaches a spell, the level fanfare plays and then the spell fanfare, one after the other. The message box waits while a fanfare is still going. A shop purchase is a short chime instead. Mute silences them. Faster game speeds play them shorter, on the same clock as the music.

Key items have their own page on the field menu. Lamps, hooks, the chapel key, the sun lens, the harbor bell, the ferry token, the nail bridge, the warm cloak, the night pass, the shears, the old chart, and any quest goods still in the pack are listed there, each with a line about what it is for. Lamps and passes that were only flags still show up, so a game saved before this page still lists them. None of them can be sold.

Dungeon floors are no longer the same snake of rooms. Each floor is its own seeded layout: a winding path, side rooms, a dead end or two, and on some floors a switch that opens a grate. No two floors share a map. Stairs are real tiles, up and down, and a ladder in the crypt and the wreck. Stepping on one fades to the next floor and lands on the opposite stair. The corner of the screen reads B1F, B2F, and so on. Caves, the marsh, ruins, the crypt, the nest, the wreck, the tide vault, the pyramid, the ice, the fortress, and the spire each have their own colors, and lower floors run darker, with more cracks and torches. The shortest walk through a floor stays within a few steps of the old length. Counted the same way as 1.3.0, the dungeon piece is about 35,300 steps before the chest allowance, and the 1× model stays about 41 hours.

Chests are redrawn: wood grain, metal bands, a lock, and a small gleam. Opening plays three frames with the item fanfare, and an opened chest stays open. Ordinary loot is a wooden chest, gear is iron, and keys and rare pieces are gold.

The heir and every townsperson are 16×16, one tile, and they no longer overlap the tile above. The shapes are compact, with a large head, a dark outline, and about three colors. Side views face the way they walk. A save from 1.4 still loads: the key is `lantern-heir-save-v3`.

## 1.4.0

The hero, the townspeople, and the bestiary are redrawn. The heir is a 16×24 sprite with a cape, a lantern, and a sword, in four directions and two walk frames, with an outline and separate highlight, base, and shadow tones. Villagers, children, elders, guards, merchants, innkeepers, priests, the queen, and the other trades each have their own silhouette, and towns vary hair and cloth so two people of one trade are not the same colors. Battle sprites are larger, outlined, and shaded. Regular foes sit around 32×32 to 48×48. Bosses are bigger. They bob, blink, and flash white when struck. The map, the rules, and the save record are unchanged: the key is still `lantern-heir-save-v3`.

## 1.3.0

Duskreach is one continent. The coast is a hand-drawn outline: bays, inlets, a salt peninsula, a northern cape, and three offshore islands (a wooded isle to the west, the night isle, and a south rock). A mountain spine walls off the highlands, with one hook pass. A thorn hedge closes the northwest. A whiteout closes the snow cape. A river runs out of the spine to both seas, with open fords on the upper reach, a dew-lamp ford into the marsh, and the nail bridge into the desert. A ridge keeps the marsh off the sand, and a sandstorm sits in front of the pyramid. The night isle is a short shoal, not a causeway. Hills follow the ridges, forest sits in clumps along them, and the paths by the towns are about a dozen tiles and they bend. Saves from 1.2 used `lantern-heir-save-v2` and are ignored. The new record is `lantern-heir-save-v3`.

The dungeons grew with the walk. Dewspring, the chapel, Ridge Nest, and Gull Wreck gained a floor. Mirefen, the crypt, and First Flame gained one. Tidevault, the pyramid, and Icehollow gained two. Nightspire gained two. Encounter rates on those floors are `0.056` to `0.065`.

### Playtime model (1×, fast growth off)

A step is still `180 ms`. The hours come from the longer dungeons and from fights. Distances are shortest paths from `LH.bfs` on the built maps. A normal fight is 19 lines at 18 characters, `14` characters per second, `0.85 s` hold, 10% extra on the text, and `5.5 s` of decision time over four rounds: `66.6 s`. Bosses use eight rounds: `126 s`. Expected steps between fights are `3 + 1/rate`.

| Piece | Steps or fights | Hours at 1× |
| --- | --- | --- |
| Quest legs, gates opened in order | 1,257 | 0.06 |
| Side trips (locket, lilies, fountains, pelts) | 280 | 0.01 |
| Extra overworld, 45% of the quest legs, for the open plains | 566 | 0.03 |
| Town interiors (11 towns, two visits, 60 tiles) | 1,320 | 0.07 |
| Six deaths, the walk from the pyramid mouth back to Ashmarket | 348 | 0.02 |
| Dungeons. Dewspring, Mirefen, and Ridge Nest in and out. The rest one way. ×1.12 for chests | 35,846 | 1.79 |
| About 1,916 random fights |  | 35.5 |
| 11 bosses |  | 0.4 |
| Menus, shops, inns, story text |  | 3.0 |
| **Total** | **39,617 steps** | **about 41** |

Overworld rates are `0.05` to `0.062`, and `0.01` on the short paths. Non-boss experience is `0.78` of the 1.2 amounts, non-boss gold is `0.75`, and `xpToNext` is `round((12 * level^1.72 + 4 * level) * 1.55)`. A full clear, Ridge Nest and First Flame included, is about 155,800 XP against 155,370 to reach level 40. The main route without those two is about level 37.

## 1.2.0

The overworld is a coast now. Regions are noisy landmasses with bays, a peninsula, a small island, lakes, and a marsh river. Mountain passes between them are single winding roads, not switchback ladders, and the edges are shore instead of a straight cut. Stormglass and the whiteout are wavy curtains. Town trees, building corners, and dungeon rooms step in so the interiors are less like boxes. Saves from 1.0 and 1.1 used `lantern-heir-save-v1` and are ignored. The new record is `lantern-heir-save-v2`.

The field menu has MAP, and the touch controls have a MAP button. The map is the overworld, one tile per pixel, crisp at phone size. Tiles reveal in a small radius as you walk and the revealed area is stored with the save. A gold mark is a town you have found. A red mark is a dungeon. B closes the map. The meadow chest holds an OLD CHART (an old cartographer's chart). Carrying it draws the whole of Duskreach.

EQUIPPED sits at the top of the item, equip, and status screens and names the weapon, armor, shield, and ring. A worn piece is marked E. A shop line shows the attack or defense change against what you have on, green when it is higher and red when it is lower.

The passes are shorter than the 1.1 switchbacks. The eight roads are 962 tiles (they were about 3,800). One-way quest legs on the new land, gates opened in order, are about 2,500 steps. At `180 ms` a step, that is under half an hour of walking instead of about 2.5 hours. Dungeons, fights, and menus are the same, so the revised 1× model is about **24 hours**.

## 1.1.0

Hold a direction to keep walking, on the touch pad and on the keyboard. Sliding a finger from one d-pad key to another changes direction after the current tile. Letting go finishes that step, then stops. Each step now takes `180 ms` at 1× (`90 / 45 / 22 ms` at 2× / 4× / 8×) and the player and camera slide across the tile in whole pixels, with a two-frame walk. Doors, blocked tiles, and random encounters still resolve once per tile.

Tiles, the hero, townspeople, and battle sprites have more shading and outline. Grass, water, brick walls, roofs, and floors vary instead of reading as flat color. Shop counters and services carry a sign: ARMS, ARMOR, ITEMS, INN, plus CHAPEL, HEAL, FERRY, CLOTH, REST, or LAMPS where that service exists. Signs are drawn in the same pixel font as the menus, on a light board, so they stay readable at phone size.

Saves from 1.0.0 still load. The save record did not change.

The 1.0.0 playtime model counted `1150 ms` per step, about 16 hours of the ~40 hour total. A step is now `180 ms`, so the same 50,385 steps are about 2.5 hours of walking instead of 16. Fights, menus, and reading are unchanged, so the revised 1× model is about **26 hours**. That is the cost of making a step visible. The XP curve and encounter rates are the same.

## 1.0.0

Original top-down, turn-based journey. Phone browser, no build step.

### Playtime model (1×, fast growth off)

This is a model, not a finished human playthrough. Distances are shortest paths from the map generator (`LH.bfs` on the built maps). Times use the constants in `js/data.js`:

- step time `1150 ms`
- text `14` characters per second
- line hold `0.85 s` after the line finishes
- at least `4` steps between encounters, then a roll each step
- expected steps between fights = `4 + 1/rate`

A normal fight is counted as 19 lines (approach, four rounds of attack and reply, victory and reward) at 18 characters each, plus `5.5 s` of unscaled decision time per round, plus 10% extra on the text and hold for spells, items, and level-up lines. Bosses use eight rounds. Menu, shop, and inn time is a flat `2.2 h`. Story strings in the data file are about `0.4 h` of reading. Speed scales walking, text, hold, and the music clock. It does not scale the decision time.

| Piece | Steps or fights | Hours at 1× |
| --- | --- | --- |
| Story roads and clearings (21 legs, gates opened in order) | 16,482 | 5.3 |
| Side trips (locket, lilies, fountains, pelts, ridge mouth, thorn road) | 1,417 | 0.5 |
| Town interiors (11 towns, two visits, 60 tiles) | 1,320 | 0.4 |
| Six deaths, 350 tiles back from the last inn or the queen | 2,100 | 0.7 |
| 12% extra overworld for wrong turns | 1,978 | 0.6 |
| Dewspring and Mirefen, in and out (Waygate is not learned yet), ×1.12 for chests | 5,288 | 1.7 |
| Later dungeons one way, ×1.12, Waygate home | 16,760 | 5.4 |
| Ridge Nest (round trip) and First Flame (one way) | 5,040 | 1.6 |
| About 1,110 random fights |  | 20.5 |
| 11 bosses |  | 0.4 |
| Menus, shops, inns, story text |  | 2.6 |
| **Total** | **50,385 steps** | **about 40** |

Road encounter rate is `0.007` (about one fight per 147 steps). Dungeon rates are `0.032` to `0.042` (about one fight per 28–35 steps). Clearing grass is `0.042`.

Random-fight XP on the main route, using each dungeon's table average, lands in the mid-30s. Ridge Nest and First Flame are what push a completionist to the level cap of 40. Cumulative XP to reach a level, from `xpToNext` (`round((12 * level^1.72 + 4 * level) * 1.15)`):

| Level | Cumulative XP |
| --- | --- |
| 5 | 346 |
| 9 | 1,871 |
| 13 | 5,237 |
| 17 | 11,013 |
| 20 | 17,240 |
| 24 | 28,461 |
| 28 | 43,441 |
| 32 | 62,623 |
| 36 | 86,431 |
| 40 | 115,273 |

Expected levels if fights are won rather than fled:

| Region | Levels |
| --- | --- |
| Vale, Millhaven, Dewspring | 1–6 |
| Reedmarsh, Mirefen | 6–11 |
| Meadow, Sunken Chapel | 11–14 |
| High peaks, Lantern Crypt | 14–18 |
| Saltmere, Gull Wreck, Tidevault | 18–23 |
| Cinderflats, Glass Pyramid | 23–27 |
| Frostmarch, Icehollow | 27–32 |
| Nightspire | 32–38 |
| Ridge Nest and First Flame | up to 40 |

Walking back out of a late dungeon instead of casting Waygate adds another full traverse and extra fights. That is longer than this model and will overshoot level 40. The 1× column assumes Waygate from the chapel onward.

8× divides only the system time (steps, text, hold). Decisions stay. That model is about 13 hours if every fight is still played. Fast growth (3× XP, 2.5× gold) plus fleeing about half the fights, with the rest ending in two rounds, is about 7 hours at 8×. Inn prices and sell prices are not boosted.

Level 1 is 22 HP, 6 attack, 4 defense. Each level adds HP, and from level 3 MP. Level 40 before gear is about 365 HP, 126 MP, 55 attack, 51 defense.
