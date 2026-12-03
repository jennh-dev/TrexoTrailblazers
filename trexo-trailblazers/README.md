# Trexo Trailblazers (hackathon demo)

A 3D web game. Simulated session steps fill a fuel gauge, and the fuel lets a child in a Trexo explore Trailblazer Park with their parent or carer and, if they like, more family. The child can collect stars, finish missions, try pretend attractions, meet visitors and unlock rewards. It runs on desktop, tablet and phone browsers.

## Run it

```
python3 -m http.server     # or: npx serve .
```

Open the address it prints. On phones, use the laptop's network address on the same Wi-Fi, or deploy the folder to any static host. Three.js (`vendor/three/`) and the models (`models/models-data.js`) are local; only the two Google fonts load from the web, and system fonts are used offline. The page must be served (ES modules don't load from `file://`).

## Ground rules

- Steps and distance are always pretend game numbers. Never use real patient walking or gait data, or any patient information.
- The Trexo is an illustrative model. On-screen text makes no medical or therapy claims and invents no device specifications.
- Attractions are pretend, in-game experiences. In camera rides (monorail, train, riverboat) the player character isn't shown on the vehicle, and each ride shows a note that it isn't a guide to real ride access.

## What's in the park

| Where | Walk up | Big button (E / Space / tap) |
| --- | --- | --- |
| Scenic Railroad and Trailblazer Station | Train shuttles, smoke puffs | Board the train: a there-and-back journey on the longer track |
| Park Monorail | Car glides on its guideway | Ride the monorail: a guided tour on an elevated loop round the park |
| Riverboat lake | Boat circles | Riverboat cruise round the lighthouse island, with wake and splashes |
| Duck Pond | Ducks swim about | Feed the ducks: tap the water to toss crumbs; feed them 6 times |
| Photo Plaza | Teddy bear waves | Family photo: pick a pose (wave, cheer, strong), 3-2-1, snap, then save it |
| Show Stage | Lights and applause | Night Show: lights, music and fireworks. Unlocks after 3 missions |
| Carousel, fountain, stalls, finish arch | Music, water, sounds, confetti | |
| Storybook Castle (Storybook Meadow) | Fanfare; walk up the ramp into the courtyard | |
| Trexo booth (Storybook Meadow) | Staff hand out flyers | Read the Trexo brochure: both pages in a pop-up, plus Save and Open the PDF |

Every attraction can be left at any time with Exit or Esc, and puts the player back at its station.

## Storybook Meadow (src/meadow.js)

The park now continues north through the gap in the old north hedge, beside the Ferris wheel, into a hedged meadow (about 58 × 54 m) with the Storybook Castle, the Trexo booth, a path loop, lawns, trees, flowers, benches and lamps. Collision for the castle and booth comes from grids baked from their models (`src/meadow-grids.js`); the child walks up the castle ramp at the right height. The monorail loop now goes round the meadow too.

## Safety and maps

- **Water hazards:** near the Duck Pond or the Riverboat lake a red warning says it's dangerous and to step away, and the child can't get any closer (`HAZARDS` in `index.html`).
- **Tablets:** only the main parent/carer holds the tablet. Second parent, grandparent and strolling visitors don't (`stripTablet` in `index.html`).
- **Maps:** a minimap in the top-right corner shows the whole park and where the child is; tap it (or press N) for the full map with tags for every attraction (`src/minimap.js`).

## Progress (src/progress.js)

- **Stars:** 22 placed along the paths, 10 for discovering attractions (including the castle and the booth) and 1 for walking through the finish arch (33). Each is saved and can't be collected twice.
- **Missions:** explore Adventure Plaza, visit the monorail station, discover the duck pond, meet three park characters, collect five stars, visit the photo plaza, complete the celebration. Each gives a badge and a cosmetic.
- **Achievements:** First Explorer, Star Collector, Attraction Adventurer, Family Explorer, Park Champion.
- **Rewards:** cap, sunglasses, star balloon, crown, cape; bubble, star-burst and mini-firework celebration effects; a gold shirt, a sunset Trexo colour and the rainbow trail (3, 8, 12 and all stars). The flag button shows missions, badges, the next reward and pretend totals.
- **Saving:** `localStorage` key `trexoTrailblazers`, version 2. Old version-1 saves are migrated. A save that can't be read is copied to `trexoTrailblazers_broken` and a fresh one is started. If storage is blocked, the game still plays and says progress won't be kept. Settings has "Reset all progress", which asks first.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Screens, HUD, player, family, attractions, game loop |
| `src/environment.js` | Themed zones, paths, gardens, sky, day/sunset/night, water, particles, collision grid |
| `src/crowd.js` | Visitors who queue, watch, wave, cheer and stroll |
| `src/rides.js` | The six attraction experiences |
| `src/progress.js` | Saving, missions, achievements, rewards |
| `src/meadow.js`, `src/meadow-grids.js` | Storybook Meadow, castle and booth placement and collision |
| `src/minimap.js` | Corner minimap and full park map |
| `brochure/` | Trexo Home brochure (PDF) and page images for the booth pop-up |
| `src/audio.js` | All sound, made live with Web Audio: original music, effects, ambience, volume buses |
| `vendor/three/` | Three.js 0.170 and the add-ons used |
| `models/` | Meshopt-compressed models, plus `models-data.js` with the same files embedded |

## Controls

Touch: joystick to walk, drag to look, pinch to zoom, big button for attractions. Keyboard: WASD or arrows, Q and E or mouse drag to look, wheel to zoom, E, Space or Enter for the big button, M for missions, N for the map, H for help, Esc to pause or leave an attraction. The game pauses itself when the tab is hidden.

Settings (pause menu): master, music and effects volume, mute, camera sensitivity, walking speed, text size, reduced motion, bright flashes, graphics quality and time of day. Quality "Auto" picks low on phones and small devices and lowers the resolution if frames get slow.

## Testing hooks

`window.TREXO_DEBUG` has `setPos(x, z)`, `look(yaw)`, `speed(k)` (game-time multiplier), `rides.start(id)` and the live state, for automated tests.

## Put it online (GitHub Pages)

1. Create a public repository on github.com (for example `trexo-trailblazers`).
2. Upload everything in this folder so `index.html` is at the top level of the repository (drag the files into "Add file → Upload files", or `git push`).
3. In the repository: Settings → Pages → Source "Deploy from a branch", branch `main`, folder `/ (root)`, Save.
4. After a minute or two the game is at `https://<your-user>.github.io/trexo-trailblazers/`.
5. Make a QR code of that address (for example with any QR generator) and print it.
