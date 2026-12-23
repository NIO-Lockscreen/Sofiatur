# The start area, measured

23 December 2026. The start point and the first 300 to 500 metres in every direction, against Kartverket's laser survey and the road database. What is measured, what is an estimate, and what could not be confirmed.

![Before (left) and after, from the same four cameras at the start](pictures/2026-12-23-start-home.jpg)

![Before (left) and after in the streets next to it, from behind the car](pictures/2026-12-23-start-streets.jpg)

![Before (left) and after from the air: two junctions, Uglavegen, and Lianvannet](pictures/2026-12-23-start-above.jpg)

## Sources

| Source | Used for | Licence |
|---|---|---|
| Kartverket, [hoydedata.no](https://hoydedata.no): ground model (DTM) and surface model (DOM), 0.5 m grid, survey *NDH Trondheim 30pkt 2022* (30 points a square metre) | ground, slopes, lake level, roof heights, walls, trees, hedges, fences, widths of five lanes | CC BY 4.0, © Kartverket |
| Statens vegvesen, NVDB | widths of the 14 named streets | NLOD |
| OpenStreetMap | outlines of buildings, roads, the lake, storeys where they are tagged (55 houses) | ODbL |

Only numbers were derived. No map tile, aerial picture or photograph is in the game or in this repository, and nothing about owners, plots or addresses was read or stored.

Rebuild: `add-start-terrain.py`, then `add-start-details.py` (both after `add-measured-roofs.py`; `survey_lib.py` fetches and caches the rasters).

## Measured

Distances are from the start point. "Off" is the difference between the game and the survey.

| | Before | Now |
|---|---|---|
| Ground within 60 m, mean / nine in ten within | – | 0.08 / 0.20 m |
| Ground within 150 m | 1.06 / 2.24 m, at most 5.4 m | 0.10 / 0.24 m |
| Ground within 300 m | 0.98 / 2.15 m, at most 5.8 m | 0.13 / 0.30 m |
| Ground within 400 m | 0.93 / 2.12 m, at most 7.3 m | 0.15 / 0.34 m |
| Road surface, 792 points on the centre lines within 400 m | 1.11 / 1.92 m, at most 18.2 m | 0.13 / 0.26 m, at most 1.57 m |
| Slope of the roads, correlation with the survey | 0.78 | 0.95 |
| Lianvannet, height above the sea | 211.88 m | 220.62 m |
| Buildings with a roof more than 1 m too high or low (of 715 within 390 m) | 361 | 64 |
| … more than 2 m | 177 | 36 |
| … median error | 0.48 m | 0.01 m |

- **Ground** (`dist/fine-ground.js`). The terrain was a 40 m grid: it went straight over banks, terraces and road cuttings. Within 456 m there is now a mesh of 8 m cells, split to 4 and 2 m where the ground bends: 30,019 points and 59,572 triangles, closed at the edge. West of the start the coarse grid itself was up to 20 m off and has the survey's heights too.
- **Hills are still 1.45 times as tall as they are**, as everywhere in the game. What lies between the 40 m points (banks, terraces, cuttings) is drawn as tall as it is. The errors above are after that scale.
- **Terrace walls** (`dist/terraces.js`): 304 of them, 4,015 m in all, wherever the ground steps up 0.7 m or more along a line. Among them the retaining wall between the two roads at the start, about 57 m long and 2.2 m high.
- **Trees and shrubs**: 3,935 trees and 2,784 shrubs found in the survey within 400 m, with their place, height and crown width; about 5,800 of these are drawn, the rest stand too close to a road, a path or a building in the game's map. About 1,700 made-up ones are gone.
- **Hedges and fences**: 125 hedges (1,410 m) and 128 fences (1,252 m) that are in no map.
- **Road widths**: the profile of the ground agrees with NVDB for the 14 named streets, so those stand. Five side lanes have no width in NVDB and were drawn at the default of 5.2 m. Their edges in the survey give 3.5 m (way 19799303), 4.0 m (191320655, 1192087522, 1270686643) and 4.5 m (172159363).
- **Dug into the hill**: 11 garages and a small house stood 2 to 6 m too tall, because the hill behind them was taken for their wall.
- **Storeys**: the survey gives the height of the walls, and the game puts in as many storeys as there is room for. All 55 houses that have a number of storeys in OpenStreetMap show at least that many, counting a basement on the downhill side and a loft with a window in the gable.

## Estimated

- **Kind of tree**: a crown that falls away steeply is drawn as a spruce, a round one as a birch or another broadleaf. The survey does not know the species.
- **Hedge or fence**: 0.9 m wide or more is a hedge. What the fence is made of is a guess: it is drawn as a plain timber fence.
- **Stone and colour of the walls**: grey-brown blocks everywhere.
- **Window spacing, doors, cladding, and wall and roof colours** of most houses. The rows of windows follow the measured height; how many there are in a row does not come from a source.
- **64 roofs still more than 1 m off** are mostly small outbuildings under trees, or newer than the survey of 2022.

## Could not be confirmed

- **Colours and cladding.** The road authority's pictures (Vegbilder, 2014 to 2025) have none within about 520 m of the start, and there is no other open street photo there. OpenStreetMap has a colour for 11 of the 743 buildings within 400 m. The aerial photo that earlier passes looked at for roof colours could not be reached this time. Colours are therefore as they were, and nothing was invented to look more exact. Estate agents' pictures were not used.
- **What has changed since the survey** of 2022: trees felled, new fences and extensions.
- **Kerbs and sidewalks**: the survey is too coarse for a kerb. Sidewalks are the ones in OpenStreetMap.
- **North of 680 m and south of 840 m** the ground is still the coarse 40 m grid.

## Different on purpose

- 11 trees between the car and the duck at Lianvannet are left out, so that she can be seen from the road.
- Trees stand at least 1.25 m from the kerb, and no crown reaches more than about 0.4 m over the road. On the way through the area a tree hides the car at 11 of 1,602 places, only in passing.
- A flat place in the ground lies level under each building, as before.

## Found on the way, and fixed

- **Striped shadows on slopes** in the whole game: most of the triangles of the ground were wound upside down for the shadow map (`dist/far-shadows.js`, `dist/world.js`). They now look for the sun's side.
- **White slivers of kerb in junctions**: the asphalt that covers a kerb ended in the air up to 30 cm over the lower road. It now goes down in a ramp of 1 to 6 (`mend` in `dist/road-surface.js`). At the start junction 35 of 13,638 places still have a step over 5 cm. On the whole map there are 49 slivers (2.7 m²), 81 (5.2 m²) before.
- **Looking up the lake shore** is about 14 times as fast, with the same answers (`dist/lakes.js`).

## Speed

In Chromium with software graphics; the same program and places for both versions.

| | `main` | Now |
|---|---|---|
| Draw calls a frame, eight places on the trip | 223–298 | 197–298 |
| Triangles a frame, first junction / the most | 341,000 / 528,000 | 411,000 / 598,000 |
| Script a frame, three runs | 2.2–2.7 ms | 2.3–2.5 ms |
| Script while loading, five runs | 7.4–8.1 s | 7.6–8.5 s |
| `map.json`, compressed | 707 kB | 789 kB |

The first version of this pass drew 577,000 triangles at the first junction and 720,000 at most. Trees within 470 m of the start are therefore joined into one mesh per 100 m, all species together (`JOINED` in `dist/trees.js`), instead of one per species and 320 m: what is behind the car is no longer drawn.

## Tests

`verify-start-area.mjs` holds the game to 53 heights on open ground and 83 on roads read straight from the survey, and checks that the mesh is closed, that walls stand on the ground and off the roads, that hedges are closed, and that the duck can be seen.
