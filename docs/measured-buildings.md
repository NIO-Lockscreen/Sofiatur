# Buildings as measured from the air

22 December 2026. The heights and roof shapes of the buildings come from a laser survey, not from a guess per storey.

## Source

- Kartverket, [hoydedata.no](https://hoydedata.no): surface model (DOM) and ground model (DTM), 0.5 m grid. The newest survey over the area is **NDH Trondheim 30pkt 2022** (30 points a square metre).
- Licence: **CC BY 4.0**, © Kartverket. Credited in the game's credit line, in the README and here.
- Only numbers are derived from it (heights and where a roof turns). No aerial picture, map tile or photograph is stored in the game.
- The footprints are the ones the map already had (OpenStreetMap, ODbL, and the register additions).

## Method (`add-measured-roofs.py`)

1. The surface and ground heights are read every half metre inside each footprint. The survey and the footprints agree to within half a metre, so nothing is moved.
2. Zero is the ground 1 m outside the walls at the uphill side (88th percentile), which is where the game puts a building's floor.
3. The roof is fitted as flat, single slope, gable (the ridge can be off centre and the eaves uneven) or hip, along either of the building's two directions. Where one roof does not fit, the footprint is cut in two along a straight line and each part gets its own; again until the fit is good (at most four cuts deep, no part under 8 m²).
4. Each end of a gable is tested by itself for a hip, and how far in it reaches is measured.
4b. A garage dug into the hillside (its uphill side barely clears the ground, its low side has room for a door) is a flat or gabled roof
   close to the bank behind it, not a tall gable standing on the uphill grade; `measuredBuilding`'s `lift` raises it just clear of the hill.
4c. Large buildings (over 150 m²) a plain cut does not explain well are split further and a wing may turn to its own angle (a school with
   a bend, a row of flats stepping down a slope); a small extra cost is allowed for this over a very large building (over 1500 m²).
4d. A tree standing over part of a small roof: the part of the roof that is still visible is carried on under the tree, when it covers enough
   of the footprint to be trusted.
4e. A height that would only be wrong because a garden, terrace or bush is caught inside the outline is judged by the building's own parts
   rather than thrown out whole.
4f. Every record is checked the same way the game will read it before it is kept; a few otherwise good fits had a sliver too thin for the
   game to build and fall back to a simpler shape, or to the older look if none works.
5. Something narrow that stands at least 0.65 m up from the fitted roof with air around it is kept as a chimney (or a vent of that size).
6. A fit more than 0.45 m off, or lower than 1.6 m, is not used.

The result is `data.measured` in `dist/map.json`; `dist/measured.js` describes the format and turns a record into parts with walls and roof planes.

## Result

| | |
| --- | --- |
| Buildings on the map | 5658 |
| Built from the survey | 5227 (second pass, 22 December: +156 over the first, mainly dug-in garages and winged buildings), 7808 parts |
| Roof shapes, by part | 4876 gable, 1352 flat, 1203 single slope, 377 hip |
| Not there when the survey was flown, or not found | 431 (4 more have a part too thin to build): older look kept |
| Agreement with OpenStreetMap's own `roof:shape` | 155 of 161 single-part gable and hip roofs |

A small building (under 40 m²) that comes out tall and rough is a shed under a tree, and keeps the older look. A low part that starts at the ground and only slopes down from there is a bank or a stepped terrace, not a roof: it becomes a flat terrace at the middle height.

## What it does not tell

- **Colours, windows, doors and cladding** are not in a height survey. Those still come from the earlier, sourced colour records (`docs/building-references.md`, `docs/junction-references.md` …) and otherwise from the game's own palette. A window row follows the measured height of the wall.
- **Buildings changed after 2022** look as they did then. Buildings that were not there keep the old look.
- **Things under 2 m wide** (dormers, porches, bay windows) mostly disappear in the fit. Balconies and entrance roofs are the game's own.
- **Trees over a roof** make a part unreliable. It then gets a flat roof at about the right height, or the building keeps the old look.
- The game's ground is coarser than the survey's. Where the game's hill would reach the eaves the building is lifted, by 2.4 m at most.

## Buildings with their own code

KIWI, Pizzabakeren, Palermo, Sabrura, Lille Szechuan, the tram museum and the tram hall have hand-made signs, doors and windows. Their walls and roofs now come from the same survey (`dist/measured-shell.js`), so KIWI is 6.8 m high with a roof that slopes down to 3.5 m at the back, and Palermo has its real wings. Dalgård skole, Stavset senter, Bunnpris Ugla and the ice rink's sign were left as they are.
