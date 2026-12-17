# Character model and hairstyle upgrade

This update builds on the game's existing MakeHuman-derived, skinned human mesh and morph-target system.

## Male and female silhouettes
- Adds a restrained sex-specific silhouette refinement pass after the existing MakeHuman macro and detail morphs.
- Refines shoulder, waist and hip transitions for male and female builds.
- Applies the same deformation to body vertices and virtual landmarks, so the skeleton, skinning, clothing layers, straps and hair fitting continue to use matching coordinates.
- Keeps age, height, weight, muscle, face and body-detail controls intact.

## New hairstyles
Added character-creator options and procedural geometry for:
- Pixie cut
- Textured crop
- Side part
- Undercut
- Slicked back
- Curtain layers
- Natural curls
- Rounded afro
- High ponytail
- Low bun
- French braid

Existing styles remain available. Hair uses the character's skull/head landmarks and collision profile, with the hat clearance and pack collision behavior retained.

## Build
The project uses its existing build process:

```bash
npm ci
npm run build
```

The standalone `index.html` must be regenerated after source changes. The source files are the authoritative updated implementation in this archive.
