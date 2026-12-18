# Body animation · Research and plan · December 18, 2026

> **Update, same day:** the plate heatmap below (step 1, D35) was rejected on review. The size change (D36) was kept. The heat now follows D37 and renders training as light. See *Second pass · Training as light* at the end.

This covers the open visual problem in M1 and M2. The training heat and the measured size change have to read clearly on the same body. It records the options considered, the chosen path, acceptance criteria and verification. All data is synthetic.

## What was wrong

Captured frames at 390 × 844 from the replay before this pass:

- **The heat looked painted on.** Each muscle was a soft, translucent wash with no visible edge. The back read as one flat triangle, the arms as blue sleeves, and blue showed through the shorts as a grey-blue smear. The relative scale (each muscle divided by the strongest muscle that week) hid moderate work.
- **The size change was hidden by its own highlight.** In the arm close-up, the broad gold band and repeating stripes covered the limb. The viewer saw the light but not the edge moving.
- **The shape was a procedural radial push.** `regions.js` scaled vertices away from a centre with a smooth falloff. It is honest but uniform, so a bigger arm looked like a swollen tube.

The underlying separation is sound: workouts change pigment in the fragment shader, readings change vertex positions. The problem is presentation, not the architecture.

## Options considered

| Option | What it offers | Why it was not chosen, or where it fits |
| --- | --- | --- |
| **Rive for the body** | Excellent 2D vector art, bones with vertex weights, meshes and runtime data binding. A Hevy-style front/back muscle chart would be easy to build and drive per muscle. | Rive's [GPU Canvas for 3D and shaders](https://rive.app/docs/runtimes/web/gpu-canvas) is still experimental on the web and needs one WebGL context per instance. A 2D chart cannot turn, and the sculpture is the product (D04, D05). Keep Rive for medals and the glint (D25, D28). |
| **Hevy-style 2D chart beside the body** | The most familiar way to read weekly muscle work. | It adds a second figure and competes with the sculpture. It also moves closer to cloning Hevy's interface. Rejected. |
| **Copy the Hevy chart's visual rules onto the 3D surface** | Discrete muscle plates, thin dark separations, neutral untrained muscles, and a light-to-deep blue scale. [Hevy's chart](https://www.hevyapp.com/features/muscle-group-workout-chart/) is legible because every muscle has a clear edge. | **Chosen for the heat.** It is a reading convention, not Hevy artwork. |
| **Blender shape keys and a painted muscle ID texture exported as GLB** | The industry route: artist-sculpted morph targets and pixel-crisp muscle masks. | Needs UVs, Blender and an artist pass that is not available in this environment. It remains the best long-term upgrade. |
| **Parametric body models** | SMPL/STAR have non-commercial licences, so we avoid them. [Anny](https://europe.naverlabs.com/blog/anny-a-free-to-use-3d-human-parametric-model-for-all-ages/) (NAVER, Apache 2.0, built on MakeHuman) is open, but it adds PyTorch and a new topology. | Not needed. Its foundation, MakeHuman targets, is already in our pipeline. |
| **MakeHuman circumference targets** | CC0 targets sculpted for tape measurements: `measure-upperarm-circ`, `bust-circ`, `waist-circ`, `hips-circ`, `thigh-circ`, `calf-circ` and `neck-circ`, each with increase and decrease. They are already fetched from the same pinned revision as our base. | **Chosen for the shape.** It replaces the uniform push with anatomically shaped growth and shrinkage. It is neutral about fat versus muscle, which suits D07. The `muscle` and `fat` targets are avoided because they imply a cause. |
| Babylon.js, Spline, model-viewer, Unity WebGL | Other 3D runtimes. | None solves the problem better than Three.js with custom shaders, and each would add weight or remove shader control. |

## Plan

1. **Segmented heat (shader only).** Interpolate the 12 baked muscle weights per pixel instead of per vertex. Choose the dominant muscle at each pixel and cut a crisp, antialiased edge at its half-weight contour. Draw a thin dark seam between neighbouring muscles and around each plate. Use an absolute blue scale so any trained muscle is visible. Dye the shorts more softly with the same edge. Resting muscles stay silver with faint seams.
2. **Readable reveal.** Remove the broad gold wash and repeated stripes. Keep the thin ring, a gold rim on the measured region and the old contour, so the moving edge is the brightest thing on screen.
3. **Sculpted circumference changes.** Bake MakeHuman circumference targets through the same pose, subdivision, refinement and relief as `figure.bin`. Split symmetric limb targets by side so left and right stay independent (D08). Calibrate each target so a recorded fractional change produces the same fractional change in mean radius at the tape height. Keep the procedural field for shoulders, abdomen and forearms, which have no matching target. Keep the ±18% bound (D21).
4. Verify, then update the milestone checklist and decision log.

## Acceptance criteria

- Front, side and back frames at 390 × 844 and 1280 × 800 show trained muscles as distinct plates with visible edges. The back shows separate traps and lats, and the arms separate biceps, triceps and forearms.
- An untrained week shows a silver figure. A lightly trained muscle is visibly blue, and a heavily trained one is deeper.
- No blue pixels on the hands, head or feet. The shorts show a softened dye only over the glutes and upper legs.
- In each comparison close-up, the limb edge and old contour are visible throughout the change. The gold does not cover the limb.
- Existing tests pass: weekly order, seeking, both sides, missing data, replay, wrist stability and identical geometry on replay.
- Sculpted targets: each reading moves only its own side, the recorded fraction matches the illustrated radius within 15% relative error, and `figure.bin` and `anatomy.bin` stay unchanged.
- Reduced motion still holds the front and uses discrete readings.

## Verification · December 18, 2026

Simulated in Chromium with SwiftShader software rendering. No physical device was used.

- **Heat.** Reviewed playback frames at 390 × 844 (8, 14.5, 40 and 66 s) and 1280 × 800 (3.5, 14.5, 66 and 120 s). Front, profile and rear views show separate plates for the traps, lats, deltoids, biceps, triceps, forearms, pecs, abs, quads, hamstrings, glutes and calves. A week with mostly heavy back work shows deeper traps than lats. The 2025 sample's weekly loads run from 0.18 to 0.71 (10th to 90th percentile). The scale's three steps sit inside that range. Hands, head and feet stay silver. The glutes show a softened dye on the shorts. **Weakest detail:** the lower edge of the abs plate is ragged where the baked field has deliberate ripples for the tendinous lines.
- **Shape.** `scripts/morphs.py` rebuilt the rest mesh byte-for-byte (`figure.bin` SHA-256 unchanged) before baking. At unit weight the targets change the tape-band radius by 8–25%. Unit tests confirm each sculpted region moves only its own side, that +10% and −8% readings appear within 15% of the recorded fraction at the tape, and that no sculpted reading moves the hands or feet by more than 0.05 cm. Close-ups at 134–150 s show the arm filling toward the biceps, the chest widening through the pecs and lats, and the thigh widening without a tube-like swell.
- **Reveal.** The gold now covers only the tape line and the region's silhouette. The previous contour remains visible as a dark line inside the new edge.
- **Tests.** `npm test`: 23 of 23 passed, including three new checks for the sculpted targets. The offline build opened with networking disabled at 320 × 680 with no console errors.

## Remaining and next test

- Physical phone review (V5, M1 review) is still outstanding. Ask a first-time viewer which muscles were trained in the back view and which region changed size in each comparison.
- Smooth the lower margin of the abs plate in `heat.js` and rebake `anatomy.bin`.
- Shoulders, abdomen and forearms still use the procedural push. MakeHuman has no matching circumference target. A Blender shape-key pass is the long-term option.
- Performance on a mid-range phone is unmeasured. The fragment shader now loops over 12 weights per pixel.

## Second pass · Training as light (D37)

**Why the plates failed.** Flat paint on a smooth figure reads as stickers, however clean the edges are. Hevy's flat chart works because the whole chart is flat. On a lit 3D sculpture, colour has to behave like the material or like light.

**What changed.** `material.js` computes a soft glow from all twelve muscle weights, so there are no hard cut lines. For the dominant muscle at each pixel, it draws fine striations along the muscle's fibre direction: a fan toward the humerus for the pecs, toward the shoulder for the traps, toward the armpit for the lats, vertical for the abs, around the limb axis for the arms and legs, and diagonal for the glutes. Each fibre gets slight wobble and its own brightness. Striations fade to their average where they would alias. The light wraps toward the silhouette and cools the stone underneath. `glow.js` adds a half-resolution bloom of the brightest fibre cores only, blurred at half and quarter resolution and added over the frame. The browser swatch test now expects light, medium and heavy weeks to be blue and progressively brighter.

**Verified.** `npm test`: 23 of 23 passed. Frames reviewed at 390 × 844 (3.5, 8, 40 and 66 s) and 1280 × 800 (3.5, 14.5 and 66 s): pec fan, vertical abs, deltoids, trap and lat fibres, glutes under the shorts, faint lightly trained quads. The first bloom setting washed everything to white. It was reduced to a halo. The offline file rebuilt.

**Open.** No physical phone or frame-rate measurement yet; the bloom adds one half-resolution body render and six small blur passes per frame. Fibre density is tuned for the full-height shot.

## Colour · Red (D38)

The owner asked for red. The first attempts looked salmon. Two causes: highlights and the cool rim light washed over the glow, and colours set in linear light gain lightness on screen. The final palette uses linear crimson-to-scarlet values, darkens the stone under the glow and damps the satin highlights on lit muscle. Reviewed at 390 × 844 at 3.5, 8, 40 and 66 s. The browser swatch test now expects red that brightens with load.

## Colour review · Red or blue (P08)

Append `#blue` to the local or phone link to see the blue palette. Without it, red is shown. The first blue looked muddy for light weeks, so its light end was raised. Compared at 390 × 844 at 3.5 s (chest and arms) and 66 s (back-heavy week).
