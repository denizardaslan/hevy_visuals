# Sculpt

*Watch your training take shape.*

An independent, mobile-first web companion for Hevy. Press play to see the sculpture turn nine times through two years of sample training. Resting areas stay silver-gray. Trained muscles glow red from inside, with fibre lines along each muscle. More sets or heavier loads on the same lift make the glow brighter. The map blends from one completed calendar week to the next. Recorded circumferences drive the shape.

**Milestone 2 replay preview · December 18, 2026.** The first 132 seconds cover two years of fictional training. The date advances while 73 medallions with Rive artwork rise behind the figure. Pausing shows the exact date. The sculpture stops facing forward, then compares the first and latest measurements of the right upper arm, chest and left thigh. Hold the comparison button at the end to compare all 14 measured regions in the demo, including both sides. The 2½-minute preview needs WebGL 2 and works offline without an account.

## Run the study

With Node 22 and npm on your path, run `npm ci` and `npm start`. Open the address it prints and press Play. This is [localhost:4173](http://localhost:4173/) when no Hevy credentials are configured. Startup uses the included [posed mesh](docs/ASSETS.md) and copies Three.js into the served `study/` directory. The server only listens on loopback. Python 3 is needed only for the mesh scripts.

Drag left or right on the sculpture to turn it while the calendar plays. Hold still to inspect a muscle as the heat changes. Flick to spin faster, then let the automatic turn take over. Pause for precise positioning. The figure returns to the front for comparisons and totals. Seeking resets your viewing angle.

Drag the timeline or use its arrow keys to inspect an event. The speed button cycles through 1×, 0.75×, 0.5× and 1.5×. Reduced motion allows direct dragging, disables automatic turning and coasting, keeps the camera and medallions still and switches directly between observed sizes. At the end, hold to compare or focus the comparison button and use Enter to toggle. After the last comparison, four Rive medals rise beside the sculpture, two on each side. They count up to total workouts, working sets, gym time and active weeks. The coins continue to shimmer while the labels stay still. Each Monday–Sunday week with at least one workout counts once. Without comparisons they appear as training ends. Gym time adds the recorded session minutes and rounds the total to the nearest hour. A plus indicates missing durations and a dash means no time was available. Replay resets the readings and camera.

After changing the base mesh, run `python3 scripts/figure.py` and then `python3 scripts/morphs.py` to rebake the circumference targets. Run `npm run offline` to build the self-contained `Sculpt.html`. Run `npm test` for timeline, camera, geometry, normalization and account-flow checks. For browser checks, install Chromium with `npx playwright install chromium` and run `npm run test:browser`. It covers demo playback and the account flow against a local fake of Hevy. Alternatively set `CHROMIUM_PATH` to an installed Chromium executable. See the [replay findings](docs/M2.md) for test coverage and open questions.

The [muscle surface](docs/ASSETS.md#weekly-training-surface--december-18-2026) was adapted from [Muscle Atlas by BeastX889](https://github.com/BeastX889/muscle-atlas-3d), [Z-Anatomy](https://www.z-anatomy.com/) and BodyParts3D © The Database Center for Life Science. The adapted map is [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## See your own data

The local server can play your own Hevy history in the same player. It holds your data and tokens in memory only. Nothing is written to disk, and nothing leaves your computer except requests to Hevy. See [the M3 notes](docs/M3.md).

1. Copy `.env.example` to `.env` and choose one option:
   - **OAuth app** — Create an app at [developers.hevy.com/apps](https://developers.hevy.com/apps) with read access to workouts, exercises and body measurements. Register `http://localhost:3000/api/auth/callback/hevy` as its redirect URI. Fill in `HEVY_CLIENT_ID`, `HEVY_CLIENT_SECRET` and `HEVY_REDIRECT_URI`.
   - **Personal API key** — With Hevy Pro, set `HEVY_API_KEY`. Anyone who can reach this local server can then read your account, so use this option only on your own machine.
2. Run `npm start` and open the printed address, [localhost:3000](http://localhost:3000/) for OAuth.
3. Choose **Connect Hevy**, read the notice and continue. When you return, the header reads *Your Hevy data · Private* and the replay uses your workouts and circumferences. Workouts light the figure. Only recorded circumferences change its shape.
4. **Disconnect** clears the session. Add `?demo` to the address to watch the sample while connected. To revoke Sculpt's access entirely, remove it in Hevy's settings.

### Workout-only playback

Personal training plays for up to 50 seconds, followed by six seconds per comparison from recorded circumferences. Add `?full` for the original pace. Heat appears automatically. When muscle metadata is missing, Sculpt checks exact standard exercise names and notes matches in the source label’s tooltip. Unknown exercises remain unlit. A silver figure can also mean a rest week or that the first week has not closed yet.

## Start here

| Document | Use it to |
| --- | --- |
| [Experience](docs/EXPERIENCE.md) | Walk through the three states and the first animation test |
| [Decisions](docs/DECISIONS.md) | Check what we agreed, why, and what remains open |
| [Milestones](docs/MILESTONES.md) | Pick a task and see how to verify it |
| [Body animation](docs/ANIMATION.md) | See why the heat and shape changes look the way they do, and what was considered |
| [Technical plan](docs/TECHNICAL.md) | Plan the 3D scene, data handling, OAuth and hosting |
| [Competition](docs/COMPETITION.md) | Check review, submission and launch requirements |
| [Agent instructions](AGENTS.md) | Resume work consistently in future sessions |

## First milestone

Prove one moment on a phone. Show a curl lighting the upper arm, then a later measurement changing its shape. A viewer should understand the difference without a tutorial. Use synthetic data and test the silhouette at actual phone size before investing in the rest of the app.

Internal submission target **January 15, 2027**. The official deadline is January 17 at 10:59 Istanbul time.
