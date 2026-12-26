# Mosslight playthrough and polish log

This review describes the build before the Guardian updates. See the [follow-up report](IMPROVEMENTS.md) for the changes, test results and remaining device checks.

## Verdict

The best reason to return is the way the village, farm and nature guide all contribute to the flowering Heart Tree. The best single improvement would be **an optional trail through the world to the next Guardian objective**. The activities are already there. A player who closes the story book after the mountain festival can miss almost all of them.

My next three priorities would be a clearer handoff from the ending, more distinct things to do on expeditions, and making the homestead feel as richly planted and lit as the main valley.

## How I tested

I used isolated game saves in Chrome on Windows, including the desktop WebGL game and mobile touch layouts. I reviewed the desktop route at 1920 × 1080, additional scenes at 1000 × 610, the mobile route at 844 × 390, and the published-style menus in a 390 × 844 touch viewport and a 980 × 630 desktop viewport. The desktop renderer reported an RTX 4070 Laptop GPU. This is a functional review. It does not establish a minimum frame rate.

I ran the routes repeatedly, inspected the frames and changed the game where I could reproduce a problem. The routes mix normal controls, scripted inputs, walking, direct travel and staged starting conditions. The endgame test carries forward the six completed stories and festival, supplies building materials and food, advances wait timers and positions the player at some objectives. The skill stress test repeatedly exercised reward functions. Those shortcuts leave the pacing of a fresh, entirely unassisted save open for real playtesting.

| Run | Coverage |
| --- | --- |
| Automated suite | 169 tests of rules, placement, navigation, saves, settings, visuals and controls |
| Desktop route | 253 checks and 137 captured views per complete pass. The story section includes 43 individual steps across six characters |
| Mobile story through Guardian | 304 checks covering a garden, the shop, companions, the stories, all four village festivals, habitat recovery, the eight events, home building, seven seals and the final bloom |
| Mobile village | 44 checks, including walking through the gate, two-way cottage travel, furniture, birthdays, farm, fishing, market, secrets, tree and the 18 village tutorial activities |
| Mobile photography | 28 checks including all twelve journal subjects, storage and camera reset |
| Mobile Living World | 53 checks including all six route completions, equipping their rewards in the barber and exporting them |
| Additional mobile checks | Settings and presets, four seasons, sound, movement, room transitions, hide-and-seek on both floors, seven old-save checks and the phone → desktop → phone save journey |
| Focused checks | 28,800 game ticks of 0.05 seconds with a menu pause, seven skills taken to level 20, all six cap colours on the character, all event locations, new region entrances, several habitat and cabin camera angles |

The counts overlap. They should not be added together as a count of unique features.

## Walkthrough index

- **Sunbell Meadow and the first garden.** I followed the footprints, broke the crate, gathered seeds and timber, checked visible item drops, built a plot, planted and harvested berries, made individual fence pieces and joined them. I checked restoring the tree, crystal damage, the hotbar and the transition toward the brook.
- **Valley and mountain.** I checked the cedar bridge, lake swimming, water reflections, the wind lift and gliding. I visited all five spirit sites, checked the unlocked map travel and followed the winding mountain climb through seven acorns to the sleeping giant. I reviewed the launch and return.
- **Orchard House.** Ground floor captures covered the kitchen, tea room, library, bath, hearth, garden room, stair hall and entry hall. Upstairs I checked both bedrooms, sewing room, attic and landing. I checked the floor plans, stairs in both directions, rain and frost windows, hide-and-seek countdown, clues, tags, victory and replay. I checked the two companions roaming, following and hidden.
- **Stories and shopping.** I checked Chihiro and the baths, No-Face and the loom, Haku and the river, Sophie and the hat shop, Calcifer and the hearth, and Howl and the coloured doors. This included retrying a wrong recipe, flight, the market, final festival, shop purchases, outfit previews, removal, combining accessories and the four facial looks.
- **Woodland Village.** I walked in and out, furnished and recoloured a cottage, used storage, hosted residents, handled a birthday, planted and sold produce, fished, cooked, visited the grotto and sky island, carried cedar, climbed to the library, and finished each seasonal celebration.
- **Living World.** I checked all seven habitat records, feeders, repeat feeding, rare variants, a shared outing, the eight rotating events, twelve homestead lots, the cabin, trade skills, the seven seals and the final blossom. I traversed the three checkpoints in each of the six expeditions and tested a wrong rune. I checked the return path and regional rewards.
- **Return visits.** I checked the day cycle, the four seasons, changing weather, save migration, export validation, import cancellation, recovery and reload. I used an isolated save throughout.

## Problems corrected during the review

