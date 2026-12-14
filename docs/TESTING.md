# Testing report

## 2026 car pass: the RB20 against 2024 photos (v1.12.0)

Same environment (Chromium, software WebGL; **no phone, no GPU**). The model was compared with
2024 photos in the same camera. For the Austria side photo, the render is aligned on the two
wheel centres and heights are read with a ruler projected at each panel's depth. For the
Zandvoort front and three-quarter photos, the views were matched by eye. What changed, and the
measured values, are in [CAR_DIMENSIONS.md](CAR_DIMENSIONS.md#2024-photo-pass-2-v112-front-wing-nose-engine-cover-livery):

* front wing;
* nose;
* the engine-cover hump and its crease;
* the T-cam block and the airbox 'ears';
* the engine-cover livery;
* the wing and floor finishes.

**Checks on the result:**

| Check | Result |
|---|---|
| Wordmarks | Red Bull and HONDA are now whole and the photo's size. Before, both were cut short where the old shoulder ended (raycast along the side: the surface stepped from 0.28 to 0.15 m in at 2.7 m behind the axle) |
| Engine-cover outline | Within ~2 cm of the photo's orange outline from the airbox to 3.2 m behind the axle. It had been up to 12 cm low |
| Car cost | **131 draw calls and 53 materials, unchanged**. Triangles 101,918 → 106,782 (+4.8 %) |
| Materials (`tools/material-check.mjs`) | All distinguishable in sun, shade and the tunnel. The first darker halo, with less clear coat, failed against the tyres in shade (ΔE 2.2): it went back to its full clear-coat sheen on the darker base (ΔE 3.5 in shade, 14.1 in sun, 10.0 in the tunnel) |
| Decal shimmer | Passes in sun, shade and the tunnel, unchanged (game 0.0231 / 0.0493 / 0.0292 / 0.0160) |
| Smoke test (iPhone) | Ready in 9.2 s, driving, no console errors |
| Hitch test (`tools/hitch-test.mjs`: Drive tap, Portier → through the tunnel, Restart, menu, Drive again; cockpit and chase cameras) | **0 shader programs compiled** after loading in either camera (94 programs at the start and the end, as before). Worst frames, cockpit: 34.9 ms on the Drive tap (a single frame; p95 10.5 ms, and earlier runs of the same tap ranged 11–30 ms), 15.9 ms round the lap and at the tunnel entry, 10.7 ms at the exit. Chase: 14.5 ms on the Drive tap, 14.9 ms round the lap, 13.3 ms at the tunnel entry |
| T-cam | Lens position unchanged (1.885 m / 0.985 m). The housing is hidden in that view, as before |

## 2026 polish 4: track limits as in F1, the test driver's lap, the HUD on every phone (v1.11.0)

Same environment (Chromium emulating phones and tablets, software WebGL; **no phone, no GPU**).

**Track limits as in F1** (`tools/track-limits-test.mjs`, new). A lap is now invalid only when
all four wheels are beyond the track edge at once, as in the F1 rules. Before, fewer wheels were
enough. The car was placed across the kerbs at the chicanes with 2, 3 and 4 wheels off
(126 placements: 46 / 20 / 60):

* the lap is invalid exactly in the 60 placements with all four wheels off;
* 30 placements that are valid now were invalid under the old rule;
* all four wheels off for a moment between two frames still counts (one frame had 4 wheels off
  during it and 3 at its end);
* going straight on at the Nouvelle Chicane is still a corner cut;
* the test driver's laps stay valid (at most one wheel off at a time in a cut zone).

**The test driver's lap** (`js/refdriver.js`, 115 KB, made by `tools/make-reference.mjs`, new).
Before a player has a lap of their own, the ghost, the live delta and the new **TARGET** row in
the times panel use the test driver's laps:

* a lap from the grid: 1:21.045, crossing the line at 79 km/h;
* a flying lap: 1:19.796, crossing the line at 205 km/h.

A player's lap that crosses the line faster than 142 km/h (halfway between the two) is compared
with the flying lap; slower laps are compared with the grid lap, which loses 1.25 s in the first
300 m. The menu shows "Test driver 1:21.045" ("Test pilotu 1:21.045") until the player's own best
replaces it. A damaged or mismatched file is refused, and the game then runs without a reference,
as before (timing test).

**The HUD on every phone** (`tools/hud-layout-test.mjs`, new). The test covers 18 phones and
tablets in landscape, with the safe areas of the real devices, the three camera views and both
languages. The HUD is filled with its widest content: the longest lap label, a sector split in
the delta box, the two longest messages and the camera's name. Then every box is checked against
every other box and against the touch controls. No two may overlap, none may leave the screen,
and no label may be wider than its box. The first survey found seven problems:

| Problem | Fix |
|---|---|
| Cockpit view, screens up to 852 px wide: the delta box under the top speed panel | The delta stays beside the lap time when its widest text fits left of the panel, else it moves under the timing tower |
| 568 px: the camera's name under the panel | At the top the panel is scaled (0.50–0.74) to clear the timing tower and the camera's name |
| The Turkish "· GEÇERSİZ" lap label widened the times panel into the messages | The lap label no longer widens the panel |
| Long Turkish messages ran over the map at 780–896 px | Messages wrap |
| Chase and T-cam, up to 932 px wide: the bottom speed panel over the steering pad | The panel stays at the bottom only if it fits between the steering pad and the pedals at 80 % of its size or more, else it goes to the top |
| 720 px: the English THROTTLE label clipped in its pedal | The pedal labels scale with the pedal's width |
| The new TARGET label too wide for the 40 px label column | Label column 52 px |

The layout is measured again after a resize, a rotation, the fonts loading or a camera change.
Now 126 / 126 pass. A screenshot of each phone's cockpit view (Turkish) is kept by the test.

**Soak** (new): the test driver lapped for 17.8 min (6 laps, with pauses and a Quick Restart
mixed in). After each lap the heap was measured after a full garbage collection, along with
three.js's live GPU resources, the DOM size and the scene's object count:

* the heap stayed at 202.2 MB from the first lap to the sixth;
* geometries (480), textures (57), shader programs (95) and scene objects (543) did not change;
* the DOM grew by 24 nodes, which is the pause screen's lap list (it shows the last 6 laps).

No errors.

**Interface random walk** (400 actions, a new seed):

| State | Visits |
|---|---|
| Driving | 206 |
| Paused | 158 |
| Menu | 17 |
| Settings over the pause screen | 14 |
| Crashed | 5 |

No errors, never stuck, still driving at the end.

**Regression** (this build):

| Check | Result |
|---|---|
| Acceptance checks | 48 / 48 |
| Language and touch | 98 / 98 |
| HUD layout | 126 / 126 (new) |
| Track limits | 5 / 5 (new) |
| Test driver's reference (menu line, TARGET row, ghost, delta, language switch) | 26 / 26 (new) |
| Track map | 10 / 10 |
| Keyboard | 15 / 15 |
| Timing | 51 / 51 (new: the test driver's file, the TARGET row, the line-speed split) |
| Offline | 8 / 8 (the test driver's file cached) |
| Braking / traction | 9 / 9 |
| Straight line | passes |
| Lap check at racing speed | 12 / 12 (both mirrors live) |
| Materials | all distinguishable |
| Tunnel exposure | 2.38 inside; exit settles to 1.01 |
| Decal shimmer | passes in sun, shade and the tunnel |
| Circuit inspection | passes on High, Medium and Low |

## 2026 polish 3: track map, On-screen settings, Settings on every phone (v1.10.0)

Same environment (Chromium emulating phones and tablets, software WebGL; **no phone, no GPU**).

**Track map** (new, top right under the camera and pause buttons, on by default). The circuit is
drawn as on TV (turned 42°), with the start / finish line in red and the two sector lines.
Markers show the car (yellow) and the ghost (blue).

* Drawing: one SVG path, drawn once, simplified to within 0.8 m of the centre line and closed at
  the line.
* Markers: composited layers moved with a transform only (no layout, no repaint), written only
  when a marker moves by a quarter of a pixel.
* Accuracy (`tools/map-test.mjs`, new): the car was placed every 97 m round the lap and its marker
  compared with the drawn road at that point, through the SVG's own screen transform. Worst error
  0.16 px over 35 points.
* Ghost marker: none without a reference lap; on the next lap once the test driver has lapped.
* The setting is kept across a reload. With the map off, the messages move back to the right.
* Placement: clear of the mirrors in the cockpit. The gap to the right mirror is 52 px on the
  16 Pro Max, 47 px on the Pro Max, 31 px on the iPhone 15 and 23 px on the SE. The messages keep
  to its left, 10 px clear.

**Settings → On screen** (new): the ghost car, the racing line, the track map and the FPS counter
in one row of chips (lit = on). It replaces the separate rows, and each chip toggles on the first
tap without touching the others (English and Turkish). **Clear best lap** now asks for a second
tap within 3 s ("Tap again to clear"). A single tap disarms after 3 s with the record kept. The
label stays on one line in both states and both languages, on every phone below.

**Settings fit every landscape phone and the iPad, with no scrolling, in both languages.** v1.9
still scrolled on the shortest wide screens. Two layouts for short landscape screens (740 px and
wider by 380 px or less tall; narrower by 340 px or less) close the gap.

| Screen | v1.9 | v1.10 (visible / total, px) |
|---|---|---|
| 16 Pro Max, Pro Max, iPhone 15 Pro, iPhone 11 | fit | 356 / 356 |
| iPhone X / 11 Pro (812 × 375) | scrolled by 9 px | 292 / 292 |
| iPhone 12 mini (780 × 360) | scrolled by 24 px; Graphics row 5 px (EN) / 15 px (TR) past its column | 292 / 292; every segmented row inside its column |
| iPhone SE (667 × 375) | fit | 342 / 342 |
| first iPhone SE (568 × 320) | scrolled by 50 px | 282 / 282 |
| iPad (1180 × 820) | fit | 604 / 604 |

**Camera label**: the camera's name now flashes in the button row, beside the camera button (the
track map took its old place). In the cockpit on the SE it stays 17 px clear of the speed panel.

**Tablets and wide phones** (screenshots of the menu, the HUD in all three views and the pause
screen): iPad 1180 × 820, iPad mini 1133 × 744, Galaxy 740 × 360, Fold 882 × 344. No HUD item
overlaps another, and the panels are centred.

**Interface random walk** (400 actions, a new seed):

| State | Visits |
|---|---|
| Driving | 187 |
| Paused | 113 |
| Menu | 46 |
| Settings over the menu | 22 |
| Settings over the pause screen | 18 |
| Crashed | 14 |

No errors, never stuck, still driving at the end.

**Regression** (this build):

| Check | Result |
|---|---|
| Acceptance checks | 48 / 48 |
| Language and touch | 98 / 98 (new: the On-screen chips, Clear best lap's confirmation, the map clear of the HUD) |
| Track map | 9 / 9 (new) |
| Keyboard | 15 / 15 |
| Timing | 33 / 33 |
| Offline | 7 / 7 (the new module cached) |
| Braking / traction | 9 / 9 |
| Straight line | passes |
| Lap check at racing speed | 12 / 12 (both mirrors live) |
| Materials | all distinguishable |
| Tunnel exposure | 2.40 inside; exit settles to 1.01 |
| Decal shimmer | passes in sun, shade and the tunnel |
| Circuit inspection | passes on High, Medium and Low |
| Hitch test (Drive tap, Portier → through the tunnel, Restart, menu, Drive again) | **0 shader programs compiled** after loading (94 programs, as before); worst frame 14.3 ms on the Drive tap, 13 ms through the tunnel |

## 2026 polish 2: exact lap times, offline play, sectors, ghost car, racing line (v1.9.0)

Same environment as below (Chromium emulating iPhones, software WebGL; **no phone, no GPU**).
This pass measured what the earlier ones took on trust. Lap timing was checked against laps of
known length driven at known speeds, at fixed and irregular frame rates (`tools/timing-test.mjs`,
new, runs in Node). The service worker was checked with the network cut (`tools/offline-test.mjs`,
new). The frame loop was watched under every panel. A random walk went through the whole
interface: 400 actions (taps on every visible button, steering swipes, pedals, keys, resizes,
page hides, forced crashes, bursts of driving), looking for errors and stuck states.

| Problem found | How it showed | Fix | Check after the fix |
|---|---|---|---|
| **Lap times depended on the frame rate** | the lap ran from the first frame after the line to the first frame after the line a lap later, so a time could be off by up to one frame either way. Laps of known length at known speeds were off by up to 6.6 ms at 120 fps, 12.4 ms at 60, 24.1 ms at 30, 29.9 ms at 24, and 17.7 ms at an irregular 15–120 fps. The same lap could be beaten by an identical lap on a faster phone | the time the car reached the line is interpolated within the frame (from its positions at the frame's start and end), at both ends of every lap and at the sector lines | the same laps timed exactly (error 0.0000 ms) at every rate; sector times too |
| **No offline play on the first visit, nor after an update** | at install the service worker cached the page and the engine. The 42 game modules were only cached when a *later* visit fetched them through the worker (on the first visit they load before the worker takes control), and every update deleted the old cache and started again from 6 files. With the network cut after a first visit, the game did not start | every file of the game is cached when the worker installs, as fresh copies (bypassing the browser's HTTP cache, which may still hold the previous version); a test checks the list against `js/` | `tools/offline-test.mjs`: 42 modules listed, 51 files, 52 cache entries after the first visit. Network cut: the game loads, a lap is driven and saved (86.200 s), no errors. The previous worker fails the same test (6 entries; the game does not load) |
| **The GPU kept drawing the scene behind the pause screen and behind Settings over the menu** | every frame was rendered (the menu's cinematic kept driving under Settings): battery and heat for a still picture | while paused, or with Settings open over the menu, the frame is redrawn about once a second (the last frame stays on screen), and at once after a resize, a return to the page or a graphics change. The cinematic holds still under Settings. These cheap frames are kept out of the adaptive-quality measurements | paused for 3 s: 3 renders in 153 frames. Settings over the menu: 3 renders in 150 frames, cinematic still. Resize, page return and a graphics change redraw at once (the new tier applied). Resume and Back render every frame again; no errors |
| **Sector splits off in a slow corner** (found while testing the new sectors, fixed before release) | the split at a sector line was read off the reference lap's 10 m time trace. At the S1 line (on the approach to Mirabeau Haute, 63 km/h) that was 15–17 ms off on the test driver's laps. Enough to show a sector as green (faster than the reference) when it was 4 ms slower | the reference lap's exact times at the sector lines are kept with it (and saved with the best lap). The live delta's time trace has a point every 2.5 m instead of every 10 m; a best lap saved by v1.8 is resampled and stays the reference | test driver at 60 and 30 fps: every split exact (error 0.0000 ms), every rating right. The live-delta reference is off by 5.6 ms at the 99th percentile instead of 21.7 ms, and by 18 ms at worst (in the hairpin) instead of 56 ms |
| A new best lap without a time trace kept the previous best lap as the delta reference | — | the reference follows the best lap (the last traced lap stands in) | — |
| **F (Flying Lap) under Settings started driving with Settings still open** (found by the random walk, fixed before release) | with Settings open over the pause screen, the F key restarted the lap: the car drove off under the Settings panel, controls live. C changed the camera under Settings too (its camera row did not follow), and a key held down repeated: P flipped pause on and off, C cycled the cameras | Settings is modal for the keyboard: Escape and P close it (back to the menu or the pause screen), F, R and C wait until it is closed. A held key acts once. Done, Escape, Resume and the restarts close Settings through one function, which also drops the focus of a slider (Chromium does that by itself; not every browser may) | `tools/keys-test.mjs` (new): 15 / 15, against 2 failures and a stuck Settings panel on the build before the fix. The random walk, run again with the same seed: see below |
| The Turkish Graphics row ran off the Settings card on the iPhone 15 (852 px wide) | "DÜŞÜK" cut by the card's edge | "Otomatik" is now "Oto" | fits on the iPhone 15, 11, Pro Max, 16 Pro Max, SE and iPad (still as in v1.8 on the 12 mini, see Settings below) |

**Sectors** (new). The lap has three sectors: lines on the approach to Mirabeau Haute (1,292 m)
and after the Nouvelle Chicane (2,341 m). Each sector lights up under the lap time as it is
completed:

* purple: the best ever in that sector;
* green: faster than the reference lap there;
* yellow: slower;
* struck through: the lap is invalid.

The delta box holds the split for 2.5 s at each sector line and at the line. The best sectors of
valid laps are saved, and the menu shows their sum as the ideal lap.

In Node, laps chosen to produce each rating gave:

* ratings purple-purple-purple, then yellow-purple-purple, then green-yellow-yellow;
* an invalid lap rated purple-purple-invalid, and none of its sectors stored;
* an ideal lap of 64.732 s against a best lap of 67.013 s, stored, read back and cleared with the
  best lap.

In the game, the test driver lapped with the HUD logged at every split:

* lap 1: 28.131 / 30.287 / 27.782 s, all purple;
* lap 2: S1 27.090 s, purple, split −1.041 s; S2 30.314 s, yellow (27 ms slower than lap 1's),
  split −1.014 s; S3 27.786 s, yellow, −1.009 s at the line;
* lap 3: S1 27.101 s, yellow, +0.010 s.

Every split equals the difference of the sector times, and the bar and the colours match. The
menu then reads "Personal best 1:25.190" and "Ideal lap (best sectors) 1:25.159"
(27.090 + 30.287 + 27.782). That line fits on one line on the iPhone 15 and the SE, in English
and in Turkish.

**Ghost car** (new). The ghost replays the reference lap (the lap the delta compares against) at
20 poses per second of lap time. It is saved with the best lap (55 KB).

* Shape: the game's own car, merged and vertex-clustered at 2 cm (44,109 triangles).
* Drawing: two passes, a depth pass and then a rim-lit translucent shell, so only its outside
  shows. It is drawn in the driver's view only (not in the mirrors, reflections or shadows) and
  fades out within a few metres of the car or the camera.
* Accuracy: when the same lap is driven again, the ghost sits a median 0.15 m (4 ms) from the
  car, and within 0.07 m sideways at the 95th percentile.
* Cost: +1.6 % frame time on the Low tier (127.2 vs 125.2 ms per software-rendered frame); no
  program compiled when it appears (both are compiled under the loading screen).

**Racing line** (new, off by default). The test driver's line is drawn on the road as chevrons
over a faint base stripe:

* green under power, amber at the cornering limit, red under braking;
* a mipmapped coverage texture keeps it visible from the cockpit far down the road without
  shimmer;
* 6,676 vertices in one draw, seamless at the line;
* no program compiled when it is switched on.

**Session laps on the pause screen** (new). The pause screen lists this session's laps, newest
first. The session runs from Drive in the menu, and Quick Restart keeps it. Each row shows:

* the lap time: purple when it set a new personal best, struck through when the lap was invalid;
* each sector's colour;
* the gap to the session's fastest lap.

The list sits beside the buttons on every landscape phone. With six laps (one of them invalid) it
fits with nothing clipped and no wrapped button, in English and in Turkish:

| Phone | Card (px) |
|---|---|
| iPhone Pro Max | 848 × 277 |
| iPhone 15 | 768 × 277 |
| iPhone SE | 615 × 233 |

**Flying Lap** (new, on the pause and crash screens). The repaired car is placed on the racing
line 120 m before the line, past the last corner, at the test driver's speed there (90 km/h).
The next timed lap then starts at racing speed instead of from a standing start, which saves the
~85 s of driving otherwise needed to reach a flying lap after a restart.

* In Node, from 250, 200, 150 or 120 m before the line, the test driver crossed the line at
  194 km/h and lapped in 85.135–85.139 s (its flying laps from the grid: 85.13 s).
* With a whole second on no pedals first, it still crossed the line at 192 km/h.
* Quick Restart stays the standing start from the grid.

**Settings**: two new rows (Ghost car, Racing line), and the language switch moved beside the
title. On these phones everything fits with no scrolling and no clipped button text, in English
and in Turkish:

| Phone | Visible / total (px) |
|---|---|
| iPhone Pro Max | 356 / 356 |
| iPhone 15 | 356 / 356 |
| iPhone SE | 342 / 342 |

Still as in v1.8 on the shortest wide screens: Settings scrolls on the iPhone X / 11 Pro
(812 × 375, by 9 px), the 12 mini (780 × 360, by 24 px) and the first SE (568 × 320, by 50 px),
and on the 12 mini the Graphics row runs 5 px (English) or 15 px (Turkish) past its column.

**HUD messages and the split box**: the widest split ("S2  +10.5") together with every message,
on three phones in both languages. Nothing overlaps the tower, the buttons or the camera label.

**Interface random walk** (one-off probe): 400 actions. On the release candidate it found one
stuck state, at action 340: F pressed with Settings open over the pause screen started driving
under Settings (fixed above). The same walk (same seed) on the fixed build visited:

| State | Visits |
|---|---|
| Driving | 174 |
| Paused | 124 |
| Menu | 41 |
| Settings over the menu | 28 |
| Settings over the pause screen | 19 |
| Crashed | 14 |

No errors, never stuck, still driving at the end.

**Regression** (this build):

| Check | Result |
|---|---|
| Acceptance checks | 48 / 48 (new: the three sectors, Flying Lap) |
| Language and touch | 98 / 98 (new: the session's laps on the pause screen, Flying Lap from the pause and crash screens) |
| Timing | 34 / 34 |
| Offline | 7 / 7 |
| Keyboard | 15 / 15 (new) |
| Braking / traction | 9 / 9 |
| Straight line | passes |
| Lap check at racing speed | 12 / 12 (both mirrors live) |
| Materials | all distinguishable |
| Tunnel exposure | 2.40 inside; exit settles to 1.01 |
| Decal shimmer | passes in sun, shade and the tunnel |
| Circuit inspection | passes on High, Medium and Low |
| Hitch test (Drive tap, Portier → through the tunnel, Restart, menu, Drive again) | **0 shader programs compiled** after loading; worst frame 10 ms through the tunnel, 18.1 ms on the Drive tap |

## 2026 polish: problems found and fixed, live delta to the best lap (v1.8.0)

Same environment as below (Chromium emulating iPhones, software WebGL; **no phone, no GPU**).
The game was audited the way a player meets it - menus and the cinematic shots, five laps in a
row, every camera round the lap, Settings and the HUD on three phone sizes in both languages -
and its failure paths were forced on purpose (an exception inside a frame, a lost WebGL context,
a failed load). New one-off probes for each are listed with their results.

| Problem found | How it showed | Fix | Check after the fix |
|---|---|---|---|
| **One exception stopped the game for good** | an error anywhere in a frame (simulation, audio, HUD) ended the animation loop: the picture froze with no message (found when a probe set an invalid menu shot) | the next frame is requested before the frame's work; one bad frame passes (logged), a fault that persists for 30 frames is shown on screen while the loop keeps running | error injected into one frame: the simulation carries on, no banner; a persistent fault: banner shown, loop still running (40 frames later), Pause still works, 0 uncaught errors |
| **Building shadows vanished after a lost WebGL context** (iOS can drop it in the background) | three.js re-uploads textures and geometry by itself, but what was *rendered* once on the GPU stayed empty: the static sun-shadow map (every building's shadow), the prefiltered sky; and the shaders recompiled while driving. Forced loss + restore: 29 % of the pixels changed, 76 programs after the restore | driving pauses on the loss; on the restore the sun shadow is re-baked, the sky and tunnel reflections re-filtered, the reflection cube and the mirrors re-primed and the shader warm-up runs again, under the pause screen | after loss + restore the image matches the one before (mean difference 0.28 / 255, 99th percentile 3, 0.15 % of pixels > 8), 91 programs as at load, game paused on the loss |
| **Settings did not fit a landscape phone** | the panel scrolled: 402 of its 631 px visible on an iPhone 15 | two columns (sliders \| choices) on landscape phones; on the iPhone SE each label sits above its control | whole panel visible, no clipped text: Pro Max 932 × 430 (338 / 338 px), iPhone 15 852 × 393 (338 / 338), SE 667 × 375 (343 / 343) |
| **HUD messages covered the timing tower** on small phones (Turkish, iPhone SE: "Tur geçersiz — viraj kesildi." over the lap time) | messages were centred on the screen | messages sit in the band between the timing tower and the buttons; on narrow screens they use a smaller size and wrap | 12 messages × 2 languages × 3 phones: none overlaps the tower, the buttons or the camera label (widest 532 px of 932) |
| Clearing the best lap kept its delta reference | - | cleared together | - |

**Live delta to the best lap** (new): every lap records the time it reaches 335 points evenly
spaced round the lap (~10 m apart, the last one on the line, interpolated within the frame); the
best lap's record is saved with it (2.3 KB) and the HUD shows the gap at the car's position,
green ahead (−) or red behind (+), from the second timed lap (or the first, once a best lap with
a record exists; the last completed lap stands in for a best lap saved by an older version).
Checked with the test driver over three laps and after a reload: no delta on lap 1 (no
reference), **−1.022 s** shown just before the line on lap 2 against an actual **−1.017 s**;
after the reload **+0.980 s** at the line against **+0.983 s**; no errors.

**Five laps in a row** by the test driver without rendering: 86.25 → 85.20 / 85.18 / 85.21 s, the
right personal-best messages, no damage, no errors, JS heap steady (222 → 203 MB, peak 242 MB).
**Menu and cameras**: the three cinematic shots and the chase camera at the hairpin, La Rascasse,
Portier, Mirabeau, Sainte Dévote, Anthony Noghes and in the tunnel: nothing clips.

**Regression** (this build): acceptance checks **43 / 43**; language and touch **74 / 74**; lap
check at racing speed **12 / 12** (both mirrors live); materials all distinguishable; tunnel
exposure 2.38 inside, entry 1.83 s, exit settled 1.18 s; decal shimmer passes in sun, shade and
the tunnel; circuit inspection passes on High, Medium and Low; braking / traction **9 / 9** and
the straight line pass; hitch test (Drive tap, Portier → through the tunnel, Restart, menu, Drive
again): **0 shader programs compiled** after loading, worst frame 28 ms at the Drive tap, 9.2 ms
at the tunnel entry.

## 2026 performance pass: the tunnel freeze, the Drive freeze, frame pacing

Same environment as below (Chromium emulating an iPhone, software WebGL; **no phone, no GPU**:
no frame rate in this section comes from a phone). The freezes reported on the iPhone were
reproduced here and traced to their causes with a new tool, `tools/hitch-test.mjs`: WebGL is
instrumented before the page loads, and every frame records the main thread's time, the shader
programs compiled, the GL compile / link calls and the time the main thread waited on them,
texture and buffer uploads, render-target allocations and the JS heap. It is driven like a
player: the menu, the **Drive tap**, the test driver lapping Monaco (the tunnel in and out),
Pause → Restart, back to the menu and **Drive again**. Safari compiles shaders in its GPU
process and the main thread waits for each new program, so a program compiled while driving is a
hitch, a batch of them a freeze; the tool counts them exactly, whatever the renderer.

**What caused the freezes, and what was done:**

| Symptom | Cause (measured on the live build) | Fix |
|---|---|---|
| Freeze entering the tunnel | the outdoor and the tunnel reflection maps had different sizes (128 / 64 px cube faces), and `scene.environment` was swapped at the portal: three.js builds the environment size into every PBR material's shader, so a new program was compiled for each of them in view, in one frame (12 programs, 837 ms on the main thread here); the tunnel interior's own mirror and reflection-cube variants compiled on top as the car went in | one prefiltered environment target for both: at the portal the tunnel source is filtered into it (the same GPU work as one refresh of the car's reflection cube) - same texture, same programs, nothing compiled; and everything below |
| Freeze on the first Drive, stutter after it | the loading screen compiled only the on-screen variant of each material. The mirrors and the car's reflection cube draw into render targets (linear HDR, no tone mapping): another variant of every material they see. All of them compiled in the first frame of driving (31 programs, 1,632 ms here), with the mirrors' framebuffers and 314 geometry uploads; the audio graph (~13 s of noise and impulse response, the convolution) was generated inside the Drive tap | `js/warmup.js` under the loading screen: every material compiled for every pass that draws it - on screen, the mirrors, the reflection cube (its own light set), the car's shadow map (each depth variant its casters can produce) - each program's uniform and attribute locations are fetched (on its first draw that was ~1,500 synchronous queries in one frame), every geometry and texture is uploaded (one triangle per object drawn into 2 × 2 px), the mirrors' targets are allocated; the audio graph is built during loading on a suspended context, the tap only resumes it |
| Hitches round the lap | 10 more programs compiled as districts and the tunnel interior first appeared in the mirrors and the reflection cube | the same warm-up |
| Steady CPU load and garbage (micro-stutter) | 0.17 MB of garbage per frame (300 MB per lap, 238 collections). Nothing was compiled, but three.js re-derived ~100 material programs every frame (a ~130-field object, a long cache key and the uniform list each time): it keeps one current program per material, and materials kept switching - between their screen and render-target variants (the main view and the mirrors / reflection cube draw the same materials), between light configurations (the reflection cube's cameras see no lights, and three.js keeps one light state per scene), between instanced and plain meshes (the suspension arms share the carbon material and the shadow's depth material), and twice a frame for the tunnel glow (transparent and double-sided: drawn as two passes, each re-flagging the program); plus vectors and matrices allocated per frame in the suspension solver and the mirrors | the mirrors and the reflection cube draw through twin materials (`js/rttwins.js`: clones sharing textures, shader hooks, uniforms, defines and program, kept in step with their originals); zero-intensity stand-in lights give the cube the same light configuration; the suspension arms get their own material and depth material; the glow is drawn in one pass (additive: the same image); temporaries reused. Re-derivations per frame: ~100 → 0 |
| Every sixth frame heavier | the reflection cube's sixth face and its filter in the same frame | the filter runs on a frame of its own (7-step cycle) |
| A freeze when Auto graphics steps down to Low | Low switches the shadows off: a new program for every lit material, compiled at the moment the phone is already short of time | automatic steps never change a shader: the car's shadow fades out and stops re-rendering instead (a tier chosen in Settings still switches, followed by a warm-up while paused) |
| Pedal fills | `height` animated: layout and repaint on every change | a compositor transform, written only on a change |

**Results**, measured the same way on the live build (`e1d94c8`) and this build: High,
cockpit view, 640 × 296, the menu, the Drive tap, one full lap by the test driver (the tunnel in
and out), Pause → Restart, the menu and Drive again. *Worst frame* is the main thread's time in
that frame (software rendering: the absolute times are this machine's; a shader compiled on a
phone costs more, not less). Shader programs at the end of the session: 116 on the live build
(62 at load, 54 compiled while playing); **91 on this build, all compiled at load, none while playing**.

| Moment | Live build: shader programs compiled, worst frame | This build |
|---|---|---|
| Drive tap (first 90 frames) | 31 compiled; worst frame 1,632 ms (median 10.1); 314 buffer uploads, 2 new framebuffers | **0 compiled; worst frame 23 ms (median 8.8); 0 buffer uploads, 0 new framebuffers** |
| Tunnel entry (150 m before to 100 m in) | 12 compiled; worst frame 837 ms (median 8.9); 0 buffer uploads, 0 new framebuffers | **0 compiled; worst frame 17 ms (median 7.0); 0 buffer uploads, 0 new framebuffers** |
| Tunnel exit (100 m before to 150 m after) | 0 compiled; worst frame 16 ms (median 9.3); 0 buffer uploads, 0 new framebuffers | **0 compiled; worst frame 14 ms (median 7.2); 0 buffer uploads, 0 new framebuffers** |
| The whole lap (incl. the tunnel) | 22 compiled; worst frame 837 ms (median 9.2); 0 buffer uploads, 0 new framebuffers | **0 compiled; worst frame 19 ms (median 7.0); 0 buffer uploads, 0 new framebuffers** |
| Pause → Restart | 0 compiled; worst frame 20 ms (median 9.7); 0 buffer uploads, 0 new framebuffers | **0 compiled; worst frame 12 ms (median 6.6); 0 buffer uploads, 0 new framebuffers** |
| Back to the menu → Drive again | 0 compiled; worst frame 17 ms (median 9.7); 0 buffer uploads, 0 new framebuffers | **0 compiled; worst frame 15 ms (median 6.4); 0 buffer uploads, 0 new framebuffers** |

First entry into the tunnel straight after loading (Drive tap, car placed before Portier): live build, High, straight to Portier after the Drive tap: 18 programs compiled at the portal, worst frame 963 ms; Medium: 0 programs compiled after loading (Drive tap worst frame 27 ms, tunnel entry worst frame 12 ms); Low: 0 programs compiled after loading (Drive tap worst frame 31 ms, tunnel entry worst frame 10 ms).

**Steadier frames.** CPU and allocation profiles of the same 80 / 60 driving frames (cockpit,
High, approaching Casino Square), live build → this build: main-thread work per frame
**13.4 → 10.2 ms** (of which three.js re-deriving material programs, `getParameters`
alone: 0.83 → 0.00 ms; the garbage collector: 1.14 → 1.03 ms); JS allocated per frame
**1092 → 394 KB**; programs re-derived per frame ~100 → **0** (counted per material: every
material now stays in one configuration). What remains of the garbage is mostly the physics
step (left as it is: no physics changes) and three.js's own draw loop. JS heap after loading
217.2 → 202.1 MB; GPU geometries / textures 358 / 50 → 484 / 57.

**Memory** (measured, not changed by this pass): of the ~200 MB JS heap after loading, the
geometry arrays three.js keeps after upload are 69 MB, and the 36 canvases the procedural
textures were drawn on hold 103 MB more (the car's decal atlas 4096 × 2048 alone 32 MB, the
livery 16 MB, the facades 10 MB). Both could be released once uploaded, but three.js re-uploads
from them if Safari ever drops and restores the WebGL context, so freeing them would turn a
recoverable context loss into blank textures (or a forced reload): a trade-off left for a test on
the phone, not made blind.

**Loading** (the same emulated page load, audio on): the live build signalled *ready* after
3.8 s, but its first frame after it then took 8.7 s (compiling and uploading what the menu's
first view needed); this build is ready after 11.0 s and its first frame takes 1.3 s (an ordinary frame for this
software renderer). To the first rendered frame: 12.5 s → 12.3 s. The warm-up takes 2.1 s of the load here
(76 programs: the on-screen ones plus those for the mirrors, the reflection cube and the
shadow map; one triangle per object drawn into 2 × 2 px uploads everything) and the audio graph
110 ms - the work the menu, the Drive tap and the tunnel used to do mid-drive, done once
under the loading screen. Not measured on a phone.

**Nothing else changed** (same tests as below): acceptance checks **43 / 43**; language and
touch **74 / 74**; lap check at racing speed **12 / 12** (both mirrors live); materials
all distinguishable; tunnel exposure 2.38 inside, entry 1.83 s, exit settled
1.2 s (unchanged); circuit inspection passes on High, Medium and Low; braking / traction and the
straight line pass (no physics changes). The image is the same: the mirrors' render target, the
T-cam and the driver's eye in the tunnel, at Casino Square and La Rascasse, with the reflection
cube settled, match the live build pixel for pixel (99th-percentile difference 0-1 / 255). Draw
calls per frame (cockpit, all passes) 328 → 323, triangles 745 k → 726 k (the
reflection cube refreshes on a 7-frame cycle).

## 2026 track-surface upgrade: what was tested, and how

Same environment as below (Chromium emulating an iPhone, software WebGL; **no phone, no GPU**).
**References:** real Monaco onboard footage and photographs could not be obtained here - the
video stills were refused by the session's permission policy and the Wikimedia file server
rate-limited this environment (HTTP 429) - so the surface was built from general knowledge of
city-street asphalt and F1 circuit markings, not matched to reference images.

**Baseline audit** (road views low along the road, close on kerbs and lines, top-down on a
braking zone, the grid and pit lane from above, onboard at speed):

| Found | Done |
|---|---|
| Asphalt a flat, uniform mid-grey beyond a few metres; aggregate invisible; little colour variation; rubbered line barely visible | finer crushed-stone texture (1.5 mm / px), two-sample anti-tiling, street-grime layer, resurfaced sections with joints, stronger rubber laid hardest under braking and in corners, dusty edges, lane drip lines |
| Building shade baked per vertex every 1–2 m: soft, smeared; no shadows of lamps, trees, bridges or barriers on the road | the static sun-shadow map now falls on the road, kerbs, marks and barriers (barriers and the start gantry also cast) |
| Grid: 10 short white dashes, no boxes, no numbers | 20 staggered boxes with side lines and painted position numbers |
| Pit lane: plain asphalt and a broad white band | darker pit asphalt, edge lines, fast / working lane line, box boundaries, team panels, speed-limit lines, PIT lettering |
| Kerbs: uniform paint bands | per-block concrete kerbs: joints, rubber over the inner half, chipped paint, grime at the outer edge, per-block tone |
| Braking zones: faint streak pairs only | polished, rubbered band along the line, darker streaks, long skids, marbles on the exits |

**Problems found while building it, and fixed:** the grid stopped after one box (the
straightness test was too strict for the gently curving start straight); the pit-lane team bands
read as bright coloured lines (now box panels at low opacity); the cross-road seam decals were
drawn along the road instead of across it (an older bug, fixed with them); the darker base would
have darkened the tunnel floor tuned for its luminaires (kept at its previous brightness). The
new road material is the main new per-pixel cost (three quarters of the extra frame time in the
software renderer); its roughness now rides in the normal map's alpha, two texture reads and
5.6 MB less (see Performance).

**Track geometry** (elevation, banking, width, corner shapes) feeds the physics directly - the
tyres sit on `heightAt()` - so it was not changed: a crowned cross-section or new widths would
change how the car drives, which this update had to preserve.

**Results.** Inspection, acceptance checks, lap check, materials and the per-frame counts were
re-run on the final build; language and touch, handling, shimmer and the tunnel ran on the build
just before the last change (the roughness packed into the normal map: road image identical, no
UI, physics or tunnel code touched).

| Test | Result |
|---|---|
| Circuit inspection (`tools/inspect-circuit.mjs`) | **all checks pass on High, Medium and Low**: 0 holes in the road raster, 0 terrain penetrations under the circuit, 0 scenery points in the drivable volume, 0 overlapping footprints of 622, 0 floating bases of 552 |
| Acceptance checks (`tools/gameplay-test.mjs out iphone`) | **43 / 43** pass through the normal entry point (cold launch 3.4 s, emulated) |
| Language and touch input (`tools/ui-test.mjs`) | **74 / 74** pass: language selector, every screen in each language, every button on the first tap exactly once, multi-touch driving |
| Braking / traction (`tools/handling-test.mjs`), straight line (`tools/straight-line-test.mjs`) | **9 / 9**; all pass (no physics changes) |
| Lap check at racing speed (`tools/lap-check.mjs`) | **12 / 12**: both mirrors live and varied at 64-271 km/h in sun, shade and the tunnel |
| Halo markings shimmer (`tools/decal-shimmer-test.mjs`) | **4 / 4**: at or below the 16x supersampled ideal |
| Materials in every light (`tools/material-check.mjs`) | **all pairs distinguishable** (closest: rubber / halo in shade, Delta-E 3.7) |
| Tunnel transitions (`tools/tunnel-test.mjs out cockpit`) | unchanged: exposure 2.38 mean inside, entry adapted 1.83 s after the portal, exit settled 1.18 s after it, 0 non-finite values (the tunnel floor keeps its previous brightness) |

Before / after, same cameras and positions (phone landscape size, 956 × 440):

![Asphalt: the Nouvelle Chicane braking zone from above, Beau Rivage low along the road, Casino Square close, the Sainte Dévote braking zone](img/track-surface.webp)
![Markings: the grid and pit lane from above, the start line and pole box, kerbs at the Nouvelle Chicane and La Rascasse](img/track-markings.webp)
![Onboard at racing speed: T-cam at Sainte Dévote and the Nouvelle Chicane, driver's eye at the Casino and the Swimming Pool](img/track-onboard.webp)

### Performance (measured here; no phone, no GPU)

No frame rate was measured on an iPhone. What was measured is the work per frame: every render
pass summed (main view, the car's shadow, the mirror due that frame, the reflection-cube face,
PMREM), High tier, 956 × 440, twelve points round the lap with the car at racing speed (the same
`perfall` probe as below). Previous build = `2f3393d` (the game as live before this update):

| Per frame | Previous build | After the upgrade |
|---|---|---|
| Draw calls, cockpit (default) | 249-396, average 321 | 252-407, average 328 (+2.2 %) |
| Triangles, cockpit (default) | 504 k-860 k, average 707 k | 527 k-915 k, average 745 k (+5.4 %) |
| Draw calls, T-cam | 230-359, average 302 | 233-370, average 307 (+1.7 %) |
| Triangles, T-cam | 486 k-842 k, average 673 k | 506 k-889 k, average 707 k (+5.0 %) |
| Busiest point (cockpit) | spawn 396 calls / 860 k | spawn 407 calls / 915 k |
| GPU geometries / textures | 413 / 52 | 427 / 53 |

The geometry added is small: kerbs are now their own mesh (one more draw call per 150 m chunk in
view), the grid boxes, numbers, pit-lane lines and the extra marks go into the existing decal
meshes (one per 600 m), and the sun-shadow map was already rendered once at load - the road,
kerbs, marks and barriers now sample it too (four hardware-filtered taps, skipped on surfaces
facing away from the sun).

The new cost is **per pixel of road**. In the software renderer here (no GPU: shading and texture
filtering run on the CPU, so these timings compare the two builds; they do not predict a phone),
frames took on average 1,188 ms on the previous build and 1,436 ms on this one (+21 %, cockpit
view, the twelve points above, two runs each). Drawing the road with a stock material instead
(one sample of each texture, no grime, no sun shadow on the road) removed three quarters of the
increase; hiding all the decals or the kerbs changed nothing measurable. The road read six
full-resolution textures with 16x anisotropic filtering per pixel (colour, relief and roughness,
each sampled twice against tiling); packing the roughness into the normal map's alpha removed two
of them and one 1024 px texture (5.6 MB of GPU memory) with an identical image, but did not
change the software renderer's frame time measurably (+22 % before, +21 % after, within
run-to-run noise). The road now takes 9 texture reads per pixel (previously 5) plus the four
shadow-map taps.

On a phone the game starts on **Auto** graphics, which scales the render resolution to hold
16.7 ms a frame (then the shadow-map size, then the tier), so a slower GPU loses sharpness rather
than frames. To measure on a phone: open the game with `?bench=1&cam=cockpit&q=high`. Low tier
keeps a single-sample asphalt (Lambert) without the shadow map.

## 2026 environment upgrade: what was tested, and how

Same environment as below: Chromium (Playwright) emulating an iPhone (iPhone 15 Pro Max user
agent, 956 × 440 CSS px landscape, touch) on software WebGL (SwiftShader). **No iPhone, no
Safari / WebKit, no GPU**: no frame rate in this report comes from a phone.

**How it was reviewed.** Before any change the test driver lapped Monaco at racing speed and the
game was captured from the driver's eye at 15 corners (`tools/onboard.mjs`), plus T-cam stops and
elevated inspection views of every sector (`tools/views.mjs`); the same stops were captured again
at the end. Every new element was then checked from the road, from above, top-down and from the
cockpit (stairs, balustrades, benches, signs, billboards, bridges, gardens, mountains), and the
circuit inspection was re-run after each placement change.

**What the audit of the previous build found**, and what was done:

| Found | Done |
|---|---|
| The upper half of the cockpit view was all flat facades: no light and shade between the buildings, straight roof lines, a plain sky | a static sun shadow map (buildings shade the facades opposite, balconies and canopies their walls, the Fairmont its slope); mansard roofs, dormers, chimneys; render grain and sky reflections in the glass; cumulus and cirrus |
| A handful of simple palms and few trees; nothing on the pavements | Canary palms and Washingtonias, pines, cypresses and broadleaf trees on the hillsides (two LODs), pavement trees and shrubs, 130 streetlights, road signs and direction boards, benches and bins, Monaco flags |
| Pavements ending in a bare drop to the streets below | stone balustrades along the retaining walls, following the curve and the slope; public stairways down |
| Three generic banner sets | 16 fictional brands with their own marks at 128 px/m in seven sets; three overhead sponsor bridges; corner billboards; sponsor fascias on the grandstands |
| Flat kerbs, bare barrier feet, plain fences | rounded kerbs, gutters, a shaded band into the barrier foot, moulded Tecpro, fence rails |
| Mountains a flat-coloured ribbon; harbour water one repeating ripple | two pre-shaded, pre-hazed limestone ridges running into the sea as headlands; three blended ripple scales |

**Problems found in the new work, and fixed** (seen in the inspection views or caught by the
automated checks):

| Problem | Fix |
|---|---|
| Grandstand side walls mirrored: 12 m grey triangles standing over the start straight, Casino and Tabac | walls turned the right way; canopy and front railing restored |
| Corner billboards set square to the road: an 8 m panel reaching ~2 m over the barrier line (inspection: points in the drivable volume) | panels face the road, turned 25° to the approaching car, both ends checked behind the barrier line |
| Balustrade bays fanning out into scattered blocks on the inside of the hairpin (top-down view) | bays run from one pavement-edge point to the next, only on full-width pavements in gentle bends |
| Lumpier tree crowns put pavement trees over the barrier line below 5 m (inspection) | pruned, smaller, higher crowns at least 2.45 m behind the barrier line |
| The far mountain ridge cut by the 6 km far plane; mountains washed out | ridge inside the far plane, colours re-graded |
| Signs, benches, stairs and flags too pale (sRGB values used as linear vertex colours) | converted |
| The Casino Square lawns never placed (no free ground at the planned spot), and would have floated over lower ground | searched round the square on both sides, seated on the lowest ground with kerb walls, clear of the street furniture |
| Shadow acne: the static sun shadow drew diagonal bands on large gently sloped surfaces (grandstand canopies, paved squares, roofs) on High and Medium | slope-scaled bias: one shadow-map texel of depth per unit of slope towards the sun |
| First complete build: +27 % draw calls and +47 % triangles per frame | optimised - see Performance |

**Results** (final build):

| Test | Result |
|---|---|
| Circuit inspection (`tools/inspect-circuit.mjs`) | **all checks pass on High, Medium and Low**: 0 scenery points in the drivable volume (every palm, tree, lamp, sign, bench, billboard, bridge deck and stair included), 0 buildings on pavements, 0 overlapping footprints of 622, 0 floating bases of 552 |
| Acceptance checks (`tools/gameplay-test.mjs out iphone`) | **43 / 43** pass through the normal entry point (cold launch 4.1 s, emulated) |
| Language and touch input (`tools/ui-test.mjs`, Türkçe and English) | **74 / 74** pass: the language selector (instant switch, persistence), every screen in each language, every button on the first tap exactly once, multi-touch driving |
| Braking / traction (`tools/handling-test.mjs`), straight line (`tools/straight-line-test.mjs`) | **9 / 9**; all pass (no physics changes) |
| Lap check at racing speed (`tools/lap-check.mjs`) | **12 / 12**: both mirrors live and varied at 64-271 km/h in sun, shade and the tunnel |
| Halo markings shimmer (`tools/decal-shimmer-test.mjs`) | **4 / 4**: at or below the 16x supersampled ideal (sun / shade / tunnel, cockpit and T-cam) |
| Materials in every light (`tools/material-check.mjs`) | **all pairs distinguishable** (closest: rubber / halo in shade, Delta-E 3.7) |
| Tunnel transitions (`tools/tunnel-test.mjs out cockpit`) | unchanged: exposure 2.38 mean inside, entry 95 % adapted 1.83 s after the portal, exit settled 1.18 s after it, 0 non-finite values |

**Two acceptance checks waited a fixed wall-clock time** that only held while the software
renderer drew a frame faster than about every 0.75 s. Measured in the test's own context, the
crash screen (shown 1.4 s of *game* time after the car becomes undriveable) took **47.9 s** of
wall time on the previous build and **58.0 s** on this one (each software frame ~20 % slower);
the mirror check gave each glass 1.5 s, which held one or two frames. Both now wait for the game
state itself (the crash screen up to 120 s; both mirrors re-rendered twice since the car moved).
The behaviour they check is unchanged and passes.

Before / after, same cameras and positions (phone landscape size, 956 × 440):

![Around the circuit: start / finish straight, Mirabeau, the hairpin, the Swimming Pool](img/env-elevated.webp)
![T-cam: Casino Square, Beau Rivage, the Nouvelle Chicane approach, Tabac](img/env-tcam.webp)
![Driver's eye at racing speed: Sainte Dévote, Beau Rivage, Nouvelle Chicane, Swimming Pool](img/env-onboard.webp)
![Details: balustrades, pavement trees and streetlights, a stairway, a grandstand, harbour palms, the static sun shadow, the mountains, a sponsor bridge, a corner billboard](img/env-details.webp)

### Performance (measured here; no phone, no GPU)

No frame rate was measured on an iPhone. What was measured is the work per frame: every render
pass summed (main view, the car's shadow, the mirror due that frame, the reflection-cube face,
PMREM), High tier, 956 × 440, twelve points round the lap with the car at racing speed (same
`perfall` probe as the overhaul below). Previous build = `0b097ba`:

| Per frame | Previous build | After the upgrade |
|---|---|---|
| Draw calls, cockpit (default) | 227-349, average 293 | 249-396, average 321 (+10 %) |
| Triangles, cockpit (default) | 399 k-605 k, average 506 k | 504 k-860 k, average 707 k (+40 %) |
| Draw calls, T-cam | 214-330, average 278 | 230-359, average 302 (+9 %) |
| Triangles, T-cam | 390 k-577 k, average 487 k | 486 k-842 k, average 673 k (+38 %) |
| Busiest point (cockpit) | spawn 349 calls / 585 k | spawn 396 calls / 860 k |
| GPU geometries / textures | 342 / 41 | 413 / 52 |

What keeps it in budget: the city's sun shadow is rendered **once** at load (no shadow pass per
frame) and read with four hardware-filtered comparisons, skipped on the half of the surfaces that
face away from the sun; the hillside trees are one instanced mesh per species (~1,500 trees on
High in 4 draw calls; far crowns of 1-3 coarse masses, chosen per tree at build time, so no
popping); everything along the circuit is instanced per 640 m tile; trees, shrubs, flags, signs,
furniture, balustrades, stairs and the mountains are drawn by the main camera only (the mirrors
keep the road, barriers, buildings, palms and streetlights); street furniture is merged into one
mesh per tile; props of nearly the same colour share one material; fence rails and balustrades
carry only the faces that can be seen. The first complete build measured 371 calls / 742 k
triangles on average (max 524 / 996 k) in the cockpit; the shipped build is shown above. Merging
the hillside trees into one mesh per species trades ~35 k triangles drawn off-screen (clipped
before any pixel work) for fewer draw calls, the costlier item for mobile Safari's WebGL. In the
software renderer here, frames took ~20 % longer than on the previous build (measured midway
through the optimisation).

## 2026 visual overhaul: what was tested, and how

Same environment as below: a cloud container **without a phone and without a GPU** - Chromium
(Playwright) emulating an iPhone (iPhone 15 Pro Max user agent, 956 × 440 CSS px landscape -
the Pro Max class size - touch) on software WebGL (SwiftShader). **No iPhone, no Safari /
WebKit, no GPU**: no frame rate in this report comes from a phone.

**How it was reviewed.** The test driver lapped Monaco at racing speed through the normal entry
point (`?start=drive`) and the game was captured from the driver's eye on the approach to 15
corners, two frames 0.25 s apart at each (what moves, shimmers or pops), plus five T-cam stops
and every menu screen (`tools/onboard.mjs`). The same stops were captured before any change
and again at the end.

**What the first pass found** (and what was done):

| Problem seen at phone size, in motion | Fix |
|---|---|
| The pedal pads covered the right mirror, the steering box crowded the left one | controls lowered into the corners (pedals 14 px from the foot), mirrors and the wheel display clear with both thumbs down; steering zone lights while touched |
| Catch fences a coarse 22 cm lattice that shimmered | 50 mm chain link with mipmapped coverage (a still veil far away, wires up close), painted posts every 4 m, top panel leaning over the track |
| Armco flat strips, barriers floating on the road | triple W-beam relief geometry with bolts, grime and tyre rubbing; contact shadows at every barrier foot and building base; soft contact shadow under the car |
| Tunnel an over-exposed white box with small light dashes | dim painted concrete, dark ceiling, glaring luminaire rows reflected on the road, ~1.75x camera exposure inside so the exit blows out |
| Grandstands full of a crowd texture | kept empty: terraces, red seat rows, aisles, railings |
| Facades flat at speed, windows painted on | windows / shopfronts / arches set back in the walls by a parallax facade shader |
| Yachts plain boxes | motor yachts with sheer, boot stripe, glass decks, flybridge, swim platform |
| Banners named after the corners (a TABAC board at Casino) | generic sponsor sets that change every 96 m |
| Generic UI; T-cam default | one motorsport identity (loading key art rendered from the game, menus, timing tower, controls); the driver's eye is the default camera |

**Results after the overhaul** (same environment):

| Test | Result |
|---|---|
| Acceptance checks (`tools/gameplay-test.mjs out iphone`) | **43 / 43** pass through the normal entry point: cockpit default, steering direction (input -> wheel -> front wheels -> car, 4.4 : 1), steering zone size and placement, edge gaps (steer 18 px, pedals 22 px, 14 px from the foot), throttle -> brake slide, progressive brake, zero-steer drift, automatic up- and downshifts, lap timing and invalidation, damage, both mirrors live, no page errors; cold launch 2.6 s (emulated) |
| Circuit inspection (`tools/inspect-circuit.mjs`) | **all checks pass on High, Medium and Low**: 0 scenery points in the drivable volume (the leaning fence tops, yachts and grandstands included), 0 buildings on pavements, 0 overlapping footprints of 608, 0 floating bases of 552 |
| Braking / traction (`tools/handling-test.mjs`), straight line (`tools/straight-line-test.mjs`) | **9 / 9**; all pass (no physics changes) |
| Lap check at racing speed (`tools/lap-check.mjs`) | **12 / 12**: both mirrors live and varied at 64-271 km/h in sun, shade and the tunnel |
| Halo markings shimmer (`tools/decal-shimmer-test.mjs`) | **4 / 4**: at or below the 16x supersampled ideal (sun / shade / tunnel, cockpit and T-cam) |
| Materials in every light (`tools/material-check.mjs`) | **all pairs distinguishable**. The previous build already failed one pair - tyre rubber / halo on the shaded side, Delta-E 2.6 (threshold 3) - fixed with a fuller satin sheen on the halo: 3.4. Tunnel pairs now 9.6-18.1 (previous build 6.3-14.1) |
| Tunnel transitions (`tools/tunnel-test.mjs out cockpit`) | exposure 1.00 outside -> 2.38 mean inside; sunlight on the car inside <= 3 %; entry 95 % adapted 1.8 s after the portal; exit peak 1.99 at the portal, within 2 % of daylight 1.2 s later; largest change 0.05 per frame (a smooth fade, no steps); 0 non-finite values |
| Car in street shade (onboard frames, chassis top in front of the wheel, sRGB) | La Rascasse 21,22,29 -> 26,34,58; Swimming Pool exit 2,2,6 -> 13,23,48 (a quarter of the sun kept as the light bounced off the sun-lit facades and road) |

Before / after, same stops, phone landscape size (956 x 440), driver's eye at racing speed:

![Sainte Devote, Beau Rivage, Casino Square, the hairpin](img/overhaul-onboard-1.webp)
![Tunnel, tunnel exit, Nouvelle Chicane, Tabac](img/overhaul-onboard-2.webp)
![Swimming Pool in / out, La Rascasse, Anthony Noghes](img/overhaul-onboard-3.webp)
![T-cam: Casino, hairpin, tunnel, Swimming Pool](img/overhaul-tcam.webp)
![Loading, menu, settings, pause](img/overhaul-ui.webp)

### Performance (measured here; no phone, no GPU)

**No frame rate was measured on an iPhone** - there is none in this environment, and the
software renderer here says nothing about a phone GPU. What was measured is the work per frame:
every render pass summed (main view, sun shadow, both mirrors, the car's reflection-cube face,
PMREM filtering), High tier, 956 x 440, at twelve points round the lap with the car at racing
speed (`perfall` probe: `renderer.render` wrapped, 12 frames averaged per point). Previous build
= `cbd9b77`, same probe:

| Per frame | Previous build | After the overhaul |
|---|---|---|
| Draw calls, cockpit (default) | 217-333, average 276 | 228-349, average 293 (+6 %) |
| Triangles, cockpit | 326-469 k, average 408 k | 399-605 k, average 506 k (+24 %) |
| Draw calls, T-cam | 207-311, average 262 | 214-330, average 278 |
| Triangles, T-cam | 319-464 k, average 398 k | 390-577 k, average 487 k |
| Busiest points (cockpit) | start 333 calls / 463 k, Beau Rivage 469 k | start 349 / 585 k, Beau Rivage 605 k, harbour (chicane) 583 k |
| GPU geometries / textures | 331 / 38 | 342 / 41 |

Where the budget went and what was trimmed: the Armco relief, fences and posts are part of the
existing per-chunk barrier and fence meshes (no extra draw calls; 2 m segments wherever the
barrier bends at more than 80 m radius, 1 m in the corners - that halved their triangles, first
measurement 596 k average); yachts and grandstands merge into one mesh per material (yacht hull
curves at 3 segments: they are seen from tens of metres); the fence is one alpha-blended pass
per chunk (no alpha-to-coverage, no second side pass); facade depth is a fragment-shader effect
on the existing city material (two extra texture reads on window pixels only, no geometry);
contact shadows and tunnel lighting are baked into vertex colours; the car's contact shadow is
one quad. Simulation and game logic are unchanged.



## 2026 upgrade: what was tested, and how

Same environment as below: a cloud container **without a phone and without a GPU** - Chromium
(Playwright) with iPhone emulation (iPhone 15 Pro Max user agent, 956 × 440 landscape, touch)
and software WebGL (SwiftShader). **No iPhone, no Safari / WebKit, no GPU**: frame rates here
say nothing about the phone (see *Still needs a physical-phone test*).

| Test | Result |
|---|---|
| Acceptance checks (`tools/gameplay-test.mjs out iphone`) | **43 / 43** pass (steering direction, wheel ratio, pedals, timing, damage, mirrors, no page errors); cold launch 2.6 s (emulated). The mirror checks now read the glasses from the driver's eye - the viewpoint they are aimed for - instead of the T-cam above and behind them, which after the driver was seated 2.8 cm lower saw mostly the car's own bodywork in them (difference between Ste Dévote and the Pool L 0.050 / R 0.046 from the eye, threshold 0.01) |
| Circuit inspection (`tools/inspect-circuit.mjs`) | **all checks pass on High, Medium and Low**: 0 scenery points in the drivable volume (new balconies, awnings, retaining walls included), 0 buildings on pavements, 0 overlapping footprints of 608, 0 floating bases of 552, terrain under the circuit everywhere; self-test still catches planted faults |
| Braking / traction (`tools/handling-test.mjs`) | **9 / 9** (Standard), **8 / 8** (assists off) |
| Zero steering / straight line (`tools/straight-line-test.mjs`) | all pass: heading change 0.00000°, drift 0.0000 m |
| Lap check at racing speed (`tools/lap-check.mjs`) | **12 / 12**: both mirrors live and varied at 62-271 km/h, in sun, shade and the tunnel |
| Physics laps (`tools/sim-lap.mjs 2`) | 80.929 s (out-lap) and 79.687 s, 0 contacts (79.683 s before) |
| Halo markings shimmer (`tools/decal-shimmer-test.mjs`) | **4 / 4**: residual under sub-pixel motion at or below the 16x supersampled ideal (sun / shade / tunnel, cockpit and T-cam) |
| Physics audit (`tools/physics-audit.mjs`) | before / after below |

### Before / after (same cameras, same positions)

* Side profile matched to the 2024 reference photo (camera fitted to the photo, not to the
  model): [img/ba-reference-side.webp](img/ba-reference-side.webp)
* Front and rear three-quarter, cockpit and T-cam model views: [img/ba-car.webp](img/ba-car.webp)
* Eight Monaco corners from the T-cam (start straight, Sainte Dévote, Casino Square, the
  hairpin, the tunnel exit, Tabac, Swimming Pool, La Rascasse): [img/ba-monaco.webp](img/ba-monaco.webp)

![Reference photo, before, after](img/ba-reference-side.webp)

### Physics audit: why the car slid, and the result

`tools/physics-audit.mjs` drives fixed manoeuvres on a flat pad and on the circuit. Steady
state, the car was (and is) understeer-biased: the rear tyres never pass ~58 % of their peak
slip angle. The sliding came from the input side and from missing physics:

| Symptom | Cause found | Before | After |
|---|---|---|---|
| Fronts scrub / the car slides wide | the speed-dependent steering range put ~35 % of the thumb travel beyond the front tyres' peak at every speed | fronts past peak from 60-70 % input (100-250 km/h) | grip-based range: fronts pass the peak only in the last ~10 % of travel, at every speed |
| Stops end in a front slide | a full-pedal thumb press locked the fronts for most of a stop | 200 -> 80 km/h: fronts locked 1.04 s of 1.25 s | 0.10 s (Standard brake-lock aid; Off is unchanged) |
| Hard to catch a slide | tyre force fell to 76 % of peak when fully sliding | 76 % | 83 % (progressive breakaway, same peak grip) |
| Power exits on/off | the throttle pad was full over its top 70 % | on / off | top third full, progressive below (25 % at the bottom edge) |
| Kerbs and bumps not felt | no vertical dynamics: a kerb only changed the friction by 6 % | load swing 0 | unsprung corners: kerb strike swings the tyre load -3.9 / +2.5 kN |
| Handling varied with frame rate | per-frame step inputs through a frame-rate-dependent filter | continuous thumb motion, 30 vs 240 fps: 0.19 m / 0.05° after 4 s | 0.08 m / 0.01° (exact exponential filter, inputs ramped across each frame's sub-steps) |

Unchanged and still good: Swimming-Pool slaloms at 140-200 km/h (body slip ≤ 3°, settles in
< 0.1 s), lift-off and trail braking mid-corner (body slip change ≤ 2.6°, no spin), full lock
at hairpin speeds (path radius 6.0 m at 45 km/h against the hairpin's 9.8 m centre line),
0-100 km/h 2.2 s with zero drift. With assists off, flooring the throttle in 1st / 2nd while
steering still spins the car - as it would.

### Performance (measured here, all render passes per frame)

Totals over every pass (main view, sun shadow, mirror, car reflection cube, PMREM filter), T-cam,
High tier, at ten points round the lap:

| | Before | After |
|---|---|---|
| Draw calls per frame | 253-369 (avg 310) | 285-404 (avg 345) |
| Triangles per frame | 314-426 k (avg 368 k) | 442-600 k (avg 524 k) |
| Building-shade bake at load | - | 0.26 s (once; first version took 31 s - the exact terrain function per ray step - fixed by sampling the drawn terrain grid) |

Cost control added for the new work: building detail (balconies, awnings, cornices,
parapets, plant) is a separate mesh per 150 m tile on its own render layer, drawn only in the
main view and only within 280 m; the mirrors and the reflection cube (to 240 m,
one face per frame, building walls and roofs only) skip it; one facade material for the whole
city; the building shade is baked once at load. The adaptive quality still lowers the render
scale, then the tier (Medium: 64 px reflection cube, smaller mirrors and shadow map; Low:
static sky reflections).

## Earlier work: what was tested, and how

All testing so far ran in a cloud container **without a physical phone and without a GPU**:
Chromium (Playwright) with mobile emulation and software WebGL (SwiftShader). There is no WebKit
engine in the container, so **iPhone Safari itself has not been exercised** — the iPhone runs
below use Chromium with the iPhone 15 Pro Max user agent, viewport (956 × 440 CSS px landscape,
the size of the Pro Max class including the iPhone 18 Pro Max) and touch emulation.

| Test | Environment | Result |
|---|---|---|
| Acceptance checks (`tools/gameplay-test.mjs`) | Emulated iPhone (956 × 440, touch, iOS UA), Chromium + SwiftShader | **43 / 43** pass |
| Acceptance checks | Emulated Android Chrome (Pixel 7, 915 × 412, touch) | **43 / 43** pass |
| Braking and traction (`tools/handling-test.mjs`) | Node.js physics | **9 / 9** pass (Standard assists), **8 / 8** (assists off) |
| Circuit inspection (`tools/inspect-circuit.mjs`) | Chromium, rendered scene, High and Low tiers | all 7 checks pass, self-test catches planted faults |
| Zero-steering straight line (`tools/straight-line-test.mjs`) | Node.js physics | all pass |
| Tunnel transitions (`tools/tunnel-test.mjs`) | Chromium, autopilot through the tunnel | smooth: max 0.011 exposure change per frame |
| Physics laps (`tools/sim-lap.mjs 2`) | Node.js | autopilot laps 80.988 s (out-lap start) and 79.683 s, 0 contacts, threshold braking without ABS |
| Smoke (`tools/smoke.mjs`) | Chromium | loads, drives, audio running, no errors |
| Halo markings shimmer (`tools/decal-shimmer-test.mjs`) | Chromium, rendered game, cockpit + T-cam, sun / shade / tunnel | **4 / 4** pass: within the supersampled ideal |
| Lap check (`tools/lap-check.mjs`) | Chromium, 12 points round the lap at racing speed | **12 / 12**: both mirrors show a live, varied scene from the driver's eye |
| Materials in every light (`tools/material-check.mjs`) | Chromium, sun-lit side, shaded side, tunnel | all paint / carbon / rubber / halo pairs distinguishable (Delta-E 3.6–29) |
| **Frame rate on an iPhone** | **not measured: no iPhone or GPU was available to this session** | run `?bench=1` on the phone (see *Performance*) |

Run them yourself:

```bash
node tools/serve.mjs 8080                    # local server
node tools/gameplay-test.mjs out iphone      # 43 acceptance checks (emulated)
node tools/gameplay-test.mjs out android
BASE_URL=https://loyoso34.github.io/Monaco-F1-Mobile/ node tools/gameplay-test.mjs out iphone   # against the live site
node tools/ui-test.mjs out                   # languages + first-tap buttons + multi-touch (real touch events)
node tools/inspect-circuit.mjs               # circuit inspection, all graphics tiers (exit code 1 on failure)
node tools/straight-line-test.mjs            # zero steering / barrier brushes (exit code 1 on failure)
node tools/handling-test.mjs                 # braking (no ABS), trail braking, launches, corner exits
node tools/tunnel-test.mjs out               # tunnel lighting time series + frames
node tools/views.mjs out all                 # screenshots: inspection spots, road surface, mirrors, tunnel, halo
node tools/sim-lap.mjs 3                     # headless physics laps
node tools/track-report.mjs                  # circuit geometry checks
node tools/perf-probe.mjs                    # draw calls, CPU per frame, memory over laps
```

## Circuit inspection (`tools/inspect-circuit.mjs`)

Runs inside the page against the scene as rendered (world-space triangles), for each graphics
tier, using the track exclusion corridor (`js/corridor.js`):

1. **Raster** — every point 1 m inside the barriers of every section is marked as circuit
   (158,798 points, 0 holes).
2. **Track** — no barrier line of one section lies on the road or run-off of another section.
3. **Terrain** — the terrain mesh stays below the road, run-off and pavement surface everywhere
   (254,165 samples under the circuit).
4. **Objects** — no scenery triangle (buildings, landmarks, Fairmont, grandstands, garages,
   yachts, palms) enters the drivable volume: inside the barrier lines, from the road surface up
   to 5 m (≈ 3.5 million sample points every 0.5 m on the ~1,500 triangles near the circuit;
   cells that straddle a barrier are resolved exactly against the sections).
5. **Pavements** — no building stands on a pavement.
6. **Footprints** — no two building / landmark footprints overlap.
7. **Bases** — no building floats above the rendered terrain along its perimeter.

A **self-test** then plants a 4 m box on the racing line at Tabac and lifts one terrain vertex
through the road at Mirabeau; the inspection must report both (it does: 552 and 351 hits).

| | Previous release (995ba72) | Now |
|---|---|---|
| Terrain above the road / run-off / pavement | **16,430** samples, worst **36.6 m** above the road (Anthony Noghès 6,500 / worst 36.6 m, Rascasse 3,429 / 26.4 m, Tabac 2,575 / 10.4 m, Mirabeau Bas 1,703 / 4.6 m, Nouvelle Chicane 1,082 / 13.5 m, hairpin 1,016 / 2.5 m, Mirabeau, pool) | **0** |
| Scenery inside the drivable volume | **9,142** sample points (Nouvelle Chicane 3,999, Tabac 3,077, Massenet 943, Casino 918, Mirabeau 205) | **0** |
| Building points on pavements | **66,840** (every sector) | **0** |
| Overlapping footprints / floating bases | not tracked | **0 / 0** |

Before / after screenshots of the same camera positions (old build served from a worktree with
the same debug camera hook) show the causes: a building across the road at the Nouvelle Chicane,
half the view at Casino Square blocked by a building, grassy terrain rising over the barriers at
Tabac and Rascasse, and the black strip and wall-to-wall advertising in the tunnel.

![Tunnel: before / after](img/tunnel-before-after.webp)
![Casino Square: before / after](img/casino-before-after.webp)
![Approach to the Nouvelle Chicane: before / after](img/chicane-before-after.webp)

## Zero steering / straight line (`tools/straight-line-test.mjs`, acceptance checks)

* **Root cause of the reported pull to the right:** light barrier brushes (a tyre or rim touching
  the wall, ~800–2,500 J) bent the suspension silently: 800 J on the front-right wheel left
  −0.40° of toe at HUD damage level 0, i.e. an invisible 6 m drift to the right within 6 s.
  Wheels now absorb brushes below 3.5 kJ elastically, and alignment only changes once the corner
  is visibly damaged on the HUD; a bent link stays bent the same way.
* **Touch input:** a 3.5 % dead zone around the thumb's touch-down point and an exact snap to 0
  when the target is 0, so a resting or trembling thumb steers nothing and released steering
  returns to exactly 0.
* **Results:** flat straight road, full throttle from rest for 8 s with zero steering from d = 0
  and ±1.6 m: heading change 0.00000°, lateral drift 0.0000 m, yaw rate 0. Brushes of 800–3,500 J
  on each wheel: toe 0.00°, camber 0.00°, no drift. A hard 9 kJ wheel strike bends the
  suspension visibly (HUD level 1, toe −0.70°). In the game (acceptance checks): released
  steering returns to exactly 0; tremor inside the dead zone gives 0; throttle only for 1.5 s
  gives 74 km/h with steering 0, heading change −0.0006° and yaw rate 0.0006°/s.
* **Start position:** the start / finish straight is a long right-hand curve (R ≈ 215–1000 m).
  The car now starts in the second grid slot on the right-hand side, 16 m before the line, where
  a car held perfectly straight runs ~120 m (4.2 s, ~200 km/h) before reaching the left-hand
  side — previously it started in the tightest part of the bend and met the left wall after 45 m.
  The car's own heading never changes without steering (0.002° after 84 m).

## Tunnel lighting transitions (`tools/tunnel-test.mjs`)

The autopilot drives Portier → tunnel → Nouvelle Chicane (no rendering, real-time simulation,
781 frames); then a rendered run captures frames at the entrance, inside and at the exit
(`node tools/tunnel-test.mjs out cockpit`).

| Measure | Result |
|---|---|
| Exposure outside → inside | 1.00 → 2.38 mean (the camera opens up; the interior is built dim, so the sun-lit exit and the sky beyond it blow out) |
| Daylight on the car inside / sunlight on the car inside | 0 / ≤ 3 % (car-only sun factor; the street outside stays sun-lit) |
| Entry: exposure 95 % adapted | 1.8 s after the portal |
| Exit: peak exposure / settled within 2 % | 1.99 at the portal / 1.2 s after it |
| Largest exposure change between frames | 0.05 (a smooth fade; 0 non-finite values) |

## Visual checks (`tools/views.mjs`, `tools/shots.mjs`, `tools/tour.mjs`)

Fixed and onboard cameras at the start straight, Sainte Dévote, Beau Rivage, Casino, Mirabeau,
the hairpin, Portier, the tunnel (entry, ceiling, walls, mid-tunnel from T-cam, cockpit and
chase, exit, both portals, the Fairmont from above and from the sea), the Nouvelle Chicane,
Tabac, the swimming pool and Rascasse; a 31-stop T-cam tour of the whole lap; the halo from
the T-cam, the cockpit, three-quarter, side, front, rear and close-ups of the pillar junction.

## Acceptance checks (`tools/gameplay-test.mjs`)

Cold launch (loading screen → menu with Drive and Settings) · the loading screen shows F1-27,
MAX VERSTAPPEN, ORACLE RED BULL RACING, MONACO GRAND PRIX and TIME TRIAL and fades out into the
menu · default camera is the T-cam · car spawns before the line with timing stopped · the
steering zone is exactly 20 % smaller than before (320 × 162 px vs 400 × 202 px on the
956 × 440 screen), bottom-left inside the safe area · touch targets kept away from the edges ·
steering starts anywhere in its zone and works while the throttle is held · **a right input
turns the steering wheel clockwise (as the driver sees it), the front wheels right and the car
right, at a 4.4 : 1 wheel-to-road-wheel ratio** · sliding the throttle thumb onto the brake
releases the throttle immediately · the brake pad is progressive (top 0.99, low 0.38) ·
released steering recentres · neutral
steering returns to exactly zero · a resting, trembling thumb gives exactly zero steering ·
throttle only: zero steering and the car holds its heading · page
gestures are prevented on the driving surface · timing starts on the first forward crossing ·
automatic upshifts (7 by Sainte Dévote) · HUD shows the gear · focus loss pauses the simulation,
freezes the timer and clears touches; Resume continues · a full lap is only recorded after all
checkpoints and a forward crossing · best lap saved locally · Fairmont hairpin taken in one
continuous turn at the full 23° lock · engine pulls through the tunnel (≈100 → 262 km/h, 2nd →
8th) · six individual downshifts into the Nouvelle Chicane · completed time displayed while the
next lap runs · cutting the Nouvelle Chicane shows "Lap invalid — corner cut." immediately ·
reversing over the line never starts a lap · Reset Car moves the car 8 m back to the centre line
facing the right way, keeps damage, invalidates the lap · glancing scrape on the pit wall at
~210 km/h: contact, slide along the wall, car continues · heavy frontal impact at 108 km/h breaks
the wing, crushes the nose and collapses the front suspension; the survival cell stops the car;
the run ends with Quick Restart offered · Quick Restart restores a repaired car at the start,
clears timing, keeps the personal best and the camera choice · personal best restored after a
fresh reload · portrait shows "Rotate your phone to play." · **both mirrors render the scene
behind the car into their render targets (non-uniform images) and the images change with the
surroundings (Sainte Dévote vs the Swimming Pool)** · no uncaught errors.

## Braking and traction (`tools/handling-test.mjs`)

The previous build locked the front tyres at the first instant of every stop, even at 290 km/h:
the *Standard* assist capped the brake demand at 1.06 × the available grip — above the 1.04
lock threshold — so the cap itself caused the slide, and trail braking spun the car (−32° /
−40°). That cap (an ABS-like aid) is gone. The tyres now carry wheel rotational dynamics: each
wheel's spin is integrated from drive, brake and tyre torques (semi-implicit, with the brake
holding a stopped wheel by static friction), so a lock-up happens only when the brake torque
really exceeds what the tyre can transmit. Line pressure builds over ~50 ms; the brake balance
is 57 % front at speed moving to 59.5 % at low speed; the rear brake-by-wire subtracts the
MGU-K harvest torque; load transfer comes from 15 ms-filtered accelerations; downforce scales
with speed², so the grip available for braking falls as the car slows — exactly when a real
driver releases pressure.

| Scenario (Standard assists) | Result |
|---|---|
| 290 → 0 km/h, full pedal | 4.65 g peak at 248 km/h, stops in 2.91 s / 94 m; fronts first lock at **189 km/h** (0.61 s in), car dead straight (0.0°) |
| 290 → 0 km/h, 70 % pedal | 3.47 g peak, first lock at **120 km/h**, straight |
| 200 → 0 km/h, 55 % pedal | 2.52 g peak, first lock at 75 km/h |
| 120 km/h, full pedal | fronts lock almost at once (0.10 s) — little downforce, no ABS; the car goes straight |
| Trail braking 180 km/h, full pedal + steering | heading +1.7°, max yaw rate 15.8°/s — no spin (was −32°) |
| Trail braking 120 km/h, 60 % + 0.4 steering | no rear lock, heading −3.8° — no spin (was −40°) |
| Standing start, full throttle | 43 km/h after 1 s, 144 km/h after 3 s, straight (traction control) |
| Corner exit 80 km/h, full throttle + steering | body slip 1.2°, 175 km/h after 2.5 s |
| Standing start, assists **off** | 2.1 s of wheelspin (slip up to 8.75), still straight, 125 km/h after 3 s |

In the game the brake pad maps the thumb height to pedal pressure (0.22 at the bottom edge to
1.0 at the top) and glows amber while a front tyre is locked, so the player can trail off the
pressure as the speed drops. The test driver (autopilot) threshold-brakes the same way a driver
would — it backs off when the front slip ratio passes the peak — and laps in 79.68 s with no
contacts.

## Steering wheel, hands and mirrors (visual checks)

* `tools/shots.mjs out wheelfront,wheelside,wheeltop,cockpit,tcam` with `steer=±0.3`:
  the wheel rotates anticlockwise for a left input and clockwise for a right input (as the
  driver sees it), the display and LEDs follow rpm and gear, both gloves stay on the grips and
  the arms stay attached through the full ±101° of wheel rotation.
* `tools/views.mjs out mirror-left-zoom,mirror-right-zoom,mirror-right-outside,mirror-right-front,mirrors-tcam,mirrors-cockpit,mirrors-chase-close`:
  each glass shows its own side of the car (rear tyre outboard, bodywork inboard), the barriers,
  grandstands and the road behind, upright and not left-right swapped; nothing crosses the
  line of sight to the glass. In the T-cam the mirrors sit at the lower corners as in TV
  footage; from the driver's eye they are ~55–65° off-axis, at the edges of the frame (as in
  helmet-camera footage).

## Road surface (visual checks)

`tools/views.mjs out road-ste-devote-brake,road-chicane-brake,road-chicane-top,road-hairpin-exit,road-casino-close,road-mirabeau-top,kerb-pool-close,kerb-rascasse-close,tunnel-mid-tcam`:
aggregate texture visible close up without shimmering further away (anisotropic filtering,
mipmaps), no visible 3 m repeat, soft rubbered racing line, braking streaks and lock-up marks
before the chicane / Sainte Dévote / hairpin, traction marks after the hairpin, saw-cut
patches, seams and covers, saturated painted kerbs, unchanged tunnel brightness. Overlays sit
6 mm above the road with polygon offset — no z-fighting at any distance checked.

## Halo markings: sharpness and shimmer (`tools/decal-shimmer-test.mjs`)

Shimmer is texture aliasing that shows when the camera moves by fractions of a pixel (vibration,
steering, bumps). In the rendered game the test renders each spot 16 times with sub-pixel
projection offsets (-0.5..0.5 px) and compares every frame with the unshifted frame resampled
at the same offset - what a correctly filtered image does under that motion. The mean residual
over the ~3,200-4,150 pixels the halo markings cover is the shimmer; references: the same
markings rendered 16x supersampled (practically alias-free) and without mipmaps (what shimmering
decals look like).

| Spot | Game | Supersampled ideal | Unfiltered |
|---|---|---|---|
| Sun, cockpit | 0.0363 | 0.0400 | 0.0749 |
| Sun, T-cam | 0.0661 | 0.0769 | 0.1484 |
| Shade, cockpit | 0.0416 | 0.0461 | 0.0862 |
| Tunnel, cockpit | 0.0352 | 0.0385 | 0.0726 |

The game is at (in fact marginally below) the supersampled ideal - mipmaps + 16x anisotropic
filtering - and half of the unfiltered value: the markings move smoothly instead of crawling.
They are also sharp: the marking atlas has 4,600 texels per metre against ~620 screen pixels
per metre at the markings' median distance from the driver's eye (0.46 m, helmet-camera field
of view; ~1,250 at the iPhone's 2x render scale), so they are never magnified.

## Lap check (`tools/lap-check.mjs`)

At 12 points round the lap, at racing speed (69-260 km/h), the T-cam, chase and cockpit views
are captured and a contact sheet is written. Both mirrors, read from the driver's eye, show a
live and varied image (luminance standard deviation 0.07-0.20, 11-16 distinct levels) that
changes from point to point, in the sun and in the tunnel: 12 / 12.

## Materials in sun, shade and the tunnel (`tools/material-check.mjs`)

The street scenery casts no shadows in this build (only the car and the tunnel do), so "in
shadow" means the car's faces turned away from the sun - lit by the sky and the street only -
and the tunnel. ID renders split each frame into navy paint (navy areas of the livery only),
exposed carbon, tyre rubber and the halo; the mean colours are compared as CIE Lab Delta-E
(2.3 = just noticeable):

| Light | paint / carbon | paint / rubber | paint / halo | carbon / rubber | carbon / halo | rubber / halo |
|---|---|---|---|---|---|---|
| Sun-lit side | 11.8 | 29.3 | 15.3 | 24.7 | 3.6 | 23.1 |
| Shaded side | 11.1 | 14.5 | 10.3 | 14.5 | 9.0 | 9.4 |
| Tunnel | 10.9 | 19.6 | 8.0 | 19.3 | 8.5 | 17.3 |

(The first tunnel measurement failed - paint / halo 2.7, carbon / halo 1.8 - because the tunnel
lit the car far less than its bright walls; the tunnel's reflection environment and lamp fill
were corrected to light painted walls and ceiling with lamp rows.)

## Performance

**Frame rate on an iPhone was not measured.** This session ran in a cloud container with no GPU
and no phone or computer attached, so the iPhone 18 Pro Max / Safari target could not be
verified. The only renderer here is SwiftShader (a CPU rasteriser): the built-in benchmark runs
at 0.6 FPS at 1912 x 880 there, which says nothing about a phone GPU. To measure on the device,
open `https://loyoso34.github.io/Monaco-F1-Mobile/?bench=1&cam=cockpit` (and `cam=tcam`) in
Safari: the result panel reports the device, the GPU, the render size, average FPS, 1 % low and
frame-time percentiles.

What was measured here (same container, `tools/perf-probe.mjs` and a per-pass breakdown at the
start straight, High tier):

| Per frame | Previous release (4bf8607) | Now |
|---|---|---|
| Draw calls, T-cam (main + shadow + one mirror) | 296 | 301 (main 167, shadow 57, mirror 78) |
| Draw calls, cockpit | 229 (mirrors off-screen) | 364 (main 219, shadow 60, mirror 85): the wider helmet-camera view now shows both mirrors, so a mirror renders every frame, and more of the street is in view |
| Car | 133 meshes, 66 k triangles | 124 meshes, 84 k triangles (new halo, tyre profile; decals now one atlas, merged per part) |
| Triangles, T-cam | 302 k | 347 k |
| Simulation + game logic | 0.42 ms avg | unchanged (no physics changes) |
| Memory over 3 laps + crash + restart | flat | flat |

Cost control: one decal atlas merged per car part (car transparent meshes 34 -> 13), the
driver / wheel / arms skipped by the mirror cameras (render layer 1), the mirror far plane at
320 m, the two glasses on alternate frames, no shadow-map update in the mirror pass, the wheel
display redrawn only on change, and adaptive resolution (Graphics = Auto) that lowers the render
scale and then the tier (smaller mirrors and shadow map) when the 60th-percentile frame time
exceeds 18.2 ms. The environment maps are half-float (linear filtering is core in WebGL 2 for
half float; 32-bit float filtering is not available on every phone), and the mirror targets
fall back to 8-bit sRGB where the GPU cannot render to half float.

## Still needs a physical-phone test

* **2026 performance pass on a real iPhone (Safari)**: tap Drive and drive into the tunnel on the
  first lap after a fresh load - no freeze either time; the loading time with the shader warm-up
  (first visit and a second visit, when Safari's shader cache helps); engine sound starting on the
  first tap with the audio graph built during loading; `?bench=1&cam=cockpit` twice for the
  frame times and the 1 % low.

* **2026 track-surface upgrade on a real iPhone (Safari)**: the frame rate in the cockpit view and
  the T-cam where the road fills most of the screen (the start straight, Beau Rivage, the harbour;
  `?bench=1&cam=cockpit` and `&cam=tcam`, twice); that the road shader (two rotated samples, the
  packed normal / roughness DataTexture, 16x anisotropic filtering) and the sun-shadow taps on the
  road compile and look the same under WebKit / Metal; shimmer on the far road at speed. If the
  1 % low falls under ~55 FPS, Graphics = Medium lowers the resolution and the shadow map; Low
  draws the road with one texture sample and no shadow map.

* **2026 visual overhaul on a real iPhone (Safari)**: the frame rate in the cockpit view at the
  harbour (chicane - Tabac - Swimming Pool) and at Beau Rivage, the busiest points measured here
  (`?bench=1&cam=cockpit`, twice); that the parallax facade shader (screen-space derivatives),
  the alpha-blended catch fences and the tunnel glare compile and look the same under WebKit /
  Metal; the touch controls with real thumbs (both mirrors and the wheel display should stay
  visible); the loading key art on the notch / Dynamic Island side.

* **2026 upgrade on a real iPhone (Safari / Home Screen app)**: the frame rate with the
  architectural city and the live car reflections (`?bench=1&cam=tcam` and `&cam=cockpit`,
  twice); the shader hooks (custom tone mapping, car-only sunlight, hemisphere share) compile
  under WebKit's ANGLE / Metal; the half-float reflection cube; the load time added by the
  shade bake; heat over a long session. If the 1 % low falls under ~55 FPS, Graphics = Medium
  halves the reflection cube and the shadow map.
* **Sustained 60 FPS on the iPhone 18 Pro Max** — not measured (no device, no GPU here). Run
  `?bench=1&cam=cockpit` and `?bench=1&cam=tcam` in Safari (twice: the first run warms the
  shader cache), and check Settings → Show FPS through the tunnel and during a crash. If the
  1 % low falls under ~55 FPS, Graphics = Medium halves the shadow map and shrinks the mirrors.
* **Half-float render targets on iOS Safari** for the mirrors (WebGL 2 with
  `EXT_color_buffer_float` / `_half_float`); without them the mirrors fall back to 8-bit sRGB
  targets automatically.
* **iPhone Safari specifics** — WebKit audio unlock on the first tap, `navigator.audioSession`,
  the AudioWorklet engine, home-indicator spacing, Add-to-Home-Screen full-screen mode.
* **Audio on phone speakers and headphones** — the mix was verified by spectral analysis and
  level measurement, not by ear. Listen for the engine character, shift cracks, downshift blips,
  tyre scrub under braking and the tunnel transition.
* **Thermal behaviour** over long sessions and real touch latency.
