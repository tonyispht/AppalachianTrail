# Character animation upgrade

This update builds on the existing MakeHuman-based character system rather than replacing its rig, body-shape targets, clothing, hair, equipment, or customization pipeline.

## Changes

- Refined the physically based skin material with more detailed normal response, softer warm sheen, and restrained clearcoat to improve how skin catches outdoor light.
- Added energy-aware fatigue to the third-person player animation. Fatigue is derived from the game's existing 0–100 energy value and fades smoothly as energy recovers.
- Added grade-aware posture: uphill travel increases forward lean and knee/toe lift; downhill travel adds a more cautious braced posture.
- Added subtle breathing motion to the upper torso. Breathing rate and amplitude increase with fatigue and running.
- Added small fatigue-driven changes to shoulder posture and arm swing so the hiker's movement is less mechanically uniform.
- Added subtle head scanning while moving, rather than limiting all head motion to idle states.
- Kept the existing skeleton, skinned meshes, character creator, clothing, packs, poles, crowd system, and saved character formats intact.

## Build

Run `npm ci` and then `npm run build` from the project directory. The build script regenerates the self-contained `index.html` used by GitHub Pages.
