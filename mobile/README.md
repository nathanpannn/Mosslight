# Mosslight on a phone

[Play in your browser](https://nathanpannn.github.io/Mosslight/) · [Get Mosslight-Mobile.html from the newest release](https://github.com/nathanpannn/Mosslight/releases)

Use a WebGL 2 browser. If opening a downloaded file shows a document preview, use the play link. The game works in portrait and landscape. The first tap enables sound.

| What you want to do | Touch control |
| --- | --- |
| Walk or swim | Drag the paw stick in any direction. Let go to stop. |
| Sprint | Push the stick to its outer edge. |
| Turn or zoom | Swipe the scenery as you walk. Pinch with two fingers to zoom. |
| Jump or glide | Tap Jump or hold it through the descent. Indoors this button switches views. |
| Interact | Tap the gold action button. It changes as you approach objects, doors, and friends. Hold Smash for stronger objects. |
| See other choices | Tap Actions or the three dots. |
| Find the next goal | Tap the quest card. Follow the glowing tracks. |
| Navigate | Tap the minimap. Choose a landmark, or switch floors in Orchard House. |
| Get help | Tap the book for controls, camera tools and fullscreen where supported. |
| Play the six stories | Tap Stories, choose Track or Visit, then tap Visit near the character or object. Use Exit to leave an area. |
| Fly | Steer with the stick. Hold Up or Down to change altitude. Tap Land to stop flying. Cloud Orchard appears on Haku rides. |
| Farm | Hold Smash near trees or bushes and collect the drops. Open Items → Farm plots → New plot. Move or turn to find a green preview, then tap Place. Use the gold action to plant, water and harvest. |
| Build | Craft four fence sections from four wood. In Items, select Fence and Equip. Tap a spot or end post, then Rotate or Place. Tap a placed item and choose Recover to take it back. Done hides the preview. |
| Change outfits | Open Items → Shop to preview a piece and buy it with earned seeds or acorns. Select Try in Barber, then Save look. Revisit Barber → Wardrobe to change your outfit. |
| Tune the game | Tap the gear for graphics, sensitivity, sound, weather, and hints. |
| Full screen | Tap the gold corner icon. If the browser offers Focus view instead, tap it to hide extra controls. Tap again to exit. |
| Save postcard | Tap the gold landscape icon for a JPG. Tap Retry JPG if your browser blocks it. At a built homestead lot, tap Take lot postcard for the framing controls and local gallery. |
| Lantern Run | Tap **Stories** or the settings gear, then **Minigames**. Swipe up to jump, left or right to change lanes and down to slide. Down during a jump makes you land early. You can also tap the four arrows. Pause to reduce camera motion or end the run. |
| Take pictures | Outdoors, tap the camera beside Items and select an assignment. Swipe to aim. Tap 1× to zoom, then Snap and Keep photo. Tap Download before keeping a shot for a full-sized copy. |

In **Infinite**, stripes mark where a cart stops. A long arrow shows which way a crate crosses the road. Jump low crates and rolling logs, slide under hanging crates and dodge tall stacks. Swipe twice on the ground for a two-lane move. Use **Next** to plan your route during the first minute. At 1:00 the prompts and floating arrows disappear. Road markings, obstacle symbols and the four touch controls stay visible. You can still steer while your runner recovers from a hit.

Jump across both striped edges of a gap. Wait until you clear the far edge before swiping down. For a paired turn, enter the indicated lane, swipe up to jump or down to slide, then swipe sideways towards the exit arrow. You can use the large buttons for both moves.

Move twice on foot through the three slalom gates. Watch for split logs arriving at different times. For rapid sequences, land before the next jump or slide.

Either marked trail keeps your chain going. Collect 20 consecutive lanterns for 2× points, 40 for 3×, 60 for 4×, 100 for 5×, 200 for 6×, 350 for 7× and 500 for 8×. Diamonds are optional. Missed lanterns stay visible as you pass them. A star adds 10 per lantern, a magnet draws lanterns from all three lanes for 5 seconds and a leaf protects one heart. If a previous Infinite best is higher, it appears below your current one.

Use **Daily** for a shared UTC course with its own best, or **Race best** to chase your Infinite ghost. Pause to hide it. In **Drills**, choose a sequence and speed. Use **Practice last section** after a hit to try the approach again. Neither practice option changes your saved best.

## Updating in the same browser

Reopen the same play link in the same browser profile. Offline, export a JSON backup first and replace **Mosslight-Mobile.html** at its original location. A phone may assign the replacement a new file address even if the name matches. Use **Saves → Import Save** if the new copy starts empty. Keep your browser data and backup until you have verified your progress.

## Move progress between devices

Use the [current web version](https://nathanpannn.github.io/Mosslight/) in the original browser. Tap the gear, then **Saves → Export Save**. Find the JSON file in Downloads or Files and copy it to the other device. Open **Settings → Saves → Import Save**, choose the file and check the preview before confirming. The game reloads in the meadow. **Restore previous save** can undo the latest import.

The older v0.2.0 download does not have this menu. A downloaded copy can have separate storage from the website. Keep the original file and browser data until you have checked your new save.

## Season and progress

Select **Settings → Graphics → Season**. Winter changes the rain option to snow. Use **Controls → Seasonal music** to adjust the soundtrack independently of environmental sounds.

When a new version goes live, reload the same game link in your usual browser. Progress is stored locally. Keep your site data, and use the same phone and browser profile. A game opened inside another app or from a downloaded file may have separate storage.

The photo journal travels with your save. Visit Orchard House in all four seasons and photograph the wildlife, landmarks and friends on the other pages. Winter brings a decorated fir to the west of Sunbell Meadow and lights to the house. Try dusk in Adventure settings.

## Anime graphics

Open the gear and choose **Graphics → Anime**. The valley uses painted skies, animated foliage, watercolour ripples and soft cel shading. The setting stays selected when you return. Switch to another preset at any time.

Anime adjusts its resolution to keep movement responsive. If the device stays busy, distant vegetation thins and the water uses sky colours in place of live reflections. Devices without HDR still get the painted materials, clouds, water and character lighting.

## Ultra graphics

Open the gear and choose **Graphics → Ultra**. The label shows the current 3D resolution. Ultra restores the desktop coat, dense grass and tree canopies, longer shadows, and higher resolution lake and puddle reflections. HDR lighting and reflections depend on browser support. The phone uses a lighter edge smoothing filter than the desktop renderer.

Ultra adjusts the 3D resolution as you play. It reduces the pixel count when frames slow down and increases it after sustained smooth play. Under sustained load it also reduces distant foliage, shadow work and reflection detail. Text and touch controls stay sharp. High, Balanced and Performance keep a fixed resolution. Select Performance to reduce battery use.

The game remembers your choice. On a fresh save, it starts in Ultra if HDR render targets and 4096-pixel textures are available and the browser reports at least 4 GB of memory or no memory estimate. Other devices start in Performance. Local progress belongs to this browser and site. The standalone file, website, and desktop editions may have separate saves.

## Build and review

In v0.5.0, Ultra keeps the upgraded scenery textures at up to 512 pixels on phones. Up to four props get the finest geometry. Under sustained load, one priority object keeps that level. Photo zoom counts toward detail even when adaptive resolution reduces the drawing size.

From the repository root with Node.js 22 or later, run `npm ci`, then `node mobile/build.mjs`. The build uses the same game source, models, sound, and collision logic as the desktop game. Phone-specific input, graphics and menu changes apply during bundling. Both `docs/index.html` for GitHub Pages and `mobile/out/Mosslight-Mobile.html` for releases contain the entire game in one file.

Run `node --test mobile/*.test.mjs` to check the input handlers, quality selection and adaptive resolution. Start `node mobile/test-server.mjs`, then open [the local preview](http://127.0.0.1:47037/) or [the interaction checks](http://127.0.0.1:47037/check). The checks use an isolated save and simulated pointer events. They do not measure physical phone performance.

For the longer run, build `node mobile/build.mjs --checks` and open [the journey playtest](http://127.0.0.1:47037/journey) on the same local server. It runs the six storylines with an isolated test save, supplies, an existing hide-and-seek win, and shortcuts between encounters. The review-only build goes to `mobile/out/checks.html`. It never replaces either public game file.

Run `npm run build` and open [the transfer check](http://127.0.0.1:47037/transfer) on the same local server. It loads an older phone save, moves it to desktop, restores the previous desktop game and imports the changed save on mobile. The test uses temporary session storage and hands the download directly to a file input.
