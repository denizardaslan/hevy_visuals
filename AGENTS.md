# Working on Sculpt

Read [README.md](README.md), [decisions](docs/DECISIONS.md) and the relevant [milestone](docs/MILESTONES.md) before starting. Follow the user's current scope. Planning tasks stay documentation-only. No application framework, package manager or test command has been set up yet.

## Protect the experience

- Keep the sculpture, the date and the timeline central. Read [the storyboard](docs/EXPERIENCE.md) before changing the interface. Prefer removing a control over adding another screen.
- Workouts affect light. Only recorded circumferences affect shape. Never infer muscle gain from exercise volume, weight, a missing value or elapsed time.
- Preserve the independent identity. Avoid Hevy logos, cloned app navigation and claims of endorsement.
- Use synthetic fixtures in examples, tests, screenshots and demos. Keep credentials, tokens, private measurements and raw account responses out of source control, logs and client bundles. Follow [the technical plan](docs/TECHNICAL.md).
- Record asset provenance and usage rights before distributing models, textures, fonts or audio.

## Working agreements

- Define acceptance criteria before implementation. Before marking work complete, run the unit, integration, end-to-end and regression checks relevant to the change, and record any failures or skipped checks and why.
- Keep tasks small. Update the milestone checklist when work is verified. Record remaining blockers and the next useful test. For visual changes, review actual playback on a narrow phone viewport and desktop. Identify simulated versus physical device testing.
- Test repeat playback, backwards seeking and incomplete data when changing timeline logic. Check reduced motion and legibility when changing the camera or animation.
- Append material decisions to the log with a date, status, reason and consequences. Reference a superseded entry by ID so the history survives. Keep proposals separate from approved scope.
- Check the current [competition sources](docs/COMPETITION.md) before review or release. A task in the roadmap does not authorize external submission, posting or spending.
- In handoffs, list what changed, what was verified and what remains untested.
