# Milestones and tasks

Proposed dates in Istanbul time. All implementation tasks are open. Start with M1. The review lead time is unknown, so prepare review materials alongside the player. Revisit dates if approval or model licensing becomes a blocker.

## M1 · Prove the sculpture · Dec 17–20

- [ ] M1.1 Gather original or licensed model candidates. Record license and redistribution rights. Choose a neutral pose with clear gaps around the arms.
- [ ] M1.2 Frame a matte figure on a dark stage at phone size. Compare silhouettes and lighting before adding interface chrome.
- [ ] M1.3 Animate the [first motion study](EXPERIENCE.md) with synthetic records. Test one arm expanding, the waist contracting and a steady camera during workouts.
- [ ] M1.4 Check the portal's support for dated, side-specific measurements and exercise metadata. Record unknowns for the authorized account test.
- [ ] M1.5 Review the clip on a phone. Record the selected model, visual direction, weakest transition and any feasibility blockers.

**Done when** a viewer can distinguish a workout from a measurement without explanation, and the mesh remains convincing in close-up and full view.

## M2 · Build the replay and demo · Dec 21–27

- [ ] M2.1 Confirm the rendering stack, timeline approach and hosting candidate. Create the smallest runnable project and document setup and test commands.
- [ ] M2.2 Build the shared event format and synthetic history. Include two years of workouts, breaks, sparse readings and changes in both directions.
- [ ] M2.3 Extend morphs to supported regions. Validate combined changes and independent left/right movement. Document unsupported fields.
- [ ] M2.4 Implement date, exercise caption, light pulses, measurement transitions and pacing for dense histories.
- [ ] M2.5 Add play/pause, timeline markers, scrubbing, speed, replay, final outline and hold-to-compare. Test seeking in both directions.
- [ ] M2.6 Assemble the three responsive states. Test reduced motion, keyboard access and portrait layouts. Publish a labeled demo when authorized.
- [ ] M2.7 Prepare OAuth registration, stable callback plan, privacy draft and integration review checklist.

**Done when** a visitor can play the sample, inspect a date, compare and replay without signing in. Seeking to a date reproduces the same data as normal playback.

## M3 · Connect real accounts privately · Dec 28–Jan 3

- [ ] M3.1 Register the OAuth app and configure the HTTPS callback and server secrets. Confirm actual scopes and response fields with an authorized test account.
- [ ] M3.2 Normalize paginated workouts and measurements into the demo player format. Check dates and values against Hevy without storing private examples.
- [ ] M3.3 Handle no history, workouts only, weight only, a single reading and incomplete regional coverage. Keep demo and personal data separate.
- [ ] M3.4 Test permission denial, expired sessions, API failure, retry, disconnect and deletion. Inspect logs, caches and session isolation.
- [ ] M3.5 Publish privacy and contact information. Verify asset rights, independent branding and hosting configuration. Request integration review as soon as the complete flow is ready and authorized.

**Done when** a private tester can connect, verify a known change and disconnect safely. Record review status separately from competition submission.

## M4 · Beta and polish · Jan 4–8

- [ ] M4.1 Test with consenting users within the ten-account limit. Include a sparse account and a detailed history. Confirm capacity for judges.
- [ ] M4.2 Observe first-time viewers without coaching. Check comprehension, timing, camera comfort and whether they discover comparison.
- [ ] M4.3 Test iOS Safari, Android Chrome and desktop. Record device, load time, playback smoothness, memory issues and 3D fallback behavior.
- [ ] M4.4 Fix the most disruptive issues. Repeat the M1 motion study and M2 seeking tests. Follow up on review and document outstanding conditions.

**Done when** the phone experience is readable and stable, and every known release blocker has a documented resolution or next action.

## M5 · Launch and submit · Jan 9–15

- [ ] M5.1 Confirm approval before opening public OAuth access. Verify the production link and judge flow from a fresh browser. Escalate pending review to the organizers early.
- [ ] M5.2 Finalize name, pitch, test instructions and three sample screenshots. Prepare optional trailer and check repo access requirements.
- [ ] M5.3 Complete the [competition checklist](COMPETITION.md). Recheck deadlines, permissions, privacy disclosures and the entry form.
- [ ] M5.4 Freeze and identify the tested build. Have the entrant approve and submit the finished entry. Record confirmation privately.

**Done when** the entry is confirmed, the submitted version is identifiable and judges can use their own accounts.

## M6 · Judging and handoff · Jan 16–20

- [ ] M6.1 Keep the submitted experience available. Monitor service health without collecting personal training data. Record any necessary reliability fixes.
- [ ] M6.2 If approved by the owner, share the synthetic demo in permitted communities and collect feedback.
- [ ] M6.3 Review ongoing hosting, API eligibility, support and deletion responsibilities after judging.

**Deferred** — Drag rotation, extra PR effects and video export remain optional. Cut these first if the schedule tightens. Protect the sculpture, accurate playback, accessibility and real-account testing.
