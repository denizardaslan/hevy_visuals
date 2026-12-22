# Milestones and tasks

Proposed dates in Istanbul time. The [M2 replay preview](M2.md) is underway alongside the [M1 phone review](M1.md). The review lead time is unknown, so prepare review materials alongside the player. Revisit dates if approval or model licensing becomes a blocker.

## M1 · Prove the sculpture · Dec 17–20

- [x] M1.1 Gather original or licensed model candidates. Record license and redistribution rights. Choose a neutral pose with clear gaps around the arms.
- [x] M1.2 Frame a matte figure on a dark stage at phone size. Compare silhouettes and lighting before adding interface chrome.
- [x] M1.3 Animate the [first motion study](EXPERIENCE.md) with synthetic records. Test one arm expanding, the waist contracting and a steady camera during workouts.
- [x] M1.4 Check the portal's support for dated, side-specific measurements and exercise metadata. Record unknowns for the authorized account test.
- [ ] M1 review (formerly task M1.5) · Review the clip on a phone. Record the selected model, visual direction, weakest transition and any feasibility blockers.

**Done when** a viewer can distinguish a workout from a measurement without explanation, and the mesh remains convincing in close-up and full view.

## Milestone 1.5 · Make measured change visible · Before M2

- [x] V1 Refine the shoulder, upper arm, torso and leg silhouettes. Review the matte surface and lighting at full height and in close-up.
- [x] V2 Amplify regional changes within a bounded visual scale. Preserve exact labels, show that the illustration is amplified and keep the other side fixed.
- [x] V3 Choreograph the camera, illuminated measurement line, moving highlight and fading reference contour. Distinguish them from blue workout illumination. Keep a static reduced-motion alternative.
- [x] V4 Verify the complete sequence, comparison, backwards seeks and replay on narrow and wide screens.
- [ ] V5 Show an uncoached viewer the replay on a physical phone. Ask which region changed, in which direction, and whether any exercise alone appeared to change size. Refine the weakest moment before M2.

**Original visual target (superseded by D21)** — the arm grows and the waist narrows visibly without relying on the numbers. At 320 CSS pixels wide, aim for at least 10 pixels of arm width change and 16 pixels at the waist at identical close-up framing. Check natural joins, clear silhouettes and readable measurements. A viewer should distinguish light from recorded change without interpreting either as proof of muscle gain.

### Second visual pass

- [x] V6 Replace the procedural mannequin with a licensed anatomical sculpture. Check face, fingers, stance, clothing and side views under directional light.
- [x] V7 Show recorded chest, thigh and calf changes alongside the arm and waist. Verify independent sides, missing baselines and deformation in both directions.
- [x] V8 Stage perspective camera arcs and elevation changes around each measurement. Hold framing through deformation, maintain previous size references in 3D, avoid moving during workouts and offer fixed framing for reduced motion.
- [x] V9 Review narrow and desktop playback, quantify visible changes, verify replay, comparison and seeking. Keep physical review V5 outstanding until observed.

### Third visual pass · Front view (frequency superseded by D22)

- [x] V10 Replace the muscular base with a lean adult figure. Match the direction and relative scale of the tape changes. Keep unsupported areas such as wrists stable.
- [x] V11 Hold a straight-on view, including comparison. Use one short zoom, light pulse and return per measurement day. Move down the body across dates, skipping missing, first and unchanged readings. Apply all actual changes together.
- [x] V12 Check full-body recovery between days, multi-region selection, both sides, sparse data, reduced motion and replay on phone and desktop viewports. Judge legibility at the new scale. The earlier amplified pixel targets are historical.

## M2 · Build the replay and demo · Dec 21–27

**Current replay review** — [M2.10–M2.15](M2.md) replace the earlier camera and caption plan. Verify nine continuous rotations (D39), neutral resting areas, a week-by-week glowing heatmap and up to three stable front-facing comparisons after the last turn.

