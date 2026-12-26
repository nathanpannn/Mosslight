# Mosslight review

## Anime graphics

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