| Where | Symptom | Change and verification |
| --- | --- | --- |
| Duck habitat | The first arrival put branches in front of the view and left the ducks off to the side. | Moved the viewpoint beside Willow Brook and aimed it at the family. The arrival capture shows the adult and three ducklings. |
| Owl habitat | The owl appeared suspended in air. | Added a perch and changed its orientation to face the visitor. Checked the result at night. |
| Timber, mountain and conversations | Large leaf triangles crossed the camera even when all their corners were outside its protective area. The wood target and two story visitors were hard to see. | Changed the canopy shader to check the actual sight line across the triangle. Reran the timber, canopy, mountain, Chihiro and Sophie views. The centre is clear in the tested positions. |
| Bamboo and snowy arrivals | A canopy or an ice face could fill the opening view. | Moved the rim scenery out of the starting camera path. Rechecked each expedition entrance and travel to the final approach. |
| Fog grove | A solid tree filled the foreground on arrival. | Made the temporary trees translucent and thinned the mist. Checked the same arrival again. |
| Homestead | The edge of the terrain ended under the trees, and an interaction prompt appeared in empty space. | Extended the ground and limited the prompt to the cabin and usable lots. |
| Village visits | A neighbour visiting a cottage could show an undefined destination label. | Added the cottage name fallback. |
| Endgame navigation | After the festival the story book continued directing players to the mountain. | Added an ending-specific lead to Living World and a village navigation button. |
| Skills and timing | Wood cost text could disagree with the mastered cost. Resetting adventure settings chose a fixed morning. Before claiming a village the wildlife timer could wait too long to save. | Matched furniture and replant costs to the perks, restored Auto as the default and saved the timer at 15-second intervals outside the village. |

## Remaining work, in recommended order

These are a mix of visual observations, design recommendations and unverified edge cases. A suggested improvement is not a claim that the game crashed or lost data.

### First priority — help returning players

| # | Where to look | What I would change and how to check it |
| --- | --- | --- |
| 1 | Immediately after the final festival | Let the player pin a Guardian goal to the HUD. A player should be able to reach the first useful activity without reopening the book. |
| 2 | Guardian list at low growth | Add a button to each goal that opens the matching activity. Show three affordable paths to 90 growth with the player's actual wood count. |
| 3 | First visit to Living World | Add a tiny optional introduction covering the animal sign, home gate and first expedition. The existing 18 village lessons end before these systems. |
| 4 | Wildlife, events and friends | Offer walking directions alongside instant visits. Draw a short paw trail that uses bridges and avoids personal farm pieces. |
| 5 | Friends and global events | Put remaining time and the next arrival in the same place. Give a short grace period if a player is already following a trail. |
| 6 | Village and valley clocks | Explain that village requests refresh every two minutes, outings every 100 seconds, events every 150 seconds and daylight every 24 minutes. A daylight change is easy to mistake for a request reset. |
| 7 | Existing saves | Surface a one-time prompt for Auto time. Players who previously chose a fixed scene keep it after upgrading. |
| 8 | Small screens | The seven Living World tabs, title and wallet use substantial vertical space. Collapse the wallet on pages with no purchases. Keep the current task visible when returning from a detail page. |
| 9 | Getting home | Add separate home and current excursion markers to the main map. The homestead is reached by a gate or travel menu and has a separate scene. |
| 10 | Regional travel | Label the chapter and next checkpoint on the HUD. The shared expedition heading and yellow direction arrow give little feedback about the current activity. |

### Second priority — make activities feel different

| # | Area | Suggested change |
| --- | --- | --- |
| 11 | Bamboo Forest | Move the insects between clumps and have them settle when the player slows down. The stop currently uses the common interact action. |
| 12 | Coastal Village | Add a visible bite and short reeling window. Tie the catch to the existing fishing system. Give the boat a wake and mark a landing at the pier. |
| 13 | Snowy Highlands | Add a slope, braking, snow spray, a checkpoint retry and a deeper cave behind the ice arch. The route currently uses flat steering with inertia. |
| 14 | Enchanted Wetlands | Bend the route through reeds. Let flowers open as the canoe approaches and leave a fading illuminated wake. |
| 15 | Ancient Ruins | Put a legible symbol on each stone. The text currently gives the answer. Add a second puzzle order after the first trip. |
| 16 | Floating Archipelago | Add rising air, optional higher rings and a landing pad. The present glider moves horizontally at a controlled height. |
| 17 | Repeat trips | The six destinations are short, separate three-stop courses. Alternate routes, optional shortcuts and individual bests would improve replay value. |
| 18 | Return rewards | Give the six caps distinct silhouettes and matching inventory icons. The equipped colours differ, but the menu uses the same cap illustration. |
| 19 | Regional crafting | Let a player collect and reuse lantern finishes. Switching colour currently consumes another set of three local treasures. |
| 20 | Fog grove and aurora | Show an inviting landmark from a distance. These are local effects. The northern light display could be more convincing as a winter night sky effect. |
| 21 | Lost kit and fireflies | Animate the kit walking between stops and add a clear reunion. Have the fireflies form a continuous trail that fades behind the player. |
| 22 | Meteor shower and golden rain | Let the player collect a physical fragment or see rain travel to the berry beds. Add a crop-ready message that says how many beds changed. |
| 23 | Travelling merchant | Show the next offer and add a merchant beside the stall. Offer a cosmetic item after several visits. |
| 24 | Lantern parade | Give residents lanterns to carry along the path and a gathering point at the end. The current effect is a short procession of lights. |

