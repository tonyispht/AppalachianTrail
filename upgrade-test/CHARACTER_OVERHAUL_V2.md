# Character overhaul – second pass

This pass extends the existing procedural character system rather than replacing its body rig or authored trail content.

## Appearance and variation
- Random hikers now draw from one shared hairstyle pool, allowing short, long, tied, textured, and shaved styles across the population rather than assigning most styles by sex.
- Hair length and grey variation have a wider range, including subtle early greying in some younger and middle-aged hikers.
- Trail accessories have more varied distribution: headbands, bandanas, sport sunglasses, gloves, gaiters, and practical accessory colors.
- Accessory color choices survive hiker-build export/import.

## Motion and physics
- Secondary-motion springs now substep at a consistent maximum timestep of 7 ms for every accepted frame delta (up to the existing 250 ms update guard). This avoids the previous eight-step cap producing much larger integration steps during frame stalls.
- Hair, tails, braids, and loose garment springs have slightly more controlled damping and travel limits.
- Existing motion remains driven by the hiker rig's acceleration and local airflow; no new physics dependency was introduced.
- Garment materials now use physical shading with restrained waterproof-shell/leather clearcoat and soft fleece/knit sheen, while retaining the existing procedural fabric normal maps.

## Existing model systems retained
- Procedural male/female body shaping and skeletal skinning.
- Layered garment meshes, procedural fabric normal maps, material-specific roughness, shoes, socks, gaiters, gloves, pack straps, hats, glasses, and tattoos.
- Procedural hair meshes for ponytails, braids, buns, pigtails, dreadlocks, waves, shag, mohawk, and other styles.
- Skeletal gait, arm/leg motion, pole placement, and the existing hair/cloth secondary-motion system.

## Validation
- JavaScript source syntax checked with Node's parser.
- A production bundle could not be regenerated in this environment because `npm ci` did not complete; the shipped `index.html` is therefore the pre-existing bundle. Run `npm ci` followed by `npm run build` in a network-enabled environment to regenerate it from the updated source.
