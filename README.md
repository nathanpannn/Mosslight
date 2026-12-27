# Mosslight · The Living Valley

Play as Totoro in a valley that changes with the seasons. Follow paw prints through Sunbell Meadow, play hide-and-seek with Blue and White, and glide home from Dreaming Peak.

🍃 **[Play on your phone](https://nathanpannn.github.io/Mosslight/)** · [Download the latest release](https://github.com/nathanpannn/Mosslight/releases/latest) · [What’s new in v0.9.0](release/0.9.0.md)

**On Windows**, download the file ending in `win-x64.exe` and double-click it to play. The app keeps your saves and checks for updates at startup. If you played before v0.5.0, you’ll need this one manual update.

**To play offline in a browser**, download [Mosslight.html for desktop](https://github.com/nathanpannn/Mosslight/releases/latest/download/Mosslight.html) or [Mosslight-Mobile.html for touch](https://github.com/nathanpannn/Mosslight/releases/latest/download/Mosslight-Mobile.html). Open the file in a browser with WebGL 2. If your phone shows a document preview, use the play link above.

## New in v0.9.0 · Beyond the Heart Tree

After the Guardian blossom, follow the pale roots beneath the library. Bring water, wind, lantern light and echoes back to four sanctuaries in any order. You can also explore the old railway, underground forest, coast and canopy from **Stories → Explore side paths** before finishing the story.

## Your first walk

1. **Follow the paw prints.** Drag the paw stick to walk and swipe the scenery to look around. On desktop, use **WASD** to move and the **arrow keys** to turn.
2. **Collect your first spirit seeds.** Tap **Smash** or left-click the glowing crate. Walk over the seeds when they land, then step back and tap **Regrow** or press **E**. The crate returns and you keep the seeds.
3. **Choose a path.** Tap **Stories** or press **U**, then select **Choose a path**. Try **Grow berries**, start one of six stories with **Meet a friend**, or choose **Free explore** to wander without directions. All paths share your progress.

## 🌱 Around the valley

- **Find Blue and White.** Cross the bridge east of the meadow to Orchard House. In hide-and-seek, one friend hides on each floor. Win a round to invite them along on your walks.
- **Build a cottage.** Follow the lanterns south to Woodland Village. Pick a green **+** on the village plan to spend your starter logs. Choose the roof, paint the walls and arrange the furniture inside.
- **Fill your photo journal.** Tap the camera beside **Items** or press **P** outdoors. In autumn, look for the goldfinch on the meadow path. When you see **In frame**, choose **Snap → Keep photo**. Photograph Orchard House in all four seasons to see how the porch changes.

## 🏮 Lantern Run

![Lantern Run beside the river, with two carts and a slide cue above the right lane](release/lantern-run.jpg)

Open **Minigames** from **Stories** or **Settings**, or press **F2** on desktop. You can also play at the Woodland Village festival stand. When you start from Minigames, **Back to game** returns you to your original spot.

Dodge carts, jump logs and slide under arches on a moonlit forest road. Try **Practice** first, race the **Festival** bell for a paper lantern, or see how far three hearts take you in **Infinite**.

Swipe, tap the on-screen arrows or use your keyboard. Change lanes during a jump or slide with a second swipe to the left or right. To land early, swipe down in midair or press **↓**. Press down again once you’re on the ground to slide.

By default, prompts and floating arrows disappear after the first minute. Change this in **Settings → Adventure**. Follow the lanterns and the markings on the road and obstacles. Grab a **Firefly magnet** to draw lanterns from all three lanes for five seconds.

Either trail at a fork keeps your chain going. Even when the magnet pulls in both copies, each pair counts once. Reach 500 lanterns in a row for 8× points.

Try the **Daily** course, race your best run or slow down a tricky sequence in **Drills**. After a hit, choose **Practice last section** on the results screen to try that stretch again.

## Homestead postcards

Watch the hens and sheep walk over for a meal. Once they settle beside the feed, try a close-up with both animals in frame.

Open the homestead plan with **U** or tap **Stories** while visiting your estate. Select a built lot and choose **Take postcard**. Drag to orbit, then choose **Fit** to bring the whole lot back into view. Select **Snap → Save on device** to keep a local print. **Postcards** on the plan opens your gallery.

The gallery holds 12 pictures per valley. **Complete backup** includes the prints. **Export Save** includes progress and seasonal photos. If it fills up, your new shot stays in the preview while you make space or compare two prints. **Download JPG** keeps a copy outside the game.

[Player guide and controls](GUIDE.md) · [Touch controls](mobile/README.md) · [Windows guide](desktop/README.md)

## 💾 Updates and saves

**Playing online?** Reload the same play link in your usual browser profile. Keep the site’s data and the game will load your progress automatically. You’ll resume at your last safe stop in the meadow, village or homestead.

**Replacing an offline file?** Choose **Settings → Saves → Export Save** first. Close the game and replace the old file in the same folder with the same name. A renamed download or a new file address on a phone can open a separate save.

**Moving between devices or editions?** Export your save from the original game. In the new copy, open **Settings → Saves → Import Save**, select the JSON file and check the preview. Choose **Import & reload** to bring over your village, inventory, stories, journal photos, Lantern Run records and settings. Keep the backup until you’ve checked your progress.

## Build from source

<details>
<summary>Browser builds, tests and releases</summary>

Use Node.js 22 or newer. Run these commands from the project folder.

```sh
npm ci
npm test
npm run build
```

This builds `Mosslight.html` and `mobile/out/Mosslight-Mobile.html`. The mobile build also updates `docs/index.html` for the play site. Commit both tracked HTML files with gameplay changes.

[Testing and visual checks](QA.md) · [Mobile build](mobile/README.md#build-and-review) · [Windows build](desktop/README.md#build-from-source) · [Release workflow](.github/workflows/release.yml)

</details>

## Credits

Mosslight uses Three.js (MIT) and the Fraunces and Nunito fonts (SIL Open Font License). The models follow the supplied character and landscape references. The story journal features the supplied portraits. Environmental recordings and effects were generated with Sound.
