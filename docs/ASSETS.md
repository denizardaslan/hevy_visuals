# Sculpture provenance · December 18, 2026

The current replay adapts the [MakeHuman HM08 core mesh and targets](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data). [MakeHuman's asset license](https://static.makehumancommunity.org/about/license.html) and the headers of the OBJ and each target explicitly identify these as [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Modification and redistribution are permitted. Credits include Manuel Bastioni, Data Collection AB, Joel Palmius, Jonas Hauquier and the MakeHuman community. No MakeHuman application code, third-party clothing or skin textures are included.

The generator records the exact input list, proportions, pose, subdivision and output format. The study uses a lean adult sculpture with sculpted training shorts. Material, movement and lighting are authored for Sculpt. System fonts only. Three.js is MIT licensed and its notice accompanies the runtime and offline preview.

## Rebuilding the mesh

The included `study/figure.bin` and `study/anatomy.bin` form a matched pair. After any changes to the mesh, rebuild the muscle weights using the instructions below. To edit the base, run `python3 scripts/figure.py` from the repository root. This optional authoring step uses Python's standard library to fetch the pinned OBJ and targets on first use and caches them in `.local-tools/mh/`. It includes the body and eye helpers only. The arm weight is taken before the pose changes, so a hand beside the pelvis cannot inherit a hip reading. The pipeline lowers the arms, bends the elbows, narrows the stance, subdivides the surface and sculpts local relief. It builds a 56,806-vertex indexed mesh. The shorts use a surface offset and a shader with a defined waistband and hem.

The binary starts with a little-endian unsigned 32-bit vertex count. Each vertex has four signed 16-bit integers for x, y, z in hundredths of a centimetre and the arm weight in thousandths. The remainder contains unsigned 16-bit triangle indices. Normals are generated after each shape change.

The fixed base blends average-muscle targets with 15% of the maximum-muscle target plus local definition around the shoulder, arm, thigh and trunk. Sculpted folds and volume catch a single continuous lighting treatment across the resting and trained areas. These static features remain identical for every workout. No individual’s measurements are embedded in this asset.

## Animated medals · December 18, 2026

The medal artwork, keyframes and SVG symbols are original project work. No marketplace graphics, external fonts or scripts are included. The source is [Rive Markup Language](../art/medal/scene.rml). Rive CLI 1.15.0 renders 64 frames locally and FFmpeg packs them into the bundled WebP atlas. Run `bash scripts/medal.sh` with both tools on the path and a Vulkan renderer to regenerate it. The atlas is included so the browser can seek directly to a frame and run offline. No Rive account, Rive runtime binary or published Rive file is bundled.

## Anatomy highlight · December 18, 2026

The [glint](../art/glint/scene.rml) is original Rive artwork created for the measuring ring. The 16-frame WebP sheet uses 128 px frames. The Three.js sprite samples the atlas in replay time and travels along the projected front arc of the measuring ring. The previous contour, surface displacement and heatmap remain native 3D geometry and shader effects. Run `bash scripts/medal.sh glint` to regenerate the glint alone or `bash scripts/medal.sh` to regenerate both atlases. The first OpenGL render on the cloud machine failed. The software Vulkan renderer produced both previews.

## Weekly training surface · December 18, 2026

The muscle map is adapted from [Muscle Atlas by BeastX889](https://github.com/BeastX889/muscle-atlas-3d/tree/d6ea0ec5678aabaedb4fc25883bd97421c445690), based on [Z-Anatomy](https://www.z-anatomy.com/) and BodyParts3D © The Database Center for Life Science, Japan. The [source mesh](https://github.com/BeastX889/muscle-atlas-3d/blob/d6ea0ec5678aabaedb4fc25883bd97421c445690/assets/body.glb) and Sculpt’s adapted map are [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Sculpt extracts selected muscles, reprojects them onto the posed sculpture and combines those projections with soft anatomical volumes. Seven smoothing passes along connected mesh edges give each vertex twelve continuous weights. Each weight is stored as one normalized byte in `study/anatomy.bin` in the group order defined in `study/heat.js`. These are approximate anatomical landmarks for illustration.

To regenerate, save the linked body.glb locally, run `npm ci`, then `node scripts/anatomy.mjs path/to/body.glb`. The authoring script verifies the input checksum. The original GLB and the authoring dependencies are unnecessary for playback.

## Circumference targets · December 18, 2026

`study/morphs.bin` holds per-vertex deltas baked from the CC0 MakeHuman `measure/measure-{neck,bust,waist,hips,upperarm,thigh,calf}-circ-{incr,decr}` targets at the same pinned revision as the base mesh. The fetch step refuses any file without the CC0 header. Run `python3 scripts/morphs.py` after `scripts/figure.py`. It replays the sculpture's pose, subdivision, torso refinement and relief for each target and checks that the rest mesh still matches `study/figure.bin`. It then splits limb targets by side, applies the arm-membership taper, and records the fractional change in mean radius at each tape band. The file is a 32-bit header length, a JSON manifest, then for each target 16-bit vertex indices and 16-bit deltas in thousandths of a centimetre. `figure.bin` and `anatomy.bin` are unchanged by this step.

### Closing summary · December 18, 2026

The four finishing medals reuse the original artwork and 64-frame Rive atlas described above. The flame, barbell and clock use the same project-authored SVG paths as the rising medals. The volume weight is an original SVG path drawn for Sculpt. No additional artwork, runtime or redistribution terms are required.

### Entry screenshots · December 22, 2026

The images in `docs/entry/` are captures of Sculpt's full demo with fictional data. They show the adapted muscle map credited above.

`docs/media/sculpt-demo.mp4` is the owner's screen recording of the short fictional demo, used for the Reddit post and README. `docs/media/sculpt-demo.gif` is made from it.

### Link preview and icons · December 22, 2026

`study/share.png` is a frame of the fictional demo with original text, and `study/touch-icon.png` is the project’s own mark. `node scripts/share.mjs` regenerates both. The preview shows the adapted muscle map, credited on the [credits page](../study/credits.html).
