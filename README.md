# Mosslight · Autumn trails

**[Download the playable alpha](https://github.com/nathanpannn/Mosslight/releases/tag/v0.1.0-alpha)** · [Windows build guide](desktop/README.md)

On Windows x64, double-click **Mosslight-v0.1.0-alpha-win-x64.exe** to play in its own window. Press **F11** to toggle fullscreen. The unsigned app uses Microsoft Edge WebView2 and keeps its own local save. For the browser edition, download **Mosslight.html** instead. Both editions work offline.

Open **Mosslight.html** in a desktop browser with WebGL 2 and hardware acceleration. Everything needed to play is in that one file. Reload the page if the game is already open. A key press or click enables sound.

## Your first walk

1. **WASD** moves Totoro. Use the **arrows** or drag with the right mouse button to look around. Follow the paw prints to a crate and press **E** to break it. Step back and press **E** to regrow it. You keep the spirit seeds.
2. Follow the prints across the bridge to Orchard House. Press **E** at the stone to wake the orchard spirit. Find Blue or White in the garden and press **E** to say hello. They walk their own routes around the house.
3. Press **E** at the front porch to go inside. Explore the two floors using **M** for the floor plan. The staircase is in the central hall. **Z** switches to first person for tight spaces.
4. When the prompt offers hide-and-seek, press **E**. One Totoro hides on each floor. Press **E** for a ten-second clue and trail, then **E** up close to tag a Totoro. Find both for 12 seeds. Use the actions menu to replay, leave or return mid-round.
5. Head up Dreaming Peak. The prints guide you along the golden acorns. Press **E** to rest with the giant and **E** again to soar. Hold **Space** to glide.
6. Awaken all five spirits and gather all seven acorns. The giant or the five awakened spirits unlock free wind calls. Complete all 11 chapters to earn 30 extra seeds. You can explore in any order.

## Controls

**E** always performs the shown action. When nothing is in reach, E opens a list. Use **Tab** or click **…** beside a prompt for other choices. Choose with **W / S** or **↑ / ↓**, then confirm with **E**. You can also click an action directly.

| Key | Use |
| --- | --- |
| WASD, Shift | Walk, swim and sprint |
| Arrows, right drag | Turn the camera. Right click requests mouse capture where supported. |
| Wheel, C | Zoom and recenter the camera |
| Space | Jump, leap from water or hold to glide |
| E | Use a nearby object, talk, tag, regrow, ride the wind or confirm a choice. Hold E on a tough object for repeated hits. Press E in midair for a ground pound. |
| Esc | Close the active panel or open Settings. Release mouse capture to pause. |
| K | Check the quest journal. E returns to chapter guidance if following a custom destination. Otherwise E toggles quest hints. |
| M | Choose a destination with ↑ / ↓ and E. A sleeping spirit sets a trail. An awakened one allows travel. Indoors, use ↑ / ↓ to change floors. |
| P, O | Toggle photo mode and save a clean JPEG |
| H | View the field guide |

The original shortcuts are still available. F or left click strikes, R regrows nearby objects, Q calls wind or requests a clue, N talks, J starts a round, I enters or leaves, and B poses. X returns to the meadow, G tracks the peak, and the number keys 0–6 select outdoor destinations on the map. T changes time, Y cycles weather, V mutes sound and L toggles High and Performance.

## Settings

Press **Esc** or click **Settings**. Changes save automatically when your browser allows local storage. **Reset section** only restores the current group of preferences.

- **Graphics** includes Autumn or Summer, quality, live reflections and field of view. High uses full internal resolution within the device cap. Balanced scales each dimension to 84%. Performance scales to 67% and uses simpler lighting and reflections.
- **Controls & sound** adjusts mouse and arrow sensitivity, inverted vertical look, camera shake, volume and mute.
- **Adventure** controls the footprint trail, quest hints, weather and time of day. You can hide the hints and keep the trail.

High and Balanced use a half-float HDR lighting pass on compatible hardware. The result is tone-mapped for a standard screen. Live planar reflections cover the lake and rain puddles. Devices without floating-point render targets use simpler lighting and reflections. Automatic weather starts clear, clouds arrive around 43 seconds of active play and rain begins around 54 seconds. Give puddles time to fill or dry when you switch weather.

## Valley and saves

Orchard House contains 13 furnished spaces across two floors. The other landmarks have exteriors. The valley spans about 308 m, with 453 breakable trees, crates, rocks, crystals and fence sections. Buildings, bridges, lanterns, ground and indoor furniture stay intact.

The game remembers quest milestones, the best hide-and-seek time, awakened spirits, mountain acorns, the summit encounter, broken objects, seeds and settings in browser storage. You restart in the meadow. A round in progress, the current room visit count and your exact position last for the current session. Moving the file or changing browsers may create a separate save.

## Source and tests

The models were built procedurally using the supplied character, house and landscape references. Environmental recordings and effects were generated with Sound. Three.js is bundled under its MIT license.

Use Node.js 22 or newer. Run `npm ci`, then `npm test` and `npm run build`. For a local WebGL review, run `node build.mjs --qa` followed by `node qa/server.mjs`. Open `http://127.0.0.1:47027/` for the test route or `http://127.0.0.1:47027/play` for the release. The test route refreshes the named files under `qa/captures`. Stop the server after the review.

[Gallery](Gallery.html) · [Review notes](QA.md) · [Automated tests](qa/test-results.txt) · [Live checks](qa/captures/report.json)