**Earlier replay review** — Use a two-year synthetic history. Allow one close-up across one to six comparable change days, at most two spaced close-ups across longer histories, and none without changes. Keep all other dates wide. Hold the camera steady through the change, show the previous and new readings with a signed difference, and allow at least five seconds for each rising record. Check that the records clear before measurement dates. Check static reduced motion, backward seeks, speed, comparison and repeat playback at 320 px and desktop widths.

- [ ] M2.1 Confirm the rendering stack, timeline approach and hosting candidate. Create the smallest runnable project and document setup and test commands.
- [x] M2.2 Build the shared event format and synthetic history. Include two years of workouts, breaks, sparse readings and changes in both directions.
- [x] M2.3 Extend morphs to supported regions. Validate combined changes and independent left/right movement. Document unsupported fields.
- [x] M2.4 Implement date, exercise caption, light pulses, measurement transitions and pacing for dense histories.
- [x] M2.5 Add play/pause, timeline markers, scrubbing, speed, replay, final outline and hold-to-compare. Test seeking in both directions.
- [ ] M2.6 Assemble the three responsive states. Test reduced motion, keyboard access and portrait layouts. Publish a labeled demo when authorized.
- [x] M2.6a Verify the opening scene and one-tap demo on simulated phone and desktop. Verify the separate short recording file on a simulated phone. Physical phone capture remains open.
- [x] M2.6b Load the personal recording from an opt-in loopback homepage. Verify the ten-second heatmap, measurement sequence and four-stat finish at narrow and desktop widths. Safari capture remains open.
- [x] M2.6c Render the 30-second synthetic Reddit cut and verify the 60 fps video, the separate captions and the final totals.
- [x] M2.6d Restore three individually timed workout medals and the animated four-medal finish in the standalone synthetic recording player. Verify narrow and desktop playback.
- [x] M2.6e Autoplay the 22-second cut on the public page with a highlighted Hevy connection in the header. Verify phone and desktop openings, consent pause, replay, backward seeking and reduced motion (D60).
- [x] M2.6f Give both upper arms the same fictional change while keeping one left-arm callout. Verify synchronized playback, backward seeks, and reduced motion (D61).
- [ ] M2.7 Prepare OAuth registration, stable callback plan, privacy draft and integration review checklist.
- [x] M2.8 Prototype sparse stat medallions rising behind the front-facing figure for a verified personal record or longest workout to date. Keep the silhouette, date and timeline clear, pause the background on measurement beats and provide a static reduced-motion treatment. Check for repeats and unsupported claims.
- [x] M2.9 Show overlapping workout medallions on both sides throughout wide playback. Include session duration, training totals and lift records from the elapsed history. Fade progressively in the upper third and disappear at the top. Keep them behind the sculpture, clear the featured close-up and comparison, and provide static reduced motion. Verify no future data, no repeated records, repeatable seeks, legibility at 320 px and desktop playback.
- [x] M2.10 Turn once over the training history, then settle facing forward. Show recent training as heat on the rotating surface. Keep the medallions, date and playback controls, remove exercise and measurement captions during the turn. Interpolate only between valid readings of the same site and side.
- [x] M2.11 Finish with up to three front-facing comparisons across arms, torso and legs. Inspect first and latest values, the before hold, the reveal and camera stability. Check seeking, sparse histories, replay, reduced motion and phone and desktop rendering.
- [x] M2.11a Verify Hold to compare includes all 14 supported measurement sites in the demo, including both sides outside the three close-ups.
- [x] M2.12 Use only shades of blue on trained muscle groups. Show each workout on its date, make higher recent set counts and heavier loads on the same lift darker, and return resting regions to neutral. Check front, side and back outlines, gaps, backward seeks and the unchanged comparison sequence at phone and desktop widths.
- [x] M2.13 Aggregate Monday–Sunday sessions before animating the heat. Make a continuous transition from one completed week to the next, leave breaks neutral and preserve deterministic seeking. Compare Rive and a 3D anatomical atlas on the rotating surface. Check actual playback, muscle readability, reduced motion and the first-to-latest finale on phone and desktop.
- [x] M2.14 Replace the sharp color cutouts with continuous shading across the mesh. Inspect the collarbones, ribs and arms at close range as well as front, side and back playback. Keep the weekly order, light-to-deep blue scale and measurement reveals.
- [ ] M2.16 Make weekly heat legible. The plate version (D35) was rejected. Its replacement renders training as red light, with fibre striations and bloom (D37, D38). Reviewed in Chromium at 390 × 844 and 1280 × 800. Awaiting owner approval and a physical phone check. See [the animation plan](ANIMATION.md).
- [x] M2.17 Replace the radial push with calibrated MakeHuman circumference targets and keep the reveal edge visible (D36). Verified by unit tests for side, calibration and extremities and by close-up frames at 390 × 844. Physical phone review is still outstanding.
- [ ] M2.15 Compare three, five and seven turns over the sample. Return to front before comparison. Keep the weekly blends and the smooth edges from M2.14, restore neutral resting anatomy and make weekly emphasis easy to identify in blue. Verify low, high and absent activity, profile and rear views, seeking and reduced motion.
- [x] M2.18 Drag the sculpture in either direction during training. Verify the date advances while held, faster flicks coast farther, pause allows precise inspection and seeking or replay resets the angle. Check mouse, touch, cancellation, reduced motion and frontal endings with and without measurements.

