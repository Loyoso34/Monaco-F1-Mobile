# RB20 (2024, Monaco high-downforce) — dimension sheet

All values are metres in **one coordinate system** shared by the visual model, the wheels and
steering pivots, the physics, the collision points and the cameras (`js/carspec.js`):

* origin on the ground plane (static ride height), on the car's centre line, longitudinally at
  the centre of gravity; **+x right, +y up, −z forward** (three.js convention);
* `Z.FA` = front axle (−1.946), `Z.RA` = rear axle (+1.624), `Z.fromFA(q)` = q metres behind the
  front axle.

## Provenance flags

| Flag | Meaning |
|---|---|
| **P** | Published by the manufacturer / supplier (Pirelli) |
| **R** | Regulatory bound from the 2022–25 FIA technical regulations — a *limit*, not an RB20 measurement |
| **M** | Measured from photographs, scaled by the 720 mm tyre diameter (see method) |
| **E** | Estimate from several reference views and engineering judgement |

Red Bull does not publish RB20 dimensions. No published RB20 wheelbase, length or track widths
were found; those values are photo measurements or estimates and are marked as such.

## Values

| Quantity | Value | Flag | Notes |
|---|---:|:---:|---|
| Wheelbase | 3.570 | M | Side photos give 3.51–3.56 m before foreshortening correction; regulation maximum 3.600 (R) |
| Overall length (front-wing LE → rear-wing TE) | 5.630 | M | Photo ratio length / wheelbase = 1.585 |
| Front overhang (front axle → front-wing LE) | 1.420 | M | |
| Rear overhang (rear axle → rear-wing TE) | 0.640 | M | |
| Overall width | 2.000 | R | Maximum; rear-tyre outer faces at ±1.000 |
| Front track (tyre centres) | 1.676 | E | Front tyre outer face at ±0.991 |
| Rear track (tyre centres) | 1.595 | E | Rear tyre outer face at ±1.000 |
| Front tyre | 305/720-R18 | P | Pirelli 2022–25 size: 0.305 wide, 0.720 diameter |
| Rear tyre | 405/720-R18 | P | 0.405 wide, 0.720 diameter |
| Rim | 18 in (0.457) | P | Sidewall height 0.131 |
| Loaded radius | 0.352 | E | ~8 mm static deflection |
| Nose tip ahead of the front axle | 1.270 | M | |
| Nose tip height (centre) | 0.200 | M | Top 0.258 / underside 0.140; 0.156 wide at the tip, 0.196 at 1.215, 0.25 at 1.0, 0.30 at 0.7 m ahead of the axle (front photos) |
| Chassis top at the front axle | 0.505 | M | |
| Front-wing span (endplate outer faces) | 1.860 | E | Regulatory bound 2.000 (R) |
| Front-wing elements | 4 | R | Main plane + 3 flaps, chords 0.42 / 0.165 / 0.135 / 0.115; incidence 2 / 9 / 16 / 24° inboard rising to 6 / 20 / 32 / 44° outboard, the tips swept 0.185 m back and curled up into the endplate (M, front photos) |
| Front-wing endplate | 0.76 × 0.48 | M | Navy, from 0.17 to 0.93 m behind the wing's leading edge, top 0.46–0.48 m; 0.70 m footplate |
| Floor width (widest) | 1.800 | E | Narrows to ±0.60 ahead of the rear tyres |
| Ride height front / rear (static, Monaco) | 0.030 / 0.060 | E | |
| Cockpit opening, front / rear edge behind the front axle | 1.050 / 1.840 | M | |
| Cockpit opening width | 0.52 | E | |
| Helmet centre behind the front axle | 1.560 | M | Helmet top 0.826 above ground (level with the top of the halo arm beside it, ~4 cm under the hoop's front top; camera-matched 2024 side reference); driver's eye 0.728 |
| Halo hoop front (centre line) behind the front axle | 0.968 | M | Top surface 0.865 above ground; centre line falls ~9 cm to the feet |
| Halo feet behind the front axle / half width | 1.775 / 0.300 | M / E | Legs run into the cockpit shoulders; widest 0.392 beside the helmet |
| Halo fairing section | 60 × 47 mm rails | M | 63 × 50 front corners, 69 × 54 legs, short fillet (to ~100 × 73) into the shoulders; photo rails project 40–49 px at 833 px/m |
| Cockpit shoulders (top) | 0.740–0.760 | M | 1.60–1.78 m behind the axle; continues past the airbox as the engine cover's crease, level at 0.75 to 2.85 m, 0.72 at 3.25 m, over a flat side panel down to ~0.45 m |
| Chassis side top ahead of the cockpit | 0.612 / 0.638 | M | At 0.6 / 0.9 m behind the axle; near-vertical sides (BYBIT face) |
| Airbox inlet (roll hoop front) behind the front axle | 1.790 | M | |
| Airbox / roll-hoop top | 0.952 | R / M | Height limit 950 mm above the reference plane (which is ~30–60 mm above the ground), matches the photos |
| Engine-cover top | 0.955 → 0.735 | M | ~0.955 from the airbox back to 2.5 m, then 0.895 / 0.825 / 0.770 / 0.735 at 2.7 / 2.85 / 3.0 / 3.2 m, 0.66 at the rear axle (orange outline on the Austria side photo, per column) |
| T-cam housing | 0.24 × 0.16 | M | Black block on the airbox, 1.90–2.06 m behind the axle, T-bar top 1.06 m |
| Airbox 'ears' | 0.22 m long | M | Carbon teardrops on the roll-hoop flanks, 1.97–2.19 m, 0.905 m high |
| **T-cam lens** behind the front axle / height | **1.885 / 0.985** | M | Default camera position |
| Sidepod inlet behind the front axle | 1.000 | M | Narrow letterbox slot under an overbite, just behind the mirrors; full width by ~1.6 m; deep undercut (2024 side photo) |
| Rear-wing top | 0.950 | R / M | Monaco wing at the height limit |
| Rear-wing span | 1.020 | E | |
| Beam-wing height | 0.30–0.36 | E | Two elements |
| Mass (car + driver, qualifying fuel) | 805 kg | R + E | 798 kg minimum + ~7 kg fuel |
| Centre of gravity behind the front axle / height | 1.946 / 0.275 | E | 45.5 % static front weight |
| Steering lock (road wheels) | 23° | E | Monaco-specific extended lock |
| Steering pivot (kingpin) | 0.108 inboard of tyre centre | E | Through the upper/lower ball joints inside the rim |

## Method

1. **Scale.** The Pirelli tyre diameter (720 mm, published) is the known dimension. On
   near-perpendicular side photographs the horizontal tyre diameter gives pixels-per-metre at
   the wheel plane (≈ 218–222 px/m on a 1280 px image).
2. **Longitudinal stations** (axles, wing leading/trailing edges, nose tip, halo apex, helmet,
   airbox, sidepod inlet, T-cam) were read as pixel positions, converted with the wheelbase-based
   scale and cross-checked on a second photograph (Austria 2024 and Japan 2024 side views).
3. **Heights.** Photographers stand above the car, so items on the centre line (≈ 0.84 m behind
   the near tyre's plane) appear higher than they are. The camera elevation was estimated from
   the far front tyre showing above the near one (7–10°) and heights were corrected by
   `depth × tan(elevation)`. After correction the airbox (0.95 m), nose tip (0.20 m) and helmet
   (0.80 m) agree with the model within ~2–3 cm.
4. **Widths** cannot be measured from side views; they come from the regulations (overall width,
   front-wing bound) and the Pirelli widths, and are flagged **E**.
5. **Validation.** The orthographic side render of the model was overlaid on a mirrored,
   scaled reference photograph aligned at the front axle: both axles, the front-wing leading
   edge, the rear-wing trailing edge, the nose-tip height and the airbox height line up.

Reference photographs (Wikimedia Commons, used only for measurement, not shipped):
`FIA_F1_Austria_2024_Nr._1_Verstappen_(side).jpg`,
`RB20_No.1_Chinese_GP_2024_3be31a22d7ad225cab53e070a0c8bfc.jpg`,
`Red_Bull_RB20_No.1_B32dce58209dcfc99e9b27d1d47a568.jpg`,
`RB20_During_the_2024_Japanese_Free_Practice.jpg`,
`2024_Spanish_Grand_Prix_(53810018852).jpg`.

## Camera-matched side reference (2026 upgrade)

The comparison image supplied with the upgrade (real 2024 RB20, left side, cropped with cyan
station lines 0.5 / 1.0 / 1.5 m behind the front axle) was reproduced with
`tools/refmatch.mjs`: the model rendered with a telephoto camera whose stations land on the
same pixels (833 px/m on the 1320 × 964 crop). The model half of the supplied image fits a
camera elevation of 9.5–10°; the photograph does not: the separation of the near and far halo
rails (≈ 64 mm at 1.25 m behind the axle) gives **7°**. The vertical registration (target
height 0.40 m at the frame centre) is bounded by the airbox top just above the crop (≤ 0.40)
and the floor edge (≥ 0.40). Read at that camera, the photo put the cockpit shoulders ~9 cm
higher than the model, the hoop front ~3 cm higher, the helmet ~3 cm lower, the halo legs
landing on the shoulders instead of plunging to 0.58 m, and the rail section at ~60 × 47 mm
(the model had 74 × 56 growing to 136 × 96 at the feet). Decal stations and sizes were read
the same way: ORACLE from 1.27 m with a 0.15 m cap height, BYBIT 0.49–0.79 m (0.08 m letters,
the red line through their lower half), ROKT 1.57–1.78 m on the wall under the shoulder,
RAUCH 0.33 × 0.126 m centred 0.73 m on the floor body's leading wall.

![Reference photo, before and after with the same camera](img/ba-reference-side.webp)

**Paint.** On the same panel and in the same light the photo's navy is ~1/170 of the white
ORACLE lettering in linear light (the white close to clipping); the paint was set to about
twice that (`#131b37`), a very dark blue whose navy reads mostly through the sky sheen of its
clear coat.

## 2024 photo pass 2 (v1.12): front wing, nose, engine cover, livery

The front and three-quarter photos from Zandvoort (references below) and the Austria side photo
were compared with renders in the same camera (`az`/`el` matched, the side view aligned on the two
wheel centres with a similarity transform; heights read with a projected ruler at the panel's
depth, so the 11° elevation does not bias them). Changes:

* **Front wing.** Four elements stacked per station instead of fixed profiles: shallow inboard,
  steep outboard, the tips swept back and curled into the endplate; the endplate is painted navy
  and sits over the rear of the wing (it had been over the front). Bybit spans the two upper
  flaps, Esso (white oval) is on the endplate's outer face and Claro on its inner face.
* **Nose.** Narrower, lower tip (table above); the yellow side field reaches back to 0.06 m ahead
  of the axle at the top, orange at the very tip, the red bull 0.62 m long further forward.
  A fold in `chassisSection` (`js/geom.js`) that drew a dark seam down narrow sections such as
  the nose top is fixed.
* **Engine cover.** The photo's top line stays at ~0.955 m behind the airbox to 2.5 m and only
  then falls; the model fell from 2.2 m and was up to 0.12 m low at the rear. The cockpit
  shoulder now continues as the cover's crease at 0.75 m back to the rear wheels over a flat
  side panel, which carries the four louvres, **Red Bull** (0.53 m long, ~0.12 m capitals,
  centred 2.58 m / 0.54 m) and **HONDA** (0.38 m, centred 3.20 m / 0.58 m) — both had been
  cut short where the old shoulder ended. T-cam housing and airbox 'ears' as in the table.
* **Engine-cover livery.** Orange above a level line at 0.758 m — the photo's orange ends at
  0.75–0.76 m all along — with the red charging bull (head low at 2.10 m, back along the top,
  tail at 3.08 m) outlined and streaked in yellow; the top deck is orange to 3.0 m, navy over the
  exit. (The previous bull sat mostly ahead of the airbox and was barely visible.)
* **Materials.** The wings read satin navy-black on every photo, not glossy bare carbon
  (`#161a2a`, roughness 0.55, clear coat 0.35); the floor plate, fences and bib are near-black and
  the floor body darker, so the floor no longer shows as a light grey sheet from above; the halo
  is darker (`#141519`).

Cost: the car stays at **131 draw calls and 53 materials**; triangles 101,918 → 106,782
(+4.8 %, mostly the denser front-wing stations). The T-cam lens keeps its measured position.

## Validation views

| | |
|---|---|
| Side ![side](img/rb20-side.webp) | Front ![front](img/rb20-front.webp) |
| Top ![top](img/rb20-top.webp) | Rear three-quarter ![rear](img/rb20-rear34.webp) |
| Front three-quarter ![f34](img/rb20-front34.webp) | Onboard (T-cam, model only) ![tcam](img/rb20-tcam-model.webp) |

**Full lock (23°).** Top view with the front wheels at full Monaco lock: the inner tyre keeps
clear of the nose, the front wing endplate and the chassis; wishbones, track rod, pull-rod and the
wheel-wake winglets follow the upright.

![full lock](img/rb20-full-lock-top.webp)

**Front wing from the T-cam.** From the default camera the front wing is mostly hidden by the
nose and the front tyres: only the red trailing edges of the two upper flaps show beside the
nose, roughly 3.3 m ahead and 12° below the horizon. Mobile quality settings never simplify the
halo, nose, front tyres, wheel-wake winglets, mirrors or front suspension (everything visible
above the halo); reductions apply to scenery, fences, shadows and resolution.

## Cross-sections that matter from the onboard view

* **Nose:** 12 × 9 cm rounded tip at 0.215 m, widening to 0.40 m and 0.30 m tall at the front
  axle, flat underside, top rising to 0.505 m.
* **Front wing:** inverted cambered profiles with thick leading edges (8–10 % thickness) and
  thin trailing edges (0.6 % finite TE); flap gaps of 1–2 cm; tips curl up into the endplates.
* **Suspension:** aerofoil-section links (chord 35–80 mm, thickness 16–30 mm) between chassis
  pick-ups and ball joints inside the rim; one instanced mesh, updated every frame.
* **Halo** (`js/halo.js`, rebuilt from 2024 photos): the titanium structure under a
  satin-black fairing. The hoop has a **rounded D section, ~74 × 56 mm** over the front — fully
  rounded outboard, flatter on the inboard face where the small markings are printed — growing
  to ~90 × 66 mm on the rear legs, which flare (~136 × 96 mm) where they enter the bodywork at
  the cockpit shoulders; no separate mounting pads. The **centre pillar** is a swept blade (lens
  section, chord along the flow, 84–86 mm chord, 34–54 mm thick) rising from a long fillet on
  the chassis ahead of the cockpit into the front of the hoop. Material: satin black (base
  colour #101115, roughness 0.46, clear coat 0.55 / 0.26) - in photos the 2024 halo fairing
  reads as satin black rather than as visible weave.

  **Markings** (white unless stated), placed from 2024 photos (see *References* below):
  "◇ Sui" on top of each arm, ~0.32 m from the front along the hoop (right arm reads forward,
  left arm rearward; both read left-to-right for a viewer in front of the car); on the inner
  face of the left arm, reading forward: @REDBULLRACING (rear), BYBIT, ORACLE (front corner);
  on the inner face of the right arm, reading rearward: ZOOM, @REDBULLRACING; a TAG Heuer
  shield on the driver-facing side of the hoop front, either side of the pillar. A word beside
  the right-hand shield is unreadable in every reference and was left out (no guessed
  sponsors, no repeated logos to fill space). The markings are a second skin generated from
  the hoop's own surface parameterisation (arc length × angle round the section), offset
  0.6 mm along the surface normal, in one 4,600 px/m mipmapped atlas: they follow the curvature
  exactly, cannot come out mirrored, and stay attached from every camera.

  ![Halo markings from the front: Sui on both arms, ORACLE on the chassis top](img/rb20-halo-markings.webp)
* **Tyres** (18-inch, `tyreGeometry`): flat running surface with a 1.5 mm crown, 26 mm
  shoulder radius, sidewall flaring out of the rim flange and bulging ~8 mm past the tread
  width. 2024 Pirelli sidewall art (soft compound, red): "P ZERO" and "PIRELLI" arched round the
  upper sidewall between two thick compound-colour arcs, reading clockwise from each side with
  the letters' tops towards the tread. Roughness map: scrubbed tread 0.93, satin sidewall 0.74;
  tread graining. The lettering cross-fades to a circumferentially averaged copy with wheel
  speed (fully smeared from ~65 km/h), so it blurs into rings instead of strobing.

  ![Front tyre](img/rb20-tyre.webp)

## Livery and materials

Each material class answers sunlight differently (and the outdoor / tunnel environment maps in
`js/envmap.js` give them something real to reflect): **satin navy paint** (#16213f, roughness
0.52, broad soft sheen; sampled sun-lit sidepod in the Austria photo ≈ sRGB 33/32/30, the model
renders ≈ L* 11), **exposed carbon** (suspension, floor and diffuser details: dark
weave under a hard clear coat, roughness 0.40 + clear coat 1.0 / 0.07 → sharp sky reflections;
the weave normal is subtle, 0.16, so it reads as carbon at driving distance without a busy
pattern), a **matte carbon floor** (roughness 0.80), the **satin-black halo**, **rubber**
(roughness map, no sheen except at grazing angles) and **metal** (titanium 0.95 metalness,
black-anodised wheel nut). Since v1.12 the wing elements are satin navy-black paint rather than
glossy carbon (see the photo pass above). Livery: yellow nose with an orange tip and the red
bull; the airbox / engine-cover orange field above the level shoulder crease (0.758 m) with the
red charging bull outlined in yellow; the navy side panel below carries the red "Red Bull"
wordmark and HONDA; the sidepod undercut is a dark recess. The driver's helmet is a generic
design.

**Sponsor wordmarks** are conformal decals (`js/decals.js`): each artwork is drawn at
1,400–3,600 px/m, packed into one shared 4,096 px atlas, projected onto the body triangles it
covers (filtered by surface normal, clipped exactly to the decal rectangle), offset 0.7 mm with
polygon offset, and merged per car part (one draw call per part; a decal breaks away with its
part). Positions were measured on 2024 photos - the side view overlaid with the model rendered
in the same telephoto perspective, and the front close-ups: ORACLE (1.06 m long) across the
sidepod with SIEMENS under its rear, Bybit on the chassis side ahead of the sidepod, ROKT on the
cockpit side under the halo leg, the red Red Bull wordmark on the navy engine-cover side, HONDA
behind it, Rauch (orange-yellow oval) low on the chassis side; on the chassis top, read from
the front: ORACLE ahead of the halo pillar, the TAG Heuer badge, the red car number 1, and the
nose stack VISA / CDW / zoom / ARCTIC WOLF / PIRELLI / infinitum / Mobil 1; on the carbon front
wing "Red" (right half) and "Bull" (left) in red with Bybit on the flaps; a large Bybit on the
rear-wing flap. They are text approximations in a similar weight and proportion, not the real
logo artwork.

## Cockpit: steering wheel, hands and arms (`js/cockpit.js`)

* **Wheel:** 270 × 160 mm carbon body (extruded outline with rounded grips) on a 4.4 : 1
  steering ratio — 23° road-wheel lock = ±101° at the wheel. Suede-wrapped grips, 82 × 46 mm
  digital display (gear, speed, rpm bar, ERS state of charge, brake bias / LOCK) redrawn at
  ~15 Hz only when something visible changes, 15 shift LEDs (green 9,600 rpm → red → blue at the
  shift point, all blue flashing on the limiter) and 6 side LEDs (amber while a tyre locks or
  spins, white in neutral), 12 labelled buttons with alloy rims, 5 knurled rotaries with printed
  scales (STRAT, DIFF, BMIG, EB, MODE), thumb wheels, upshift / downshift and clutch paddles,
  quick-release hub. Static parts are merged per material (one draw call each).
* **Hands:** gloves modelled round the grips (palm shell, four fingers and thumb as capped
  tubes, cuff with a red strap), knit glove texture with stitched seams. The grip, the palm and
  the fingers are all built from one grip-surface function (elliptical section, toed in, with
  moulded grooves under the fingers), so the fingers lie on the grip: measured gap between the
  glove and the grip surface median 8 mm (finger centrelines) / 5th percentile 0.4 mm, no
  penetration beyond 1.5 mm. They are children of the wheel, so they turn with it exactly.
* **Shift LEDs:** smoked dark lenses when off; lit LEDs get an additive glow halo, so they stay
  readable in direct sun as on onboard footage.
* **Arms:** upper arm 0.28 m, forearm 0.26 m, two-bone IK every frame from the shoulders (just
  ahead of the helmet) to each wrist, elbows biased outward-down; the reach stays within the
  arm length over the full ±101°, so the hands never detach or stretch.
* **Direction:** steering right turns the wheel clockwise as seen by the driver, the front
  wheels right and the car right (checked by the acceptance test).

  ![Steering wheel](img/cockpit-wheel.webp)

## Driver's eye and cockpit camera

The 2024 side photos (Austria) put the top of the driver's helmet level with the halo arm, so
the helmet top is at 0.852 m and the **eye at 0.756 m**, 1.47 m behind the front axle (shoulders,
headrest and arm pivots follow). The cockpit camera has a helmet-camera field of view (80°
vertical in 16:9, ~112° across): the halo crossbar runs across the top of the frame with its
markings, the pillar sits in the middle ahead of the nose, both front tyres show beside the
nose, the steering wheel with its LEDs and display fills the bottom, and **both mirrors sit at
the frame edges**. In the cockpit view the HUD panel moves to the top centre (smaller), because
the wheel's own display shows gear and speed. (No onboard video could be fetched in this
environment; the relationships were checked against the photos.)

![Cockpit view in the sun](img/cockpit-sun.webp)

## Mirrors (`js/carmodel.js`, `js/mirrors.js`)

* Reflective surface **200 × 50 mm** (the 2023-onwards minimum width), glass centre 0.515 m
  from the centre line, 0.668 m high, **1.13 m behind the front axle** (2024 side photo: the
  housing spans ~1.02–1.16 m, just ahead of the sidepod inlet's overbite).
* Aimed as a driver sets it: from the eye, the centre of the glass looks back 4° outboard and
  1.5° up - a sliver of the car's flank on the inboard edge, the track behind above the rear
  tyre. The glass is slightly convex (field widened ×1.55 horizontally, ×1.30 vertically about
  its centre) and reflects ~80 % neutrally (no tint).
* Housing lofted from rounded-rectangle sections (≈ 220 × 70 mm, 82 mm deep); two **blade**
  stays (46 × 9 mm and 26 × 7 mm sections) from the chassis shoulder end inside the housing
  ahead of the glass plane, so nothing crosses the line of sight to the glass.
* Reflection: real-time planar reflector per glass (generalised off-axis projection through the
  glass rectangle, near plane on the glass, far plane 320 m), half-float render target 384 × 96
  (High), 256 × 64 (Medium), 160 × 40 (Low) - 8-bit sRGB where the GPU cannot render to half
  float - the two glasses refreshed on alternate frames, skipped when off-screen or seen from
  behind, no shadow-map update in the mirror pass, and the driver, steering wheel and arms
  (render layer 1, never visible in the mirrors) skipped.

  ![Right mirror seen from the driver's eye: own rear tyre outboard, bodywork inboard](img/mirror-right.webp)

## References (2024 photos used for this pass)

Measured on these Wikimedia Commons photos (CC BY-SA 4.0; not redistributed here). No
photos from the 2024 Monaco Grand Prix itself were available to this environment; the halo
fairing, its markings, the tyres and the livery were the same across these 2024 races, while
the Monaco high-downforce rear wing follows the earlier dimension sheet.

* Front close-up, halo and chassis-top markings: "FIA F1 Austria 2024 Nr. 1 Verstappen (misc)",
  Lukas Raich - https://commons.wikimedia.org/wiki/File:FIA_F1_Austria_2024_Nr._1_Verstappen_(misc).jpg
* Side view: halo arms, eye height, sidepod, livery and decal positions, tyres: "FIA F1 Austria
  2024 Nr. 1 Verstappen (side)", Lukas Raich - https://commons.wikimedia.org/wiki/File:FIA_F1_Austria_2024_Nr._1_Verstappen_(side).jpg
* Halo inner faces from above: "BelgianGP24-MaxVerstappen-1 (cropped)", Thekuner -
  https://commons.wikimedia.org/wiki/File:BelgianGP24-MaxVerstappen-1_(cropped).jpg
* Halo top (Sui) and front: "Max Verstappen in the RB20" (Suzuka), Cineyas -
  https://commons.wikimedia.org/wiki/File:Max_Verstappen_in_the_RB20.jpg
* Garage front view (nose, front wing): "2024-08-25 … Großer Preis der Niederlande 2024 STP 3630",
  Steffen Prößdorf - https://commons.wikimedia.org/wiki/File:2024-08-25_Motorsport,_Formel_1,_Gro%C3%9Fer_Preis_der_Niederlande_2024_STP_3630_by_Stepro.jpg
* On-track front views (front wing elements and endplates, nose width, T-bar): "… STP 3925" and
  "… STP 3952", Steffen Prößdorf - https://commons.wikimedia.org/wiki/File:2024-08-25_Motorsport,_Formel_1,_Gro%C3%9Fer_Preis_der_Niederlande_2024_STP_3925_by_Stepro.jpg ,
  https://commons.wikimedia.org/wiki/File:2024-08-25_Motorsport,_Formel_1,_Gro%C3%9Fer_Preis_der_Niederlande_2024_STP_3952_by_Stepro.jpg
* Front three-quarter (engine-cover livery, floor, wing finish): "… STP 3804", Steffen Prößdorf -
  https://commons.wikimedia.org/wiki/File:2024-08-25_Motorsport,_Formel_1,_Gro%C3%9Fer_Preis_der_Niederlande_2024_STP_3804_by_Stepro.jpg
