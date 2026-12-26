# Guardian and Living World follow-up

This is the follow-up to the [54-item playthrough review](PLAYTHROUGH.md). For controls, rewards and instructions, see [After the mountain festival](../GUIDE.md#after-the-mountain-festival).

## What changed

| Review items | Result |
| --- | --- |
| 1–3 | With guidance on, the mountain festival pins Renew the forest. Each Guardian goal opens its activity and can start a trail. The growth card checks current timber and village progress. The introduction can be dismissed and reopened. |
| 4–7 | Wildlife, outings and events offer walking routes. Trails avoid occupied lots and use the village crossing. Pinned timed activities allow 25 extra seconds. The guide explains the four clocks. Players with fixed light can opt into Auto or keep their choice. |
| 8–10 | The guide hides the wallet on pages that do not use it, keeps focus on usable controls and restores the selected lot. Full maps separate home and trail pins, including a combined home marker. Expedition headings identify the next stop. |
| 11–13 | Beetles move and settle when you stop. Fishing uses a green bite window and the village reel logic. Boats leave wakes. The sled has a slope, snow spray, braking, a cave and a retry option. |
| 14–16 | Wetland lilies open near the canoe. Reeds, a fading wake and moving highlights mark the water. The ruins use carved symbols and a second order. The sky course adds an updraft, bonus hoops and a landing pad. |
| 17–19 | All six courses have alternate trails, recorded best times and an optional wind ride on return trips. Steering back cancels it. Caps have distinct shapes and icons. Unlocked lantern finishes can be reused. |
| 20–22 | The grove and winter aurora reach beyond their markers. The kit walks to its parent, fireflies trace the next stop and meteors leave a fragment. Golden rain shows the newly ripened beds. |
| 23–24 | The travelling merchant previews the next trade and awards a hat after three purchases. Animals gather on the lantern trail. Available villagers carry lamps and start a Heart Tree walk without interrupting an existing trip. |
| 25–27 | The homestead has a planted entrance, seasonal ground, contact shadows and a north-facing lot plan. Replacement checks the net timber cost and offers an undo that preserves production cooldowns. |
| 28–31 | The cabin gains a pantry and a separately furnished loft. Farm buildings have individual details. Each bridge includes a stream. Production lots show costs, yields and readiness. |
| 32–34 | Hens and sheep move around their pens and react to feeding. Each gallery has its own photo selection and an empty-album camera shortcut. The furniture picker shows quantities. |
| 35–37 | Deer, foxes and rabbits have separate behaviours. Rare visitors have names and sketches. Cleared grass, feeder details and double-sided signs make small animals easier to find. |
| 38–40 | Completing both castle stories unlocks evening suppers. Friends remember previous outings. A guest on an outing no longer leaves an invisible village interaction. After joining, visit the village to see the guest back home. |
| 41–42 | XP cues, milestone estimates and seed labels explain skill rewards. The Heart Tree finale offers a repeatable camera view and a postcard. |
| 43–45 | Reviewed winter canopy edges at different camera angles and softened the cutout. Photo mode explains when the hero is hidden. Walked the Orchard House stairs in both directions at close zoom without reproducing an obstruction. |
| 46–49 | Home and regional lighting follow outdoor time. The coast and wetlands use their own water material so snow cannot cover the surface. Added ripples, beacon contrast and focus recovery after a button disables itself. |

## Checks from the review

### 50. Touch controls

Chrome touch emulation exercised 320 × 568, 568 × 320, 390 × 844, 844 × 390 and 768 × 1024. The layout check substitutes safe-area measurements in a private copy of the page. It checks control centres, button edges and whether distance labels overlap controls. A landscape overlap on Photos was corrected. Additional tests cover pinch, release, orientation changes and interrupted gestures.

Physical iOS and Android testing remains open. Verify notches, OS back gestures, actual file pickers, interruptions, the on-screen keyboard and two-finger zoom on those devices.

### 51. Sustained play

An uninterrupted hour in Chrome on Windows used High quality at 960 × 540 on the RTX 4070 Laptop GPU. This run used the resumed build before the later shortcut, map, village and HUD fixes. It rotated through the six expeditions, homestead and valley, changing season each cycle. All 400 nine-second samples across 50 cycles completed without a recorded game or WebGL error. The run counted 747,307 animation frame intervals.

| Return to the valley | Median frame interval | 95th percentile | JS heap | Geometries | Textures | Shader programs |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 11.8 ms | 19.7 ms | 371.5 MiB | 442 | 48 | 66 |
| 10 | 8.3 ms | 12.5 ms | 336.1 MiB | 529 | 48 | 73 |
| 20 | 16.7 ms | 25.0 ms | 344.6 MiB | 543 | 48 | 73 |
| 30 | 21.0 ms | 33.4 ms | 347.1 MiB | 543 | 48 | 73 |
| 40 | 12.4 ms | 16.7 ms | 344.0 MiB | 543 | 48 | 73 |
| 50 | 4.2 ms | 8.3 ms | 335.6 MiB | 543 | 48 | 73 |

The three renderer resource counts stayed constant through the final 80 samples. Heap use varied with garbage collection. These figures measure JavaScript heap and renderer object counts, which cannot establish GPU memory consumption. Other game tests ran concurrently.

A second 288-second run on v0.5.19 covered all four seasons and all eight locations per season. All 32 samples completed without recorded errors. Its last valley visit had a median interval of 24.6 ms and a 95th percentile of 91.6 ms while the two runs overlapped. In a separate v0.5.19 camera sweep with the other runs stopped, median intervals ranged from 8.3 to 12.5 ms and 95th percentiles from 12.4 to 16.7 ms across four seasons. The same season that had the slow sample measured 8.3 / 12.4 ms. The isolated sweep allowed three seconds to settle and measured nine seconds per season at fixed light. It did not include scene transitions, so the exact cause of the earlier slowdown is still uncertain.

### 52. Full synthetic save

Used an isolated synthetic export as requested. The full-album browser run included 12 rendered JPEGs and 9,999 furniture pieces. The export was 615,326 bytes. Backup rotation retained the two expected snapshots. After an interrupted import the next startup restored the expected data. The full-storage rejection preserved both the active game and the previous recovery copy. The automated suite interrupts each storage write. No player profile or original save was needed.

### 53. Progression timing

Two separate wall-clock runs produced matching milestone logs. The first started before the village collision fix. The second used the published game code. Both finished with 91 growth, 13 unused wood and all seven seals.

| Milestone | Time from start |
| --- | --- |
| First feeder | 0:06.3 |
| All seven habitats restored | 14:29.4 |
| Mountain festival | 20:59.9 |
| First mastery, fishing | 23:37.4 |
| Heart Tree bloom | 26:04.8 |

The route starts with a new profile. It walks with movement inputs and real collision checks, gathers resources, raises crops, follows events, flies the storm course, completes six stories and finishes four festivals. It uses normal indoor transitions, season and weather choices, and direct gameplay handlers for menus and puzzle answers. It does not grant supplies, teleport to objectives or skip cooldowns. The benchmark knows the route and skips human reading and puzzle-solving time. Prices and rewards were kept unchanged.

### 54. Windows and GPU coverage

The packaged app was checked locally with a fresh WebView2 profile and on a fresh hosted Windows runner. The startup test disables update checks and uses a temporary profile. The published [v0.5.19 Windows package](https://github.com/nathanpannn/Mosslight/releases/tag/v0.5.19) matched the SHA-256 digest from GitHub and contained the exact tested desktop HTML. Its isolated startup check returned exit code 0. The published digests for both HTML files matched the local builds. The published Pages HTML matched the mobile build byte for byte.

On this laptop both Chrome and Edge chose the RTX 4070 even when low power was requested. In the earlier 1280 × 720 sample of 340 frames after warmup, median / 95th percentile intervals were 16.7 / 29.2 ms in Chrome and 8.4 / 16.6 ms in Edge. Other tests were running on the same machine. These numbers do not establish a minimum frame rate. An integrated GPU and a separate clean consumer PC remain unverified. There is no supported gamepad control scheme.

## Verification and reproduction

The v0.5.19 game code passed 181 automated tests. The separate development project also passed its 164 tests. The scripted desktop route passed 253 checks and recorded 137 views. Chrome touch runs passed 304 campaign checks, 101 Living World checks including both paths in each region, 44 village checks, 28 photography checks, seven mobile upgrades and the cross-device save round trip. The safe-area run checked 180 visible controls across its five viewport sizes. The test profiles were isolated.

The parade test caught a village collision bug. Homestead buildings could block a path in the village even though the structures were in a different scene. A regression test compares all 1,887 village grid samples before and after filling every homestead lot. All six resident routes also reach the tree. Other follow-up fixes keep the beginner lesson from obscuring a pinned trail, keep distance labels away from Photos and move the replay shortcut clear of the snow arch.

- `npm test` runs the automated suite. `npm run build` generates the two offline games.
- `node qa/pacing.mjs --realtime` paces the scripted route against a wall clock. Without the flag, it still runs the simulation ticks and finishes much faster.
- The following optional browser checks need Chrome and a local Playwright installation. If Playwright is outside the project, set `PLAYWRIGHT_PATH` to its module directory. Use `node qa/touch.mjs` after the normal build for the viewport checks.
- Run `node build.mjs --qa`, then `node qa/soak.mjs 50` for 50 cycles of six regions, the homestead and the valley. Each stop lasts nine seconds. Each line records one sample. Use one cycle for a short check.
- The Windows build script runs the packaged startup test when invoked with the test flag. See [desktop instructions](../desktop/README.md).

These checks overlap. They do not cover every device, save, camera angle or possible action order.
