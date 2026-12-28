# Mosslight review

## Lantern Run checks for v0.8.5

- Run `npm test` for the scoring, save and release checks. In the magnet tests, check a full-width pull from either side, a jump, a fork, an expired boost and reduced motion. The two visible copies at a fork must resolve to one pickup. Diamonds and other boosts still require direct contact.
- Build with `npm run build` and `node build.mjs --qa`. Start `node qa/server.mjs` and open the [cap replay](http://127.0.0.1:47027/#rush). Seed 2 checks the last tick before 60 seconds and the exact cutoff. Check the opening turn, pause, resume, retry, active boost timer and touch controls. Confirm that the floating signs disappear while obstacle and road markings remain.
- On the [minigame test page](http://127.0.0.1:47027/#lantern), verify hits, drops, saves and returning to the valley. The v0.8.4 score key and course revision remain in use.

## Lantern Run checks for v0.8.4

Run `npm test`, then `npm run build`, `node build.mjs --qa` and `node mobile/build.mjs --checks`. The following measurements apply to the v0.8.4 course and the local Windows laptop.

### Course and input checks

- Run `node qa/lanternMatrix.mjs 60 1 1000` at 30, 60 and 120 Hz by changing the first argument. Even seeds use the retry opening. Pass a failing seed and a count of 1 to reproduce it. Both routes completed all 6,000 twelve-minute scripted runs, with no hits, missed beats, rejected controls or course substitutions. Each frequency covered 1,318,086 slots and 4,803,422 lanterns. The node tests also check 10,000 joins in each difficulty band.
- Run `node qa/lanternOpenings.mjs`. Across 1,000 fresh seeds, 462 first turns went left and 511 started with a jump. First turns arrived at 25.6–38.1 seconds, second turns at 39.3–54.1 and rapid sequences at 56.5–70.0. The minimum separation between introductions was 9.16 seconds. The route planner produced 154 distinct first-eight command sequences. The most frequent occurred 29 times.
- Run `node qa/lanternWindows.mjs` to sweep both presses in simulation ticks, including 250–450 ms between actions, six speeds, mirrors, entry lanes and adjacent moves. The four numbers per sample are delay, minimum lead, maximum lead and remaining span after four ticks of margin on each side. With 300 ms between inputs, common usable spans were 150 ms for jump-turns, 183 ms for slide-turns, 100 ms for jump bends and 183 ms for slide bends. Slower follow-ups can miss the exit.
- Run `node qa/lanternPacing.mjs 100 60`. The two guided routes kept all three hearts. Skipping every ninth instruction ended all 100 runs at a median of 38.0 seconds. The final minute averaged 92 minimum moves, just below the proposed 95–110 range. The timing and join checks take priority over increasing density. The new introductory budget is 49 objects in the first 30 seconds. Shared bodies count once.
- Test both sides of equal forks, optional diamonds, missed lantern visibility, cancellation on a hit, the 500-chain total of 27,370 and old saves through v0.8.3. Daily uses UTC. Drills and last-section practice are unranked. Repeat at all three display rates to compare ghost and replay state, including queued inputs and road rebases.

### Presentation and endurance

Use the isolated `#playtest` session on the QA server. Hold the seed constant and change one option at a time. Set `course=old` to omit challenges, `tiers=old` to cap the multiplier at five, `scenery=old` for short scenery cycles, or `cues=old` to compare the previous action timings. Select trial boosts individually under Drills.

Headless Edge passed 180 cap checks, 56 minigame checks and 102 mobile controls. The same replay crossed all five graphics presets in two layouts with normal and reduced motion. Each configuration contributed 60 warm frame intervals. Median intervals ranged from 8.3 to 8.4 ms, p95 from 8.5 to 8.6 ms and p99 from 8.5 to 25 ms. None exceeded 33.3 ms. Peak draw calls per configuration ranged from 44 to 45. The desktop, mobile portrait and mobile landscape offline openings each measured 8.5 ms p95.

In a separate emulated portrait session, 20 retries held the initial geometry count steady. Two accelerated runs simulated 30 and 60 minutes with one rendered frame every six game seconds. Both completed without damage or missed lanterns. The larger sampled JS heap peak was 401 MiB for the full QA page. Texture count settled at 59 after the first tour. These are sampled observations. They do not measure sustained battery use or real phone frame times.

For manual verification, compare matched seeds with new and returning players. Include reduced motion, muted play, phone speakers, headphones, and a low-power physical phone. Record the first missed cue, the input and pose timestamps, the first cleared turn and the time to 5×. Those human sessions and hardware measurements remain outstanding.

## Lantern Run checks for v0.8.3

Run `npm test` for the regression suite. Run `node qa/lanternPacing.mjs 100 60` at 30, 60 and 120 Hz by changing the last number. Each frequency replays 100 twelve-minute courses both with and without boosts. A third pass deliberately skips every ninth instruction.

| Elapsed time | Speed at end | Slots/min | Median ordinary gap | Objects/min |
| --- | ---: | ---: | ---: | ---: |
| 0–30 s | 9 m/s | 40 | 1.44 s | 99.78 |
| 30–90 s | 11.5 m/s | 45 | 1.33 s | 112.13 |
| 90–180 s | 13.5 m/s | 50 | 1.20 s | 112.41 |
| 3–5 min | 15.5 m/s | 54 | 1.11 s | 135.47 |
| 5–8 min | 17 m/s | 57 | 1.05 s | 141.11 |
| 8–12 min | 17 m/s | 60 | 0.99 s | 149.33 |

The first contact is at 1.90 seconds. Linked turns and split logs each reserve two slots. A rapid pattern reserves one per move. A wide pit or trunk counts as one physical object. Two beams in the same roof count as two objects with a single penalty. A pattern straddling the twelve-minute cutoff can move one slot across it.

### Course and scoring checks

- Run `node qa/lanternMatrix.mjs 60 1 1000` to replay seeds 1–1,000 at 60 Hz. The last two arguments are the first seed and count. Even seeds use the retry opener. Both drivers use public controls and wait 300 ms before the second swipe. Reproduce a failure with its seed and a count of 1.
- Require all six bands, all three entry lanes at new groups, 10,000 validated joins per band and zero rejected patterns. The ordinary obstacle sweep covers 7–17 m/s in 0.05 m/s steps.
- Exercise 648 pit cases, 12,960 linked turns and 1,296 cases for each of four rapid patterns. Check mirrored layouts, four input phases, early and late presses, wrong moves, recovery, active boosts and road rebasing.
- Check every tier boundary, missed and cancelled lanterns, the shared beat at forks, guard breaks, Gold, magnet pulls, ties, a failed save and transfer of `infinite`, `rush`, `surge`, `flight` and `v083`.
- Run two seven-minute cycles on a simulated audio clock with three trips to the minigame. Check tempo limits, warning attenuation, mute, decoding errors and the order of Mix. See [music notes](assets/MUSIC.md) for the source and tuning.

### Playtest and display checks

Build the local QA page with `node build.mjs --qa` and run `node qa/server.mjs`. The QA page uses an isolated session with no browser save. Try the [three-minute approach](http://127.0.0.1:47027/?start=180#playtest) or [eight-minute pace](http://127.0.0.1:47027/?start=480#playtest). Retry repeats the seed.

- Use `seed` and `quality` to repeat a course. Compare `rate=24` and `rate=30` with `cap=12.5`, then compare `cap=15.5` and `cap=17` at the same cadence. `motion=0` disables moving hazards. Values 1–3 add logs, carts and crossing crates, then banners. `rewards=0` removes boosts.
- `#rush` runs the cap replay across five presets, two layouts and both camera settings. It suspends a slide and counts rejected commands, contacts, score, pickups and 60 warm frame intervals per configuration. `#lantern` covers menu entry, Drop, hearts, the Festival reward and returning to the same world position.
- `#surfaces` captures the meadow with and without the HUD, the waterfall from above and at water level, the wet Orchard House path, the reading desk and the hearth in Ultra and Anime.
- On a physical phone, compare the first four minutes on the same seeds, then repeat the cap run with sound off and the camera reduced. Verify the rolling log width, both pit edges and the exit lane before take-off. Record the first hit, missed cues, failed inputs and reason for retrying. Ask new and returning players to identify lane centres and flag any warning they could not read in time. Record device, preset, seed and run time for each issue.

### Local verification for v0.8.3

All 260 automated tests passed. The 1,000-seed run covered 1,318,014 slots and 4,998,092 collected lanterns across 2,000 runs. There were no hits, missed lanterns, blocked inputs or substitutions. The 100-seed pacing check passed at all three display rates. Each deliberately error-prone player lost all three hearts, with median survival of 36.1 seconds. These are scripted results.

Headless Edge passed 102 touch checks, 80 cap checks and 56 Lantern Run checks. Across all five graphics presets, both layouts and both camera settings, the same 65-second replay ended with 10,995 points, 241 lanterns and three hearts. Both linked exit previews were readable at least 1.6 seconds before contact in that replay.

| Sample | Intervals | Median | 95th percentile | Over 50 ms |
| --- | ---: | ---: | ---: | ---: |
| Cap replay, 20 configurations | 60 each | 8.3 ms | 8.4–8.5 ms | 0 |
| Desktop file, 1280 × 720 opening | 60 | 8.3 ms | 8.4 ms | 0 |
| Mobile file, 390 × 844 emulated touch opening | 60 | 8.3 ms | 8.4 ms | 0 |
| Mobile file, 844 × 390 emulated touch opening | 60 | 8.3 ms | 8.4 ms | 0 |

Edge’s offline audio renderer checked 24-second excerpts of the piano transition and the run at 7, 11.5 and 17 m/s. All four stayed below clipping. Physical phone benchmarks, human difficulty reports and a full listening session remain outstanding.

The benchmark tables below describe the original v0.7.0 builds.

## Release checks for v0.7.0

Use `npm test` for the full suite and `node qa/pacing.mjs` for the fresh-profile route through the castle to Guardian Bloom. The route derives the simulated stride and checks the selected interaction before entering a portal.

Build the instrumented edition with `node build.mjs --qa` and run `node qa/server.mjs`. Open the local game with one of these fragments.

| Route | What to look for |
| --- | --- |
| `#postcards` | All ten projects, twelve lot positions, portrait and landscape, orbit and height extremes, both animal animations, the print mount and JPEG retention after freeing a slot. |
| `#sections` | Room lighting, shadows and rendering buffers across five presets. |
| `?switch=1#profile` | First response, family slices, cancellation, staging bytes, shader preparation, bind, first draw and early photo retake. GL call times measure CPU submission. |
| `?extended=1&frames=90#profile` | Short comparison of estate, boarding, festival, dragon and storm. Review simulation, drawing, individual passes, GPU query availability, pressure and buffer size together. |
| `#residency` | Ten Anime round trips through the six regions, homestead, cottage, castle and meadow. Compare geometry IDs, textures and programs alongside the visible upload count. |
| `#lantern` | Five graphics modes at desktop and portrait sizes, 90 warm frame intervals per sample, draw calls, retries, suspension, reward and return to the village. |

The runner uses 120 simulation steps per second. Tests include 10,000 seeded section joins per Infinite speed band, an extended run at the speed cap and identical input timelines at 30, 60 and 120 Hz. The validator caches equivalent crossings. A lane change during a jump or slide keeps the vertical timer running.

For touch QA, build `node mobile/build.mjs --checks` and serve that file at `/controls` on an isolated origin. Start at 320 × 568, rotate through 390 × 844, 844 × 390 and 1024 × 768 when prompted. Toggle full screen twice, tap Save postcard, start Practice and swipe up then left. Use a clean browser profile so testing never affects player saves.

Short local runs and emulated viewports are regression checks. Before making device performance claims, repeat the same seed, weather, room and camera route at matched buffer sizes on target hardware. Record long runs separately from first visits. Include sustained mobile temperature and resolution recovery checks.

## Local verification on AC power

The desktop build and the touch build ran in separate headless Edge sessions on Windows with Intel Iris Xe graphics. Tests used isolated browser profiles. The touch viewport was emulated on this computer. No physical phone or thermal result is implied.

The 227 automated tests passed. A fresh pacing run reached Guardian Bloom. Browser checks covered 115 destination cases, 64 postcard checks, 99 mobile control checks and 20 Lantern Run checks. Two tabs also raced for the last IndexedDB slot. A forced replacement abort preserved the original print.

### Lantern Run

The following samples use 90 warm animation intervals at each size. All times are milliseconds. The mobile build also ran separately at a 390 × 844 CSS viewport with a 300 × 650 drawing buffer. Its measured p50 was 8.3 ms, p95 was 8.4 ms and no interval exceeded 50 ms.

| Preset | Viewport | Buffer | p50 | p95 | p99 | Over 50 ms | Draw calls |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| performance | 1280 × 720 | 858 × 482 | 8.3 | 8.4 | 24.9 | 0 | 34 |
| performance | 390 × 844 | 261 × 565 | 8.3 | 8.4 | 8.5 | 0 | 35 |
| balanced | 1280 × 720 | 1075 × 605 | 8.3 | 8.4 | 8.5 | 0 | 34 |
| balanced | 390 × 844 | 328 × 709 | 8.3 | 8.4 | 8.5 | 0 | 35 |
| high | 1280 × 720 | 1280 × 720 | 8.3 | 8.4 | 8.5 | 0 | 34 |
| high | 390 × 844 | 390 × 844 | 8.3 | 8.4 | 8.5 | 0 | 35 |
| ultra | 1280 × 720 | 1280 × 720 | 8.3 | 8.4 | 8.5 | 0 | 34 |
| ultra | 390 × 844 | 390 × 844 | 8.3 | 8.4 | 8.5 | 0 | 35 |
| anime | 1280 × 720 | 1280 × 720 | 8.3 | 8.4 | 16.6 | 0 | 34 |
| anime | 390 × 844 | 390 × 844 | 8.3 | 8.4 | 8.5 | 0 | 35 |

### Matched world scenes

Each cell shows the p95 interval in ms for v0.6.0 (0e0378b) → v0.7.0. Both ran on AC power with a 1280 × 720 HUD, the same scene setup and 90 samples after warm-up. Entry and diagnostic passes are outside the sample window. These short single passes can reveal stalls but cannot establish a sustained speedup.

| Preset | World buffer | Estate | Castle | Festival | Dragon | Storm |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| performance | 858 × 482 | 8.4 → 8.4 | 8.5 → 8.4 | 41.7 → 33.3 | 50.0 → 33.3 | 50.0 → 41.6 |
| balanced | 1075 × 605 | 16.7 → 16.7 | 25.0 → 8.5 | 133.4 → 25.1 | 691.2 → 33.4 | 149.9 → 33.5 |
| high | 1280 × 720 | 57.7 → 16.8 | 16.8 → 16.7 | 33.4 → 33.3 | 41.7 → 41.7 | 41.8 → 41.7 |
| ultra | 1280 × 720 | 16.7 → 16.9 | 16.8 → 16.8 | 33.3 → 33.4 | 50.0 → 41.8 | 41.8 → 50.0 |
| anime | 1280 × 720 | 16.7 → 17.1 | 16.7 → 24.9 | 33.3 → 58.3 | 41.7 → 58.4 | 41.7 → 91.4 |

### Additional Anime comparison

The all-preset sweep above contained unusually slow samples in different places on each build. The 691.2 ms Balanced dragon interval is the p95 of one noisy reference run. It should not be used to estimate a performance gain.

These follow-ups restricted the extended route to Anime, using 180 warm intervals per scene at 1280 × 720. The two game builds ran in the order shown. Numbers are p95 frame intervals in ms.

| Scene | v0.6.0 | Revised | Revised | v0.6.0 |
| --- | ---: | ---: | ---: | ---: |
| homestead | 16.7 | 16.7 | 16.7 | 16.8 |
| boarding | 16.7 | 16.7 | 16.7 | 16.7 |
| festival | 25.2 | 25.1 | 25.1 | 25.1 |
| dragon | 33.4 | 33.4 | 33.4 | 33.4 |
| storm | 33.6 | 41.7 | 41.7 | 41.7 |

The follow-up runs did not reproduce the 91.4 ms Anime storm interval. The revised storm still took 41.7 ms at p95 in both repeats. Both recorded 33.4 ms on the dragon route. Allow for variation between runs when comparing these timings.

### Repeated visits

The seven-trip resource check passed on both full sweeps. In the Anime-only comparison, the first v0.6.0 run and second revised run each gained one uploaded geometry on trip four and failed the strict check. Both held steady for the remaining trips. The other two runs passed.

On a separate 22-trip trace through the six regions, homestead, cottage, castle and meadow, the ten late uploads were six butterfly meshes, a yawn and three eyelid meshes. The last appeared on trip 13. The GPU count held at 503 through trip 22. The separate ten-trip test counted the geometry IDs present in the scenes, including hidden poses, before culling. All ten trips used the same 986 IDs, 49 textures and 102 shader programs. These counts do not measure process memory or GPU bytes.

### Live graphics changes

Each triplet reports the next frame, full settlement and longest observed main-thread task in milliseconds. The first High switch includes the early shutter and retake check. The rapid sequence ends on Anime after Balanced, Ultra and Performance.

| Run | v0.6.0 | v0.7.0 |
| --- | ---: | ---: |
| High | 312 / 4145 / 267 | 199 / 3982 / 365 |
| Performance | 24 / 1779 / 0 | 37 / 4742 / 80 |
| Rapid | 3597 / 7128 / 90 | 128 / 6014 / 181 |

The first High switch still exceeds the 250 ms task target. The settings label is updated on selection while textures prepare. The next-frame measurement includes drawing and does not measure the label alone.

## Five-preset reference after the event fix

Run `node build.mjs --qa` and `node qa/server.mjs`, then open `http://127.0.0.1:47027/#profile`. The results go in `qa/captures/report.json`. Use `?frames=48#profile` for a smoke test, `?follow=1#profile` for the moving boom and `?isolate=1#profile` for water and pool controls. These switches affect only the QA page. The fixed path uses 260 preparation steps, a 24-frame warmup and the same sinusoidal yaw for the wet and dry bridge. Readback, pictures and pass diagnostics are outside the timing window.

The following reference recorded 1,000 delivered intervals per row at game commit c64582e in headless Chrome 159, WebGL 2, ANGLE D3D11, NVIDIA RTX 4070 Laptop GPU. HUD dimensions were 1280 × 720. Measurements are in milliseconds. The last column counts intervals longer than 33.33 and 50 ms. This is a baseline on one computer. Browser scheduling and other work can affect the tails.

| Preset | Scene | World buffer | p50 | p95 | p99 | Stalls |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| performance | meadow | 858 × 482 | 4.2 | 8.4 | 12.4 | 0 / 0 |
| performance | bridge | 858 × 482 | 4.2 | 4.3 | 8.4 | 0 / 0 |
| performance | wet | 858 × 482 | 4.2 | 4.3 | 4.5 | 0 / 0 |
| balanced | meadow | 1075 × 605 | 4.2 | 8.4 | 8.5 | 0 / 0 |
| balanced | bridge | 1075 × 605 | 4.2 | 8.4 | 8.5 | 0 / 0 |
| balanced | wet | 1075 × 605 | 8.3 | 12.5 | 12.6 | 0 / 0 |
| high | meadow | 1280 × 720 | 4.2 | 8.4 | 8.5 | 0 / 0 |
| high | bridge | 1280 × 720 | 4.2 | 8.4 | 12.4 | 0 / 0 |
| high | wet | 1280 × 720 | 8.3 | 12.5 | 12.6 | 0 / 0 |
| ultra | meadow | 1280 × 720 | 4.2 | 8.4 | 8.5 | 1 / 1 |
| ultra | bridge | 1280 × 720 | 4.3 | 12.5 | 12.6 | 0 / 0 |
| ultra | wet | 1280 × 720 | 8.3 | 12.5 | 16.1 | 0 / 0 |
| anime | meadow | 1280 × 720 | 4.3 | 8.5 | 12.5 | 0 / 0 |
| anime | bridge | 1280 × 720 | 8.3 | 8.5 | 12.5 | 0 / 0 |
| anime | wet | 1280 × 720 | 8.3 | 12.5 | 12.6 | 0 / 0 |

The JSON separates CPU submission from delivered intervals. Pass diagnostics are a single draw with timer queries where supported. A null GPU result means unavailable. The main pass includes near shadows, which also have separate nested CPU counters. A cached atlas may need no submission. Do not sum nested costs. Repeat on a real phone and in the Windows app before generalising to those devices.

## Story character review

Run `node build.mjs --qa` and use the capture server with `#cast` to render the six visitors, young Sophie, Haku’s dragon and winged Howl from four angles. Inspect faces from the side, clothing seams, the back of the hair and the wing roots. Compare with the same poses in the previous build.

On the story route, approach Chihiro with her quest active. The glow should ease away from her face as you enter talking range. Visit Calcifer wearing a tall hat and check that his eyes remain visible at the hearth. Check the two flights, Sophie’s transformation, village walks and the evening festival. Test the Anime preset as well as standard lighting.

## Anime sky, framing and scenery

Choose **Settings → Graphics → Anime**. From Sunbell Meadow, face the windmill and follow the lantern path. Walk up to a crate, step back across the flowers and watch its handle and the hanging leaf tag. Turn toward the ridges from the bridge. Try rain at dusk and a winter night at the house.

### Art direction

- The [Hong Kong Heritage Museum layout exhibition](https://www.info.gov.hk/gia/general/201405/13/P201405130561.htm) describes how layout coordinates camera, characters and scenery. Keep the player centred horizontally and lower in the walking frame so the mountain, sky and next destination are visible together. Ease out the extra framing when aiming down, zooming in or using the garden.
- The [Ghibli Museum colour study](https://www.ghibli-museum.jp/en/exhibitions/013128/) discusses how a small palette expresses material, weather and time. Use large, stable shapes of light on the coat, keep the belly markings crisp and cool the surrounding colours in showers. Let the ears lead the idle head turn.
- [Kazuo Oga’s sunset lighting study](https://www.ghibli.jp/ged_01/10log/000387.html) describes a bright centre surrounded by warm colour. The sun disc, cloud highlights, light shafts, water and shadow direction share the outdoor key. The [director’s notes on painted skies and damp surfaces](https://www.ghibli.jp/ged_02/20director/000291.html) informed the soft cloud undersides, moist distance haze and subdued colours in the rain.
- The [Ghibli Museum background exhibition](https://www.ghibli-museum.jp/en/exhibitions/013790/) discusses light and the interaction of water, paper and paint. Keep a few precise accents against broader strokes. The new cloud banks use a generated tile with opposing tones, two low layers and a separate high veil. Near objects retain normal and roughness detail, with gentler reflections in the distance.

### Camera and resource checks

Compared the Anime preset at 1280 × 720 on an Intel Core i7-13700HX and NVIDIA GeForce RTX 4070 Laptop GPU using headless Chrome 159, WebGL 2 and ANGLE D3D11. For this comparison both pages were loaded and only one was advanced at a time. The QA builds share the same harness and assets. The baseline uses the renderer and camera from commit `70d17c9`.

At (0, 48) in the meadow and (25, 30) in the rain, lock the clock, advance 260 ticks, and replay the same camera transform for both versions. Orbit at radius 7.6 and height 1.45 above a target 1.82 above ground. Use yaw 0 and 1.39 radians respectively, plus `0.24 * sin(i * PI / 24)`. After one warmup sweep per version, alternate four sweeps per build in ABBA BAAB order. For each sweep, advance one 1/60 second simulation tick per frame from i = −18 to 48 and count the 48 delivered frame intervals after i = 0. This isolates rendering from changes to the follow camera. The regular `#anime` route below also exercises the live follow camera.

| Scene | Build | Mean ms | Median ms | p95 ms | Geometry count | Texture count |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Meadow | Before | 12.41 | 12.5 | 16.5 | 276 | 43 |
| Meadow | Updated | 11.95 | 12.5 | 16.4 | 277 | 44 |
| Rain | Before | 16.26 | 16.2 | 22.1 | 301 | 47 |
| Rain | Updated | 15.53 | 15.1 | 21.1 | 302 | 48 |

Each row covers 192 intervals. Load and browser scheduling affected timings across runs. Treat the small differences as within run variation. The counts come from the last frame of each group.

In the separate full Anime route, Chrome's post-collection JavaScript heap went from 37.25 to 37.36 MiB and backing storage from 232.08 to 235.43 MiB. The new 1536 × 224 RGBA cloud texture costs about 1.75 MiB with mipmaps and is created on first outdoor use. Twelve High/Anime round trips settled at 266 geometries, 44 textures and 120 programs with no growth. Before this change the same test settled at 264, 43 and 119. GPU driver allocation, physical phone thermals and native Windows WebView2 performance remain unmeasured.

The updated Anime route passed 35 checks. With the simulation frozen, sampled horizon and overhead views at 15° intervals returned to their starting frames with mean absolute green-channel difference 0/255. The largest adjacent change in sampled mean green was 5.04/255 near the horizon and 1.88/255 overhead. These are continuity checks on this camera path. Visual review found no obvious seam, banding or exposure jump in the captured views. The first crate at offsets 2.7, 7 and 16 used 17,346, 7,014 and 5,982 vertices. Its relief, plank grain and bindings stayed aligned. The middle model retains the tag and grip, and the far model drops them. A small detail change can still be visible at the transition.

The project build, 191 automated tests, 257 desktop gameplay checks, touch smoke test and 304-step phone journey passed. Revisiting High now resets the previous preset's detail choice immediately. Hitting a crystal still starts the chipped model at base detail before the 110 ms settling period. These behaviours have a dedicated regression test.

## Original Anime graphics review (v0.5.24)

Run `node build.mjs --qa`, then `node qa/server.mjs`. Open [the Anime review](http://127.0.0.1:47027/#anime) in an isolated browser profile. The route writes matched High and Anime frames and a JSON report in `qa/captures`. Leave the tab visible during timing.

The route passed 31 checks in headless Chrome with hardware WebGL 2 on an NVIDIA GeForce RTX 4070 Laptop GPU via ANGLE D3D11. Each row covers 96 frame intervals at 1280 × 720, across two camera sweeps in opposite preset orders. Each sweep excludes 18 warmup frames. Costs are the last frame's renderer counters including shadows and active mirrors. These short runs measure delivered frame intervals, including browser scheduling. They do not isolate GPU time or include first-use shader compilation.

| Scene | Preset | Mean ms | Median ms | p95 ms | FPS | Draw calls | Triangles |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Summer meadow | High | 16.58 | 16.6 | 20.9 | 60.3 | 953 | 4,210,623 |
| Summer meadow | Anime | 17.92 | 16.7 | 24.7 | 55.8 | 952 | 4,210,201 |
| Summer meadow | Ultra | 18.14 | 16.8 | 21.1 | 55.1 | 954 | 4,312,447 |
| Rain at the bridge | High | 23.44 | 24.8 | 29.3 | 42.7 | 1,351 | 5,337,330 |
| Rain at the bridge | Anime | 22.61 | 21.0 | 25.2 | 44.2 | 1,343 | 5,336,306 |
| Rain at the bridge | Ultra | 24.00 | 24.9 | 29.4 | 41.7 | 1,354 | 5,449,635 |

At a paused simulation tick, returning to each of the four earlier presets changed the average channel by less than 0.001 on a 0–255 scale. After the normal detail transition settled, all 12 High to Anime round trips held steady at 264 geometries, 43 textures and 119 programs. The test also checks material identity, jumping, landing, walking, entering Orchard House and rendering three separate interiors. Transparent effects, eye details and HUD art keep their own shaders.

Selection and reload were checked in the standalone page and touch build, including a WebGL context with both floating-point colour-buffer extensions masked. Real phone thermals, native Windows WebView2 performance and extended play sessions remain unmeasured.

## v0.5.0

All [159 automated tests](qa/test-results.txt) passed. The desktop WebGL route passed 253 checks in Edge, including tree felling and replanting. The touch routes passed 113 journey checks, 44 village checks and 28 photo journal checks in an emulated 390 × 844 viewport.

### Save compatibility

The website and the desktop and touch HTML builds each reopened progress in an isolated Edge profile. For each edition we loaded a sample valley in v0.4.18, swapped in the new build at the same address and exported the result. Progress, story steps, inventory, clothing, options and best time survived. A second reload retained the seed count. In Edge, a numbered copy of each download also found the existing seed count. Importing the original JSON backup into the numbered copy and reloading preserved the same fields. Other browsers and file managers can isolate local files. The website check used the Pages build at a local test URL. [World IDs](qa/worldIds.test.mjs) checks the ordered locations and types of all 495 saved objects against v0.4.18. [Transfer tests](qa/transfer.test.mjs) cover both storage namespaces, previous records, failed writes and recovery.

### Rendering checks

Run `node build.mjs --qa` and `node qa/server.mjs`, then open the following routes at `http://127.0.0.1:47027/`. The server writes the images and report in `qa/captures`. Save each report before starting the next route.

- `#eyes` renders all three characters at night in four presets. Changing the eye material changed zero pixels above or below the eye band at the test threshold in all twelve comparisons.
- `#visual` captures the meadow, trail, forest, village, bridge and house. All six checks passed.
- `#presets` runs the same brook view with six warmup frames and 20 measured frames per preset. It waits for the GPU at each frame. The report includes active detail counts, draw calls, triangle counts, texture counts and the estimated size of the managed maps with mipmaps.

Three alternating runs of each build in Edge on Intel Iris Xe, using the median of each run's median and p95 in milliseconds, gave the following results. Frame times varied across runs. These are short comparisons on this PC.

| Preset | Render size | v0.4.18 median / p95 | v0.5.0 median / p95 | Managed maps (MiB) |
| --- | --- | --- | --- | --- |
| Performance | 670 × 409 | 22.1 / 26.7 | 21.9 / 23.6 | 7.5 |
| Balanced | 840 × 512 | 30.85 / 33.4 | 28.3 / 30.8 | 23.25 |
| High | 1000 × 610 | 36.85 / 38.4 | 32.1 / 33.9 | 29.67 |
| Ultra | 1000 × 610 | 39.25 / 41.7 | 31.9 / 33.8 | 53.67 |

All four presets reported 45 textures at the brook. High and Ultra still exceeded 33.3 ms at p95 on this machine. The memory figures cover the upgraded map families only. Physical phones, a non-HDR phone, thermal behaviour and 15-minute performance loops remain unverified.

## Earlier reviews

The Saves update passed 99 automated tests, the [two-way browser transfer](mobile/transfer-check.js) and 95 mobile journey checks, including an export after the festival. The [save tests](qa/transfer.test.mjs) cover invalid data, recovery and a forced failure at each storage write. The browser transfer uses simulated files and isolated storage. A separate desktop browser check confirmed a JSON download. Physical phone file pickers were not tested.

The four-season mobile update passed the touch route and 94 journey checks in a desktop browser. [The upgrade test](http://127.0.0.1:47037/upgrade) uses the review build and local test server described in the mobile guide. It passed seven checks for a synthetic v0.2.0 save, including saved items, story progress, companions, preferences and writing the next save. The test uses isolated storage.

## v0.2.0

Tests cover movement, quests, saves, farming, object placement, the shop, the wardrobe, touch gestures and adaptive graphics. Run `node --test qa/*.test.mjs mobile/*.test.mjs` after installing the dependencies.

The phone checks ran in WebGL at 390 × 844 and 844 × 390. The first route used a fresh isolated save and exercised the four graphics presets, travel, the first crate, collecting its seeds, regrowth, movement, the jump button, cancellation, the hide-and-seek countdown and both floor plans.

The extended [mobile route](mobile/playtest.js) passed 94 checks in each orientation. It uses the [story scenarios](qa/valleyRoute.js) with on-screen buttons, simulated touches, time acceleration, supplied currency and materials, a previous hide-and-seek win and shortcuts to encounters. Coverage includes all twelve purchases, saving and removing outfits, crafting, gardening, recovering a fence, companion preferences, six friendships, the flight course, the market and the festival.

The [mobile guide](mobile/README.md#build-and-review) describes both runs. Physical phone performance varies by browser, chip and temperature. These checks use browser viewports and do not measure native phone frame rates or battery life.

The Windows package embeds the same standalone desktop HTML. For build instructions see the [Windows guide](desktop/README.md).

## Seasonal photography

After building both editions, run `node mobile/build.mjs --checks` and `node mobile/test-server.mjs`. Open `http://127.0.0.1:47037/album` in a WebGL 2 browser. This isolated test visits twelve camera positions, checks zoom and JPEG capture, saves all pages, exports the album and tries on both earned hats. The `/transfer` test takes a real photograph and checks that it survives a phone to desktop round trip. The `/upgrade`, `/journey` and `/check` routes cover old saves, progression and touch actions.

For manual review, rotate the phone on the journal and preview screens. Check that a retake needs confirmation, a shot of empty sky cannot earn credit and a full-sized download omits buttons. Check the tree in Sunbell Meadow before and after harvesting, restoring and switching between Winter and Spring.

### Puddle capture experiment and Highlands framing

Run `?isolate=1&pairs=1&frames=40#profile` for fixed-pose ABBA samples at four angles. The report pairs the full mirror with an integer scissor derived from the recentered ground grid, wetness mask, plane height and shader distortion bounds. It includes the active rectangle, GPU query where supported, changed colour channel count and largest 8-bit difference. Use `?isolate=1&bounds=1#profile` for longer prototype runs. The regular game retains the full mirror. On an RTX 4070 Laptop GPU the window sometimes saved pixels but pass times overlapped and some Ultra angles retained the whole target. Frozen frames varied by up to one channel step even on full-versus-full draws.

Use `#highlands` to review the walking house from the approach, workshops, exhaust stacks, twilight meadow and boarding bell. Check steam origins, unobstructed controls and shadows in addition to the automated stride check.

## Homestead and travel review for 0.6

Build with `node build.mjs --qa`, run `node qa/server.mjs` and open
`/?extended=1&frames=90#profile`. This isolated session fills the farm,
boards via the bell, visits the festival crowd and flies both routes. It records
entry time, frame intervals, CPU submission times, peak interval, scale,
pressure samples and renderer counts. Seven return circuits check for growth.
Use `/?switch=1#profile` to test the live preset scheduler and early shutter.
The normal reference route still builds its maps synchronously.

At ca2c966 with this test harness, Chrome 159 headless, Windows, RTX 4070
Laptop GPU via D3D11, 1280 × 720 HUD, the p95 frame interval in ms after
18 warmup frames was as follows. Each cell covers 90 intervals.

| Preset | Full estate | Castle interior | Festival | Dragon | Storm |
| --- | ---: | ---: | ---: | ---: | ---: |
| Performance | 4.3 | 4.4 | 12.7 | 16.5 | 16.7 |
| Balanced | 4.3 | 4.3 | 12.7 | 20.9 | 20.9 |
| High | 4.4 | 4.3 | 12.7 | 20.9 | 21.0 |
| Ultra | 4.3 | 4.3 | 12.6 | 20.8 | 20.9 |
| Anime | 4.3 | 4.4 | 16.7 | 20.8 | 25.0 |

No sampled interval exceeded 50 ms. Entry work is separate. The longest
castle setup was 6.54 seconds including travel, an exterior render, opening
the dialogue and first interior draw. The seven circuits reported 556
geometries on the first visit and 557 on all subsequent visits. These are
browser measurements. Repeat on physical phones and in installed WebView2
before extrapolating performance. A cold Performance to High switch with a
photo during preparation reached its next frame in 248 ms and fully settled
in 1.58 seconds. Four rapid changes ending on Anime took 4.10 seconds to
settle with one 2.40 second main-thread task. Shader startup still warrants work.

Run `node qa/regionBuffers.mjs` for separate expanded and indexed processes.
On Node 26, the eight newly indexed route buffers fell from 14,529,888 to
6,994,248 bytes. Median construction after one warmup was 779 versus 712 ms.
Process peak RSS growth across four passes was 120,520 versus 104,908 KiB.
RSS includes Node and temporary allocations. The buffer totals count only
the landscape geometry. The static tests compare expanded attributes byte for byte.

For the complete build use `/#sections` to follow each preset through the valley,
Orchard House, Woodland Village, story rooms, homestead, cottage, all six
regions and back outside. The test checks the active render target, shadow
source, drawing buffer and WebGL errors at every stop. Ultra and Anime
also save comparison images. Use `/#postcards` to exercise all four seasons,
a blank gallery, a full estate and the close-and-return path. This route
uses an in-memory gallery to protect player photographs.

## Living Valley routes

Use `#living` on the QA page to exercise the post-shower invitation, reservation, minigame return, photo and cottage. Use `#overlooks` to capture the four landmark cameras at each preset. These render checks include portrait and landscape work. They do not establish frame times on a phone. Repeat the same routes on hardware for sustained timing, thermal and touch checks.

Use `#homes` to build a furnished village home, change the frontage and garden edge, move furniture by a quarter metre, undo and reapply a pattern, light a fire and inspect the trophy shelf. Check the inventory again after moving and dismantling a home.

## Beyond the Heart Tree

Use `#seasons` on the QA build for eight playable rooms and the gathering. This route exercises the Guardian link, muted input, portrait and landscape rendering, the train, a removable photo, Lantern Run return, ceremony replay, the D5 plot, the original ending and two successive exits. The mobile village route uses the Visit and Exit controls to reach the coastal shell trail.

The transfer tests run all 24 sanctuary orders from a saved blossom with no chapter record. They reload inside each puzzle, reload before and after the gathering, reject early completion, recover a missed glide and check the expedition timer across detours. The pacing route continues from a newly earned blossom through both spring channels and a brook walk. During manual review, check for a visible pulse at each bell while muted and compare seasonal settings on return.

## 0.9.1 · Neighbours and streets

- Run `npm test` for dialogue eligibility and rotation, all 18 routes across reloads, partial puzzle saves, the legacy walk format, ingredient and reward limits, and moving and refunding two-plot projects. The surface test covers all 120 combinations of project, paint and rank.
- Run the browser review at `qa/runtime.html#streets` after `node build.mjs --qa`. This builds all three halls, uses both halves and their services, invites all six residents, plays every route through the Walks menu, checks both approaches and captures the cottage keepsakes. Keep the tab active for the timed fishing action.
- Repeat `#living`, `#homes` and `#seasons` for the shower, room, minigame interruption and chapter checks. Run `node qa/pacing.mjs` for progression on foot.
