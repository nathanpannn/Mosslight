# Mosslight on a phone

[Play in your browser](https://nathanpannn.github.io/Mosslight/) · [Download the offline HTML](https://github.com/nathanpannn/Mosslight/releases/download/v0.1.0-alpha/Mosslight-Mobile.html)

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
| Tune the game | Tap the gear for graphics, sensitivity, sound, weather, and hints. |

Performance is the default quality. If your phone has room for more detailed lighting, select Balanced or High. Local progress belongs to this browser and site. The standalone file, website, and desktop editions may have separate saves.

## Build and review

From the repository root with Node.js 22 or later, run `npm ci`, then `node mobile/build.mjs`. The build uses the same game source, models, sound, and collision logic as the desktop alpha. Phone-specific input, graphics and menu changes apply during bundling. Both `docs/index.html` for GitHub Pages and `mobile/out/Mosslight-Mobile.html` for releases contain the entire game in one file.

Run `node --test mobile/gestures.test.mjs` to check the input handlers. Start `node mobile/test-server.mjs`, then open [the local preview](http://127.0.0.1:47037/) or [the interaction checks](http://127.0.0.1:47037/check). The checks use an isolated save and simulated pointer events. They do not measure physical phone performance.
