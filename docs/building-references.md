# Building references — 25 September 2026

The game reconstructs stylised geometry; it does not display or distribute source photos. Footprints and local coordinates are from the existing OpenStreetMap extract. Heights, facade proportions and window placements are visual estimates, not surveyed measurements. Buildings outside the observations below remain procedural approximations. This update does not claim street-photo coverage of all Byåsen.

## KIWI Dalgård, Drivhusvegen 2

OSM building 526443228; parking polygon 526443211. Local building centre approximately (815,194).

Reference: NorgesGruppen's official aerial photograph, published with its 7 September 2017 opening article:
https://www.norgesgruppen.no/presse/nyhetsarkiv/aktuelt/kiwi-apner-norges-gronneste-butikk/
Image: https://www.norgesgruppen.no/globalassets/vare-fokusomrader/riktigere-ressursbruk/kiwi-dalgard-hovedbilde2.jpg
Location checked against: https://www.norgesgruppeneiendom.no/prosjekter/dalgaard-byaasen-i-trondheim/

Observed: charcoal vertical cladding, silver flat roof, solar-panel array, green KIWI signs and diagonal green accents, upper glazing towards the street, tall entrance glazing towards the parking side. Model uses the existing trapezoidal footprint, two authored text signs, solar array and mapped surface parking. The historical photograph is a design reference, not confirmation of every present-day detail.

## Statens vegvesen road photos, 14 July 2025

Public viewer: https://vegbilder.atlas.vegvesen.no/
Metadata service: https://ogckart-sn1.atlas.vegvesen.no/vegbilder_1_0/ows
Layer: vegbilder_1_0:Vegbilder_2025.
Stable image URL: https://vegbilder-proxy.atlas.vegvesen.no/proxy?id= followed by the URL-encoded feature ID below. Temporary signed download URLs are deliberately not retained.

| Observation | Feature ID | Details used |
| --- | --- | --- |
| Selsbakkvegen looking west | Vegbilder_2025.2025-07-14T10.10.26_FV06656_S1D1_m02070_Planar_1 | Main Byåsen school: muted beige/brown brick, two levels, flat roof. |
| Selsbakkvegen looking east | Vegbilder_2025.2025-07-14T10.11.32_FV06656_S1D1_m02052_Planar_2 | White timber apartment frontage, grey/taupe adjoining houses, dark pitched roofs. |
| East of school | Vegbilder_2025.2025-07-14T10.10.20_FV06656_S1D1_m02010_Planar_1 | Red/brown house north of road; white/cream houses and dark roofs. |
| West of school | Vegbilder_2025.2025-07-14T10.11.21_FV06656_S1D1_m02153_Planar_2 | Pale grey/sage commercial frontage, muted green/grey houses. |
| Munkvoll / west school frontage | Vegbilder_2025.2025-07-14T10.10.37_FV06656_S1D1_m02170_Planar_1 | White house with brown tiled roof. |
| Byåsveien northbound | Vegbilder_2025.2025-07-14T08.45.14_FV06650_S2D1_m03421_Planar_2 | Cream/light olive school building. |
| Byåsveien southbound | Vegbilder_2025.2025-07-14T09.11.14_FV06650_S2D1_m03442_Planar_1 | Pale cream/yellow-grey house west of road and grey-brown roof. |

Individual OSM feature IDs and observation-group names are recorded in `dist/building-details.js`. Positions were matched using camera coordinates, compass direction and adjacent footprint arrangement; these are visual interpretations. Road-photo coverage found here did not include Herlofsons veg or the KIWI site itself.

## Home

User-supplied views of Herlofsons veg 3A remain the reference: dark brown timber, charcoal gabled roof, white trims, garage, planted slope and stone wall. Overrides apply to OSM buildings 187113250 and 1037053935.

## Camera and rendering checks

`node verify-camera.mjs` tests pointer controls; existing `verify-game.mjs` and `verify-roundabouts.mjs` cover route completion, choice pauses, roundabout traversal and undo. A local Node canvas render also checks finite scene geometry and visually inspects KIWI/signs and the Selsbakkvegen frontage. This is not a physical iPad Safari test.

## Focused home and preschool revision — 25 September 2026

New landmark models replace the procedural treatment of the home, garage and preschool. Home and garage remain separate OSM footprints. Photo-observed changes: west-facing garage gable, low garage walls, wide timber door plus narrow side door, dark timber house, white roof edges, glazed west gable, timber balcony, small entrance gable and chimney. Door and window spacing, roof rise and elevations are estimates. The driveway apron now connects to the garage; a curved stone edge and shrubs sit on its downhill side. Two nearby house colours are interpreted from the supplied downhill street photo: OSM 187112208 (Herlofsons veg 2C, brown opposite the drive) and 188005702 (dark downhill house). These neighbour matches are less certain than the user's own house.