**Done when** a visitor can play the sample, inspect a date, compare and replay without signing in. Seeking to a date reproduces the same data as normal playback.

## M3 · Connect real accounts privately · Dec 28–Jan 3

**Started early, December 18** — A local, loopback-only personal replay is built and tested against a synthetic fake of Hevy ([M3 notes](M3.md), D40). The live OAuth flow reaches Hevy sign-in. A separate workout-only check used the owner’s connected Hevy account. The owner reported seeing personal data after connecting. Measurement availability and exact date checks remain open.

- [ ] M3.1 Register the OAuth app and configure the HTTPS callback and server secrets. Confirm actual scopes and response fields with an authorized test account. *The Cloudflare HTTPS callback is registered. The owner’s real-account sign-in reached the earlier Render callback. Verify real-account replay, scopes and disconnect on Cloudflare.*
- [x] M3.1a Prepare a password-protected, single-instance HTTPS test mode. Verify the canonical callback, secure cookies, private history and disconnect against synthetic Hevy responses. See [hosted test setup](M3.md#hosted-https-test).
- [x] M3.1b Deploy the private test over HTTPS and verify the password gate, assets, callback URL and secure cookies on the live host.
- [x] M3.1c Open the HTTPS test URL. Verify play starts in a fresh phone and desktop browser and personal history requires a Hevy session.
- [x] M3.1d Deploy the public replay and OAuth backend to Workers Free at `sculpt.denizaa.com`. Verify the live HTTPS route, static assets, secure cookie, registered callback, denial and unauthenticated history. Verify sign-in, long history, refresh and disconnect with synthetic data at phone and desktop widths in the local Worker runtime (D62).
- [ ] M3.2 Normalize paginated workouts and measurements into the demo player format. Check dates and values against Hevy without storing private examples. *The normalizer and timeline processed real workouts in memory through the Hevy connector. Verify dates and two circumference readings after browser consent.*
- [x] M3.3 Handle no history, workouts only, weight only, a single reading and incomplete regional coverage. Keep demo and personal data separate. *Verified with synthetic data in unit and browser tests. Weight is not yet shown as text (EXPERIENCE.md).*
- [x] M3.3a Verify workout-only heat, a jump to an active week and reversible sample sizes on simulated narrow and desktop screens (D41–D42).
- [x] M3.3b Test the short personal replay and consistent Show heatmap label on simulated phone and desktop. Owner pacing review remains open (P09).
- [x] M3.3c Adopt 50 seconds for personal training, remove both trial controls and verify automatic heat and recorded comparisons (D43).
- [x] M3.3d Verify the workout-only replay fades to neutral and can restart on phone and desktop viewports (D44).
- [x] M3.3e Replace the final date with three Rive medals for total workouts, working sets and gym time. Verify the last session is included, comparisons finish first, heat stays off and replay, backward seeks and reduced motion work at phone and desktop sizes.
- [x] M3.3f Enlarge and move the closing medals under the figure, count up to four totals and verify per-set volume (D46).
- [x] M3.3g Stage two medals on either side with a rising entrance, fixed totals, ongoing shimmer and rounded hours (D47).
- [x] M3.3h Bring the closing pairs closer to the figure and verify the clearance at 320 and 1280 px.
- [x] M3.3i Align rising medals with the closer closing pairs and check both playback modes.
- [x] M3.3j Replace Volume with Active weeks and verify distinct calendar weeks and label fit (D48).
- [x] M3.3k Balance rising records with attendance, volume and time. Verify dense histories, milestone crossings, spacing, missing data and repeatable playback (D66).
- [ ] M3.4 Test permission denial, expired sessions, API failure, retry, disconnect and deletion. Inspect logs, caches and session isolation. *All covered locally against the fake, including log scanning and a second-browser check. Real-account behaviour, Hevy-side revocation and hosted caches remain.*
- [ ] M3.4a Reuse the replay on reload, stop on Hevy’s rate limit and recover from stale sign-in links (D67). *Covered with synthetic data. Verify a long real history on the live Worker.*
- [ ] M3.5 Verify asset rights and independent branding, then request integration review when authorized. *The [privacy notice and public contact](https://sculpt.denizaa.com/privacy) are live. See the [integration review notes](COMPETITION.md#sculpt-integration-review) for what remains.*
- [x] M3.5a Enable default-on replay and Hevy connection totals with private access (D64, D65). Verify opt-out, concurrency and persistence after a local Worker restart. Verify the live count, the notice and the off switch at simulated phone and desktop widths. See [usage statistics](M3.md#usage-statistics).

**Done when** a private tester can connect, verify a known change and disconnect safely. Record review status separately from competition submission.

## M4 · Beta and polish · Jan 4–8

- [ ] M4.1 Test with consenting users under Hevy’s pre-approval test allowance. Include a sparse account and a detailed history.
- [ ] M4.2 Observe first-time viewers without coaching. Check comprehension, timing, camera comfort and whether they discover comparison.
- [ ] M4.3 Test iOS Safari, Android Chrome and desktop. Record device, load time, playback smoothness, memory issues and 3D fallback behavior.
- [ ] M4.4 Fix the most disruptive issues. Repeat the M1 motion study and M2 seeking tests. Follow up on review and document outstanding conditions.

**Done when** the phone experience is readable and stable, and every known release blocker has a documented resolution or next action.

## M5 · Launch and submit · Jan 9–15

- [x] M5.0 Deploy D67 and D68. Verify the live link preview, credits and the absence of the Cloudflare analytics script.
- [ ] M5.1 Confirm Hevy approval and public OAuth activation. Let every eligible Hevy user connect without a Sculpt invite list or account cap. From a fresh browser, verify the production URL, consent, private replay and disconnect with an eligible account outside the pre-approval test group. This also verifies the judge flow. Escalate pending review to the organizers early.
- [ ] M5.2 Finalize name, pitch, test instructions and three sample screenshots. Prepare optional trailer and check repo access requirements.
- [ ] M5.3 Complete the [competition checklist](COMPETITION.md). Recheck deadlines, permissions, privacy disclosures and the entry form.
- [ ] M5.4 Freeze and identify the tested build. Have the entrant approve and submit the finished entry. Record confirmation privately.

**Done when** the entry is confirmed, the submitted version is identifiable and judges can use their own accounts.

## M6 · Judging and handoff · Jan 16–20

- [ ] M6.1 Keep the submitted experience available. Monitor service health without collecting personal training data. Record any necessary reliability fixes.
- [ ] M6.2 If approved by the owner, share the synthetic demo in permitted communities and collect feedback.
- [ ] M6.3 Review ongoing hosting, API eligibility, support and deletion responsibilities after judging.

**Deferred** — Extra PR effects and video export remain optional. Cut these first if the schedule tightens. Protect the sculpture, accurate playback, accessibility and real-account testing.
