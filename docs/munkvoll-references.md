# Munkvoll and destination corrections · 25 September 2026

All additions are original stylised game geometry. Reference photos are not
redistributed as textures. Footprints/rail positions are OpenStreetMap ODbL;
terrain remains Kartverket DTM. Heights and facade details are visual estimates,
not an architectural survey or a guarantee of present-day conditions.

## User-provided references

- Marked map `image(20260925-131504).png`: remove apartment-access choices on
  Nordre Hallsetveg; continue to Adolf Andreassens veg, then use the short westbound
  kindergarten entrance. Goal is now local `[1856,260]`, not `[1823.36,287.17]`.
  The short entrance lane is missing from this OSM extract; its approximate line
  is traced from the user's map, explicitly tagged in `map.source.goal`.
- Garage photograph `image(20260925-132355).png`, Google Street View August 2020:
  two long grey garage rows along the east side of Adolf Andreassens veg; dark
  hipped standing-seam roofs, numbered grey sectional doors, pale bottom seals,
  small lamps. Applied to OSM 186841224 and 186841235. Door count and roof rise
  are visual approximations, while footprints are mapped.
- Kindergarten photograph `image(20260925-132431).png`, screenshot dated 2016:
  weathered vertical timber upstairs, darker warm timber downstairs, flat metal
  roof edge, large dark-framed upper windows, lower single-storey wing, continuous
  timber porch with posts/beams/gutters and broad low steps. Model's upper-storey
  footprint is estimated from this photo and the mapped outline.

## Munkvoll exterior imagery

- Palermo, Bøckmans veg 110: official address
  <https://palermotrondheim.no/kontaktinfo/>.
  Exterior photo gallery <https://restaurantguru.com/Palermo-Trondheim> and image
  <https://img02.restaurantguru.com/ca57-Restaurant-Palermo-Trondheim-exterior.jpg>.
  Observed grey vertical timber, taller main block, lower entrance/dining wings,
  dark tiled gables, green awning, black serif wordmark and access ramp.
  Applied to OSM 89233446. Photo dates unverified; logo is represented by text.
- Pizzabakeren Byåsen, Selsbakkvegen 2C: location
  <https://wolt.com/en/nor/trondheim/restaurant/pizzabakeren-bysen>.
  Exterior gallery <https://restaurantguru.com/Pizzabakeren-Trondheim> and image
  <https://img02.restaurantguru.com/c20b-Restaurant-Pizzabakeren-Byasen-exterior.jpg>.
  Small cream hut with red gabled roof/trim, glazed central door and windows,
  yellow/brown sign and gravel forecourt beside the tracks. OSM 186840391.
- Museum frontage (2 July 2023, Reinhard Dietrich, CC BY-SA 4.0):
  <https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahnmuseum_Trondheim.jpg>.
  Dark vertical timber, pale corrugated pitched roof, repeated tall silver-framed
  glazed bays and white museum wordmark on dark sign. OSM 89233421. The name's place along the
  wall and the benches are an estimate; the name stops before the entrance wing.
- Old three-door hall (2 July 2023, Reinhard Dietrich, CC BY-SA 4.0):
  <https://commons.wikimedia.org/wiki/File:Wagenhalle_Museum.jpg>.
  Charcoal timber, white gable trim, red sliding doors numbered 11–13. OSM 89233428.
- Crossing (May 2013, Ezzex, CC BY-SA 4.0):
  <https://commons.wikimedia.org/wiki/File:Munkvoll_p%C3%A5_By%C3%A5sen,_Trondheim_(01).JPG>.
  Museum west of Selsbakkvegen, Palermo opposite, black/yellow overhead clearance
  bar, crossbucks, signal posts and a black-framed shelter. Old spatial reference;
  gantry and signal placement are approximate, not verified current equipment.
- Yard/spurs (25 August 2006, HuBar, CC BY-SA 2.5):
  <https://commons.wikimedia.org/wiki/File:Trondheim_tram_5.jpg>.
  Tracks are taken from the OSM extract, not guessed from the old photograph.

## Palermo junction and tram no. 29 · 28 September 2026