### Preschool primary reference

Trondheim municipality's facade photograph:
https://www.trondheim.kommune.no/org/oppvekst/barnehager/hallset-bhgr/skjermvegen-bhg/
https://www.trondheim.kommune.no/globalassets/10-bilder-og-filer/01-barnehager/barnehager-h-m/hallset-barnehager/bilder/img_01541-1.jpg

OSM 645815923 at Adolf Andreassens veg 6. Weathered natural timber cladding, two visible levels, flat roof, dark-framed windows, broad low porch roof and timber posts. These are now modelled on its stepped OSM footprint. Precise upper-floor setbacks and every doorway cannot be established from the available facade view. Porch paving and height are approximated, not a surveyed yard model. Arrival remains the existing mapped parking access; the road graph and terrain elevations were not changed.

### Buildings surrounding the preschool

EiendomsMegler 1 listing for Nordre Hallsetveg 89 A, FINN 472143645; exterior images 18 and 19 provide useful drone views of the neighbouring blocks and part of the preschool:
https://www.eiendomsmegler1.no/boliger/mn-35260196
https://www.finn.no/realestate/homes/ad.html?finnkode=472143645

| OSM ID | Building | Model correction |
| --- | --- | --- |
| 186841247 | Nordre Hallsetveg 89 A/B | White horizontal siding, three floors, tiled gable roof, south-facing balconies. |
| 186841219 | Nordre Hallsetveg 85 A/B | White horizontal siding, three floors, tiled gable roof, west-facing balconies. |
| 140872528 | Nordre Hallsetveg 87 | Light grey/white walls, four floors, dark flat roof. |
| 186839677 | Nordre Hallsetveg 91 A–C | Light walls and warm red tiled roof interpreted from neighbouring aerial view. |

Nylander &Partners listing for Nordre Hallsetveg 84 A, FINN 475194787, exterior images 3 and 31:
https://partners.no/eiendom/163586
https://www.finn.no/realestate/homes/ad.html?finnkode=475194787

OSM 89233508: muted rose/beige and terracotta entrance sections, three floors, tiled gable roof; 89233417 in the courtyard background: cream/buff balcony frontage and tiled roof. Both were previously generic flat-roof blocks. Balcony dimensions and facade subdivisions are stylised approximations.

DNB listing for Adolf Andreassens veg 2B:
https://dnbeiendom.no/bolig/Tr%C3%B8ndelag/Trondheim/Vest/Adolf-andreassens-veg-2b/818250431

The public balcony photograph confirms light/white timber frontage for OSM 186841243. It does not document every elevation of that block; no claim of full reconstruction is made.

Mapped parking polygon 1323632156 is surfaced explicitly. Random full-size trees are excluded from the home forecourt, preschool porch area and the photographed lawn/parking courtyard. Sources were inspected as references only; original photographs are not bundled in the published game.

## Houses, register and aerial photo · 30 September 2026

The house look (`dist/houses.js`, `dist/house-looks.js`) is procedural; colours, doors, windows and chimneys of buildings without a record below or in `junction-photo-matches.json` are seeded estimates. What was added this day, and from what:

