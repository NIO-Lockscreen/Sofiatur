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
5. A garage dug into the hillside (its uphill side barely clears the ground, its low side has room for a door) is a flat or gabled roof close to the bank behind it, not a tall gable on the uphill grade. `lift` in `measuredBuilding` raises it just clear of the hill.
6. A large building (over 150 m²) that plain cuts do not explain well is split further, and a wing may turn to its own angle (a school with a bend, a row of flats stepping down a slope).
7. Where a tree stands over part of a small roof, the part that is visible is carried on under the tree, if it covers enough of the footprint to be trusted.
8. A height that is only wrong because a garden, a terrace or a bush is inside the outline is judged by the building's own parts, not thrown out whole.
9. Every record is read back the way the game reads it before it is kept. A fit with a sliver too thin to build becomes a simpler shape, or is not used.
10. Something narrow that stands at least 0.65 m up from the fitted roof with air around it is kept as a chimney (or a vent of that size).
11. A fit more than 0.45 m off, or lower than 1.6 m, is not used.

The result is `data.measured` in `dist/map.json`; `dist/measured.js` describes the format and turns a record into parts with walls and roof planes.

## Result

| | |
| --- | --- |
| Buildings on the map | 5658 |
| Built from the survey | 5222, in 7776 parts (5071 before the second pass) |
| Roof shapes, by part | 4874 gable, 1323 flat, 1202 single slope, 377 hip |
| Chimneys found | 2410 |
| Difference between fitted roof and survey | median 0.04 m, 75 % under 0.08 m, 90 % under 0.14 m |
| Agreement with OpenStreetMap's own `roof:shape` | 157 of 163 gable and hip roofs |
| Not built from the survey | 436 (587 before the second pass) |

`data.measured` in `dist/map.json` is exactly what the script gives for all 5658 buildings (run again after the last change to it).

**Halves that changed places** (22 December 2026). A record gives each part's place along the building's axis, rounded to a whole degree. The rounding
can put a cut exactly on a corner of the footprint, and the two halves then come out the other way round. All 5222 buildings were compared with the survey as the game builds them: it had happened to one, 186841226 (Sabrura). The script now places
the parts with the same rounded axis as the game, and tries the halves both ways.

### The 436 that keep the older look

Their **heights and roofs are estimates**: storeys from OpenStreetMap or the register where they have them, a typical height for the kind of building otherwise.

| Why | Number | Size |
| --- | --- | --- |
| Nothing stood there when the survey was flown (2022): built later, or gone | 206 | 141 under 40 m², 49 of 40 to 150 m², 16 larger |
| No simple roof fits well enough, or the fit is too thin to build | 230 | about three in four under 40 m² |

The large ones:

- **Newer than the survey, shape and colour from a 2025 road photo:** 1424849196 to 1424849199 and 1424849149, blocks of flats by Byåsveien at Stavset (`docs/building-references.md`).
- **Newer than the survey, from the developer's public prospectus:** 1312240278 (with Extra Ugla) and 1312240279.
- **Newer than the survey, no open picture, so an estimate throughout:** 1383932240, r20821136, r20821140, 1526438985, 1526438987, 1036715452, 1469325668.
- **Fits too poorly:** r13884651 (civic, 2790 m², off by 0.84 m), 1383932241 (flats, 865 m², off by 1.5 m), 163595755 (a house of 240 m²).
- 53 buildings that only the building register has (ids starting with `m`) are a point there, not an outline. They are drawn as rectangles of a typical size, and some stand visibly beside the roof in the survey.

A small building (under 40 m²) that comes out tall and rough is a shed under a tree, and keeps the older look. A low part that starts at the ground and only slopes down from there is a bank or a stepped terrace, not a roof: it becomes a flat terrace at the middle height.

## What it does not tell

- **Colours, windows, doors and cladding** are not in a height survey. Those still come from the earlier, sourced colour records (`docs/building-references.md`, `docs/junction-references.md` …) and otherwise from the game's own palette. A window row follows the measured height of the wall.
- **Buildings changed after 2022** look as they did then. Buildings that were not there keep the old look.
- **Things under 2 m wide** (dormers, porches, bay windows) mostly disappear in the fit. Balconies and entrance roofs are the game's own.
- **Trees over a roof** make a part unreliable. It then gets a flat roof at about the right height, or the building keeps the old look.
- The game's ground is coarser than the survey's. Where the game's hill would reach the eaves the building is lifted, by 2.4 m at most.

## Buildings with their own code

KIWI, Pizzabakeren, Palermo, Sabrura, Lille Szechuan, the tram museum and the tram hall have hand-made signs, doors and windows. Their walls and roofs now come from the same survey (`dist/measured-shell.js`), so KIWI is 6.8 m high with a roof that slopes down to 3.5 m at the back, and Palermo has its real wings. Stavset senter stands on it too since the second pass (it was one hipped roof up to 8.6 m, and is a flat roof 6 m up). Dalgård skole, Bunnpris Ugla and the ice rink's sign were left as they are.

Windows are also set in the wall of a higher part where it stands over a lower roof or a terrace (`dist/houses.js`); before the second pass those walls were blank. Which windows are where is an estimate, as on every house without a photo.