- Statens vegvesen vegbilder, FV6656 (Bøckmans veg) 14 July 2025, images m02130–m02250 (f1)
  and m02072–m02233 (f2), viewed through <https://vegbilder.atlas.vegvesen.no/>. They show:
  - Palermo (Bøckmans veg 110, OSM 89233446): grey-green vertical boards, dark tiled roofs, white
    barge boards. Sunny Beach Solstudio has a large dark board with yellow letters and an orange
    sun badge on the west gable facing the junction ("Åpent 07–23 alle dager"), and a second sign
    over its door on the north wall. Byåsen Fotklinikk's plate is by the east door. Earlier pale
    grey colours are replaced. A dark railing follows the kerb round the corner by the lights
    (m02173, m02190; the road database has it on the middle of the road, `MOVED` in
    `add-roadside.py`). The south side faces the tram and is in no road photo: its windows, door and
    sign are an estimate. They hung 4.5 m out from the wall, for a porch that neither OSM nor the
    survey has, until 22 December 2026.
  - Sabrura (Bøckmans veg 113, OSM 186841226; the OSM point for the restaurant lies in this
    footprint): dark green vertical boards, red-brown tiled gable roof, white window frames,
    chimney. The round Sabrura badge and "TAKEAWAY" are on the east gable facing the side road.
    Corrected on 22 December 2026 (m02190): roof edges dark like the walls, a tall window, the door
    and an opening on the gable, two windows on the south side, a planter, a clay pipe and a steel
    flue, asphalt in front. The two halves of its measurement had changed places, so the low part
    stood in front and the badge hung in the air over it.
  - Lille Szechuan Byåsen (Bøckmans veg 113, OSM 186841234): white two-storey house with a
    red-brown tiled roof. The name is painted on the east gable: LILLE and BYÅSEN dark, SZECHUAN
    red, with one small window above and none beside it (m02190, m02210). There is a
    timber balcony on the south side. The white annex (OSM 186841240) has a flat roof.
  - Skolemuseum (OSM 295892550): white boarded school house, grey slate roof, dark green window
    frames. Bøckmans veg 108/108B and the garage have grey-green boards and dark tiled roofs.
    Bøckmans veg 115 is white with a red-brown roof.
- Byåsen skole (OSM 89233532): <https://commons.wikimedia.org/wiki/File:By%C3%A5sen_skole.JPG>
  (NAPkjersti, 12 February 2012, CC BY-SA 3.0), confirmed by the 2025 road images. It has
  ochre-brown brick, flat roofs with grey metal edges and teal window frames. Silver "BYÅSEN
  SKOLE" letters and the coat of arms are high on the south wall, and red corrugated screens
  stand in front of the west stair tower. Sign and screen positions are estimated from the photo.
- Boreal Bane Verksted (Vognhallvegen 1B, OSM 89233524): the user's photo (Street View
  screenshot, winter) shows red-brown brick with concrete floor bands and pilasters. A tall dark
  door on the east wall has a dark sign board: "BOREAL", "Lakk- og karosseriverksted",
  "GråkallBanen". There are two rows of ribbon windows. The model's door width and sign size are
  estimates.
- Tram no. 29: the user's photo from the tram museum shows a cream-yellow lower body, blue window
  band and lining, beige rounded roof, a roof searchlight and a pantograph. The destination box
  reads "CHARTERVOGN", with a double door with narrow round-topped windows and "29" on the front
  and sides. The model is 13.4 m long and 2.3 m wide, stylised and not a survey. It stands on OSM
  spur 92540874 in the depot's asphalt service lane, north of the workshop door where the user
  marked the yard, pulled 2.5 m back from the Selsbakkvegen crossing. The pantograph reaches just
  under the modelled contact wire.

- Uno-X Munkvoll fuel station (OSM 211034767, tagged `building=roof`). Drawn by `addFuelCanopy` in `dist/munkvoll.js`.
  - From the laser survey of 2022: the canopy is a shallow V, 5.4 m above the forecourt along both long edges and 4.95 m
    over the middle, and a price pylon 7.0 m high stands 3 m outside it, towards the road. The outline is OSM's and agrees with the survey.
  - From a road photo (FV6650, metre 3141, July 2025): yellow canopy and pylon, two grey columns on round concrete bases
    down the middle with a pump at each, a paved forecourt with a pale slab under the canopy, "Uno" in black and a white X
    on red by the corner nearest the road, and dark number panels on the pylon.
  - Estimated: where along the canopy the columns and pumps stand (the photo gives 7 to 8 m between them), how far the
    paving reaches, and the logo at the top of the pylon (a tree hides it in the photo). The game shows no prices.

## Transit and NIO

31 OSM railway ways, including Munkvoll loop/switches/depot approaches; actual
gauge tags, paired steel rails, sleepers, overhead wires. 25 mapped bus/tram stop
points. Shelters are simplified visual props, not exact reconstructions of every
stop. They do not add driving prompts. Clearance equipment is decorative.

Original ET5 sedan model references the supplied black ET5 photo and NIO's own
Norwegian product page <https://www.eu.nio.com/no_NO/et5>, including Deep Black:
<https://cdn-udp-public.eu.nio.com/www-nio/cdn-static/mynio/nextjs/images/et5-refresh/colors/et5-exterior-colors-item-9-desktop.jpg>.
Nominal 4.79 m body, 1.96 m width, 2.888 m wheelbase, fastback/panoramic glass roof,
three roof sensor pods, flush handles, thin split DRLs, rear light ribbon,
ducktail and split-spoke wheels. Dimensions from NIO ET5 specification/owner
manual; model is a hand-built stylisation, not licensed manufacturer CAD.

## Verification

`verify-game.mjs`, `verify-roundabouts.mjs`, `verify-camera.mjs`, `verify-munkvoll.mjs` and
`verify-local-landmarks.mjs`. Local scene renders inspect initial house-facing
camera, ET5 front/rear, Munkvoll, garages and kindergarten. No physical iPad test.