- **Matrikkelen - Bygningspunkt** (Kartverket, https://wfs.geonorge.no/skwms1/wfs.matrikkelen-bygningspunkt, CC BY 4.0), downloaded 30 September 2026 by `fetch-matrikkel.py`: the type, status and number of dwellings of every registered building. Used for missing buildings, for the kind of a building (terrace, semi-detached, block, garage) and for flats per block. The register gives a point per building, not an outline.
- **OpenStreetMap** (ODbL), OSM API 30 September 2026 (`add-buildings.py --fetch`): footprints outside the boxes of the first extract, and four building multipolygons.
- **Esri World Imagery**, looked at only: roof colour and shape of 112 houses along the main trip and the Stavset detour (source `aerial-esri-2026-09-30` in `building-details.js`), and the roof of Adolf Andreassens veg 2A/2B (186841243, 186841244), which is red-orange, not grey-brown. Nothing was traced or sampled; the image is not in the repository.
- **Statens vegvesen road image** Vegbilder_2025.2025-07-14T09.11.26_FV06650_S2D1_m03570_Planar_1 (NLOD), Bøckmans veg west of the Palermo lights, looking south-west from (1495, 147): OSM 169707663 is a red timber house with white-framed windows, a canopy over the door, chimneys and a black tiled roof; OSM 169707648 behind it is brown timber with red-brown tiles. Matched by position and bearing. Images nearest to the big roundabout on Byåsveien (Vegbilder_2025.2025-07-14T09.11.52_FV06650_S2D1_m03789_Planar_1), at Kystadlia (…08.43.41_FV06650_S2D1_m04536_Planar_2) and at Dalgård (…09.12.46_FV06650_S2D1_m04498_Planar_1) were looked at too: hedges, fences and houses set well back; no record was made from them.

The complete junction table (what was wrong, what was done, source) is `docs/junction-buildings.md`.

## Along the county roads, from the road authority's photos · 22 December 2026

Statens vegvesen photographs the county roads from a car (Vegbilder 2025, **NLOD**, layer `vegbilder_1_0:Vegbilder_2025`, https://ogckart-sn1.atlas.vegvesen.no). 1438 positions of 14 July 2025 lie along the game's roads: Byåsveien (FV6650), Selsbakkvegen and Bøckmans veg (FV6656) and pieces of FV6682, FV6686 and FV6690. Forty of them were put beside the game, drawn from the same position with the same angle of view (camera about 2.4 m up, looking 18° to the right of the driving direction, 114° wide). The pictures were only looked at: none is stored in the repository or the game, and people, cars and number plates (already blurred by the source) were not used for anything.

Buildings are named by their OpenStreetMap id. Which building is which was worked out from the line of sight on the map, not from house numbers. Colours are judged by eye in daylight, so a tone can be off by a shade; a building half hidden by trees, or where two buildings could be mixed up, was left alone.

| Photo | Building: wall, roof, cladding |
| --- | --- |
| FV6650 Byåsveien, metre 2886 | 105218791: `#b4b7ba`, `#5b5f60`; 646058753: `#3a322d`, `#45484a`, standing boards |
| FV6650 Byåsveien, metre 3222 | 163743592: `#f1f0ec`, `#74503f`, render; 169707593: `#dca33f`, `#75503f`, standing boards; 1036716258: `#dca33f`, `#75503f`, standing boards |
| FV6650 Byåsveien, metre 3321 | 189460021: `#ebe8de`, `#5c4c42`, standing boards; 189460006: `#ebe8de`, `#4a4644`, standing boards |
| FV6650 Byåsveien, metre 3591 | 89233458: `#8a3d2c`, `#7a4a3a`, render; 169707641: `#8f3a35`, `#7a4a3c`, lying boards |
| FV6650 Byåsveien, metre 3598 | 1086167649: `#7d5a49`, `#9a9d9c`, brick |
| FV6650 Byåsveien, metre 3632 | 1086167650: `#332b28`, `#45423f`, standing boards |
| FV6650 Byåsveien, metre 3698 | 186837291: `#dddbd2`, `#4b4f49` |
| FV6650 Byåsveien, metre 3718 | 186837298: `#e9e6de`, `#6f4c3e`, lying boards |
| FV6650 Byåsveien, metre 4935 | 160643431: `#b5c1c9`, `#57463c`, standing boards; 160643391: `#b5c1c9`, `#57463c`, standing boards |
| FV6650 Byåsveien, metre 5035 | 160643456: `#3d352f`, `#5a4a3e`, standing boards; 160643332: `#e3e0d8`, `#6a5648`, standing boards |
| FV6650 Byåsveien, metre 5613 | 181024619: `#e8e6df`, `#5f5049` |
| FV6656 Bøckmans veg, metre 1549 | 189457555: `#eeede8`, `#8b9092`, lying boards; 189457583: `#eae9e3`, `#4b4d4f`, standing boards |
| FV6656 Bøckmans veg, metre 1570 | 189457553: `#eeede7`, `#3b3a38`, render |
| FV6656 Bøckmans veg, metre 1670 | 189457629: `#edebe5`, `#7b4a39`, lying boards; 189462758: `#7d4a36`, `#5b4a40`, standing boards; 1036716450: `#d9d7ce`, `#4a4644`, standing boards |
| FV6656 Bøckmans veg, metre 1690 | 189462777: `#edebe5`, `#4a4745`, lying boards; 189462756: `#e6e5e0`, `#4a4745`, lying boards |
| FV6656 Bøckmans veg, metre 1730 | 189462757: `#8b9182`, `#6b6259`, standing boards; 1036716149: `#7c8674`, `#4a4745`, standing boards |
| FV6656 Bøckmans veg, metre 1750 | 189457419: `#aab5c2`, `#4c4a4b`, standing boards; 189457488: `#ecebe5`, `#7b5a4a` |
| FV6656 Bøckmans veg, metre 1831 | 189462781: `#dcd7c9`, `#6d5f56`, lying boards; 189462753: `#dcd7c9`, `#6b5c52`; 189457400: `#4b3b31`, `#35322f`, standing boards |
| FV6656 Bøckmans veg, metre 1890 | 189457452: `#cfccd2`, `#45403f`, standing boards |
| FV6656 Bøckmans veg, metre 1891 | 1036715868: `#e6e4dc`, `#3b3431`, lying boards; 189462740: `#dfddd5`, `#3b3431`, lying boards |
| FV6650 Byåsveien, metre 4583 to 4815 | 23 row houses between 160674197 and 160674226: `#c2c9cc`, `#4c4541`, standing boards, white barge boards |
| FV6650 Byåsveien, metre 5452 | 1424849196: `#f1f0ea`, `#4a4442`; 1424849199: `#f1f0ea`, `#4a4442` (new flats, white with brown parts) |
| FV6650 Byåsveien, metre 5492 | 1424849149: `#f1f0ea`, `#4a4442`, dark brown top floor; 466342862: `#8a3b31`, `#8d908f`, deep white roof edge (the shop Bygger'n Stavset) |
| FV6650 Byåsveien, metre 5534 | 1424849198: `#f1f0ea`, `#4a4442`, stair clad in brown boards 11 to 14.6 m along the long wall by the road |
| FV6650 Byåsveien, metre 5553 | 1424849197: `#f1f0ea`, `#4a4442`, stair clad in brown boards 14.3 to 18.5 m along the long wall by the road |

Also from these photos:

- **163743592** (the corner shop, metre 3222): glass between white posts along two thirds of the front, the shop's name over it.
- **89233421** (the tram museum, metre 3598): the gable towards Byåsveien is brick red below the eaves.
- **186841234** (metre 2210 on Bøckmans veg): white picket fence round the garden at the corner; roof tiles browner than before.
- **Noise fences** are weathered grey-brown boards nearly everywhere, not orange-brown (`roadside.js`, `add-roadside.py`). Along OSM way 1329191724 the fence is timber; the road database has a short glass screen there, and its material had been given to the whole line.
- **Red roof tiles** are browner and duller than the game's palette had them (`house-looks.js`).

- **The five new blocks of flats at Stavset** were not built when the laser survey was flown (2022), so there is no measured shape: the outline is OpenStreetMap's. Seen in the photos: whitewashed brick over a pale brick ground floor, dark red-brown window frames, flat roofs, five storeys, and stairs clad in brown boards with low, wide windows. The place of the brown bays on 1424849197 and 1424849198 is worked out from sight lines (within about a metre). **Estimates:** the storey height, which blocks step down and by how much (the photos show parts one storey lower; the game draws one level roof), where the brown parts of 1424849196 and 1424849199 are (left out), and the number of storeys of 1424849149 (three are visible over the shop in front; four drawn).
- **Bygger'n Stavset**: height from the survey, colours and the white roof edge from the photo. The timber racks in its yard are not drawn: they were put there after the survey and the photo does not place them. No sign can be read in the photo, so the game has none.

Less certain: 105218791 and 646058753 (seen from the side only), 181024619, 1036716450 and 189462758 (partly hidden). The town roads that are not county roads (Hallset, Dalgård, Stavset) have no such photos: colours there still come from the earlier sources in this file, or are estimates.

## Public shopfronts: what is verified and what is an estimate (22 December 2026)

"Survey" is Kartverket's laser survey of 2022: heights and roof shape. "Road photo" is Statens vegvesen's Vegbilder of 14 July 2025 (NLOD), only looked at. A place no road
photo shows was not checked again in this pass; its earlier source stands.

| Place | Shape | Walls, front and sign | Estimate |
| --- | --- | --- | --- |
| Stavset senter, Rema 1000 | survey | road photo (west), the user's photos (entrance, car park) | height of the entrance block, how the glass is divided, sign colours, the logo towards Byåsveien |
| Uno-X Munkvoll | survey | road photo | place of columns and pumps, how far the paving reaches |
| Bygger'n Stavset | survey | road photo | windows on the sides the photo does not show |
| KIWI Dalgård | survey | the chain's aerial photo of 2017 | changes since then |
| Palermo, Sunny Beach, Byåsen Fotklinikk, Sabrura, Lille Szechuan | survey | road photo, Palermo's own gallery | sizes of signs, the whole south side of Palermo |
| Pizzabakeren, the tram museum, the old tram hall | survey | open photos, 2023 for the museum and the hall | sizes of signs, where the museum's name hangs along the wall, benches, date of Pizzabakeren's photo |
| Boreal workshop | survey | the user's photo, road photo | width of the door, size of the sign |
| Extra Ugla | prospectus (built after the survey) | the developer's prospectus | windows |
| Bunnpris Ugla | by eye | the user's photos | all measures |
| iPhonREP (189462740) | survey | wall and window colours from a road photo | the sign: the photo does not show it, so none is drawn |
| Circle K at Stavset | outline from OpenStreetMap | no open photo | colours, height, columns |
| Mikalsen Bakeri at Dalgård, Galleri Lilje | survey | no open photo | all of the front; no sign is drawn |