### Third priority — home, wildlife and neighbours

| # | Area | Suggested change |
| --- | --- | --- |
| 25 | Homestead entrance | Plant a hedge and a gate behind the spawn. Use the valley's richer ground materials, soft shadows and seasonal palette here too. |
| 26 | Farm plan | Replace numbered rows with a miniature overhead view, mark north, and highlight the lot under the player. |
| 27 | Replacing a project | Preview the refund and net cost before replacement, then offer undo. Check the player has enough timber after crediting the old project. |
| 28 | Cabin upgrades | Give each rank an additional usable feature such as a porch, pantry or loft. The room currently keeps the same eight furnishing positions. |
| 29 | Farm buildings | Distinguish the greenhouse, hen house, barn and workshop with glass, a coop ramp, an open hay door and tools. Their silhouettes rely heavily on the same cottage model. |
| 30 | Bridges | Make an installed bridge span water. At present it can be placed alone on a dry lot. |
| 31 | Harvesting | Put readiness indicators on the hen house, barn, herb beds and orchard. Include the next yield and food cost before construction. |
| 32 | Animals | Add feeding animations, grazing space and short pen routes. The hens and sheep are currently fixed beside their buildings. |
| 33 | Gallery | When the journal is empty, label the blank frame and offer a camera shortcut. Let the player select different photos per display. |
| 34 | Shared stock | Add an inventory count to the furniture picker before choosing a slot. Make the difference between storing furniture and replacing an outdoor project explicit. |
| 35 | Wildlife | Differentiate animal behaviour beyond short local loops. Give the fox a stalking sequence, the rabbits visible burrows and the deer time to relax after fleeing. |
| 36 | Wildlife rewards | Name the rare visitors and include a tiny sketch near each restored habitat. Rare appearances currently share the original animals' silhouettes. |
| 37 | Signs and feeders | Keep grasses down around very small creatures. Check whether a player who approaches from behind the sign can distinguish it from an ordinary prop. |
| 38 | Outings | The outdoor invite list currently includes Chihiro, No-Face, Haku and Sophie. Add a castle-based evening for Calcifer and Howl. |
| 39 | Friend schedules | Make departures and returns visible. Check whether someone assigned a village house is also shown at an outing close to the village boundary. |
| 40 | Friendship | Give close pairs a few lines about a previous outing. At present the main feedback is hearts, a keepsake and coins. |
| 41 | Skills | Add a small progress cue when XP is earned, plus a preview of the next milestone. Show the bonus seed type on a mastered harvest. |
| 42 | Guardian finale | Frame the full tree with an optional short camera pullback. From a low angle in the forest the glowing crown can hide behind closer trees. Add a permanent photo opportunity. |

### Small details and follow-up tests

| # | Area | Detail |
| --- | --- | --- |
| 43 | Canopy | The sight line now clears the centre, but leaves can still fill the edges and the cutaway can be abrupt. Check high pitch, close zoom, sprint turns and slopes in winter. |
| 44 | Photography | Make it clearer when portrait mode hides the hero. Several landscape captures use that clean view, so they are unsuitable for judging the current outfit. |
| 45 | Orchard House | Check the stair hall at close zoom. One staged camera faced a cupboard. The stair traversal passed, but the screenshot did not show the room. |
| 46 | Lighting | Compare the homestead and expedition lighting with the current outdoor time when crossing a gate. The separate scenes use their own lighting. |
| 47 | Water | Compare the reflective brook with the simpler wetland and coast surfaces. Add ripples at the boat, canoe and duck contact points first. |
| 48 | Readability | Check gold outlines, snow and faint sky effects together. Offer a second beacon shape or dark outline for players who cannot rely on the colour difference. |
| 49 | Keyboard | Test arrow focus after a reward disables its button. The interaction page should always leave one obvious next action in view. |
| 50 | Phone | Verify portrait and landscape on physical iOS and Android devices, including notches, system back gestures, file pickers, interruptions, pinch zoom and keyboard overlays. The automated checks use Chrome touch emulation. |
| 51 | Stability | Spend an uninterrupted hour changing seasons and moving between all six scenes. Check memory and frame pacing after the first and tenth return. A successful camera sweep is not a sustained performance benchmark. |
| 52 | Saves | Try a large real player save with a full album and full furniture collection. Verify storage limits, backup rotation and an interrupted import on a separate copy. Keep the original export. |
| 53 | Time and difficulty | Play the whole progression without stocked materials, fast travel or time skips. Measure the first feeder, all seven restorations, first mastery and final bloom before adjusting prices or rewards. |
| 54 | Hardware and packaging | Run the packaged Windows game on a clean device, test a controller if support is planned, and record frame timing on integrated graphics as well as a dedicated GPU. |

## What the checks establish

The tested paths completed without a remaining progression blocker. The additional checks for a full day, the seven mastered skills and six equipped caps used controlled game state. A pass does not cover every aesthetic combination, browser, collision angle, choice order or old save. I would use the numbered items above as the next playtest checklist.
