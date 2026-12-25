# Mosslight review

The Saves update passed [99 automated tests](qa/test-results.txt), the [two-way browser transfer](mobile/transfer-check.js) and 95 mobile journey checks, including an export after the festival. The [save tests](qa/transfer.test.mjs) cover invalid data, recovery and a forced failure at each storage write. The browser transfer uses simulated files and isolated storage. A separate desktop browser check confirmed a JSON download. Physical phone file pickers were not tested.

The four-season mobile update passed the touch route and 94 journey checks in a desktop browser. [The upgrade test](http://127.0.0.1:47037/upgrade) uses the review build and local test server described in the mobile guide. It passed seven checks for a synthetic v0.2.0-alpha save, including saved items, story progress, companions, preferences and writing the next save. The test uses isolated storage.

## v0.2.0-alpha

[Automated results](qa/test-results.txt) cover movement, quests, saves, farming, object placement, the shop, the wardrobe, touch gestures and adaptive graphics. Run `node --test qa/*.test.mjs mobile/*.test.mjs` after installing the dependencies.

The phone checks ran in WebGL at 390 × 844 and 844 × 390. The first route used a fresh isolated save and exercised the four graphics presets, travel, the first crate, collecting its seeds, regrowth, movement, the jump button, cancellation, the hide-and-seek countdown and both floor plans.

The extended [mobile route](mobile/playtest.js) passed 94 checks in each orientation. It uses the [story scenarios](qa/valleyRoute.js) with on-screen buttons, simulated touches, time acceleration, supplied currency and materials, a previous hide-and-seek win and shortcuts to encounters. Coverage includes all twelve purchases, saving and removing outfits, crafting, gardening, recovering a fence, companion preferences, six friendships, the flight course, the market and the festival.

The [mobile guide](mobile/README.md#build-and-review) describes both runs. Physical phone performance varies by browser, chip and temperature. These checks use browser viewports and do not measure native phone frame rates or battery life.

The Windows package embeds the same standalone desktop HTML. For build instructions see the [Windows guide](desktop/README.md).

## Seasonal photography

After building both editions, run `node mobile/build.mjs --checks` and `node mobile/test-server.mjs`. Open `http://127.0.0.1:47037/album` in a WebGL 2 browser. This isolated test visits twelve camera positions, checks zoom and JPEG capture, saves all pages, exports the album and tries on both earned hats. The `/transfer` test takes a real photograph and checks that it survives a phone to desktop round trip. The `/upgrade`, `/journey` and `/check` routes cover old saves, progression and touch actions.

For manual review, rotate the phone on the journal and preview screens. Check that a retake needs confirmation, a shot of empty sky cannot earn credit and a full-sized download omits buttons. Check the tree in Sunbell Meadow before and after harvesting, restoring and switching between Winter and Spring.

