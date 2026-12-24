# Mosslight review · Autumn trails

The final run passed **44 automated tests** and **86 live browser checks**. The scripted playthrough saved **90 captures** at 1920 × 1080. The browser reported no console or WebGL errors during that run.

## Interaction and navigation

- Pressing E in the meadow opens the actions menu. At a crate, E smashes it and the next tutorial prompt offers regrowth. Holding E repeatedly strikes the current object and stops when it breaks.
- The route crosses the brook via a bridge and reaches all seven acorns and the accessible side of the sleeping giant. Indoor routes were checked from the entrance to every hiding spot, including stair height and furniture clearance.
- A custom map destination can be cleared with K then E. The highlighted chapter resumes. The footprint and text settings are independent.
- The browser route visits all 13 indoor spaces, follows a round of hide-and-seek through both floors, tags the two NPCs, checks the rewards, visits all five spirits, and launches from the summit. The scripted run uses staged starts for some longer transitions.
- Separate keyboard and mouse checks covered opening Settings with Escape, changing preset and look sensitivity, reloading and resetting each section, walking to the crate, smashing it and regrowing it. These tests ran against the standalone build on a local test origin.

## Rendering

The review covers both seasons, all three graphics presets, rain and drying, different times of day, the meadow, the mountain and gliding. The UI stays at display resolution when scene resolution drops. Low-resolution review captures are scaled to the display before compositing the HUD.

For reflections, the test holds time and camera position fixed and compares the image with each mirror pass on and off. **935,769 lake-region pixels** and **334,260 road-region pixels** exceeded the respective difference thresholds. Use the sliders in the [gallery](Gallery.html) to inspect the effect.

Close shadows track the player. A second cached orthographic depth view projects tree and landmark shadows onto distant terrain and refreshes when a tree falls, regrows, or the light direction changes. Distant tree silhouettes and mist are approximate. The HDR intermediate is mapped to a standard display.

## Limits

Testing used the available WebGL 2 desktop browser. The frame timings in the report cover a short camera sweep only. Performance on other GPUs, display sizes and drivers may differ. The tests cannot rule out every visual or collision issue.

[Automated results](qa/test-results.txt) · [Browser report](qa/captures/report.json) · [Build and replay instructions](README.md)

