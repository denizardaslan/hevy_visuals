# Sculpt

*Watch your training take shape.*

[Open Sculpt](https://sculpt.denizaa.com/)

An independent, mobile-first web companion for Hevy. The public page starts a 22-second fictional replay as soon as the sculpture loads. Resting areas stay silver-gray. Trained muscles glow red from inside, with fibre lines along each muscle. More sets or heavier loads on the same lift make the glow brighter. The map blends from one completed calendar week to the next. Recorded circumferences drive the shape.

The opening spends ten seconds on training, then shows two six-second comparisons for the left upper arm and waist. Select **Connect with Hevy** in the header to load a personal replay. Add `?full` to view the original two-year, 2½-minute demo with three featured comparisons and 14 measured regions. The standalone offline build starts with the full replay ready to play. WebGL 2 is required.

## Run the study

With Node 22 and npm on your path, run `npm ci` and `npm start`. Open the address it prints. This is [localhost:4173](http://localhost:4173/) when no Hevy credentials are configured. Startup uses the included [posed mesh](docs/ASSETS.md) and copies Three.js into the served `study/` directory. The local server only listens on loopback. Python 3 is needed only for the mesh scripts.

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
4. Reloading within 15 minutes reuses the copy in the open tab. **Disconnect** clears the session and that copy. Add `?demo` to the address to watch the sample while connected. To revoke Sculpt's access entirely, remove it in Hevy's settings.

For the Cloudflare deployment and its local OAuth test, see the [Cloudflare setup](docs/M3.md#cloudflare-workers-free). For the Render fallback, see the [hosted Node test setup](docs/M3.md#hosted-https-test).

For the replay and connection counters, see [usage statistics](docs/M3.md#usage-statistics).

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

## Record the short synthetic demo

Run `npm run offline -- --short-demo` and open `Sculpt-Short-Demo.html` in your browser. Select **Play recording** to see ten seconds of workout heat and three separate workout medals, followed by the arm and waist comparisons. The four animated summary medals begin at 22 seconds and stay on screen. The file opens offline with its fictional dataset ready to play. The running app also supports `/?short-demo`.

## Record a personal demo

If the local owner has configured a `recording.json` file in `.local-tools/`, connect Hevy as usual and select **Recording preview**. The preview covers the 12 weeks ending on the latest logged workout and preserves gaps within that window. It compares the supplied starting circumferences with explicitly fictional values shown at the last logged workout date. Only sites with a starting circumference are included. The baseline keeps its original date, and the visible workout calendar starts at the first workout in the selected window. The recording starts with 10 seconds of workout heat, then shows six seconds per featured comparison and holds the final totals. With two comparisons, the totals appear at 22 seconds. The public demo and personal replay keep their own data.

For Safari on a different computer from the project workspace, build `Sculpt-Recording.html` with `npm run offline -- --recording`. Save that HTML and the recording JSON to the Mac, open the HTML in Safari, click **Choose recording file** and select the JSON. Once the sculpture loads, resize Safari and start capture before selecting **Play recording**. This works from the local file without a server. The HTML is generic and the private JSON is read only in the browser.

With the saved JSON at `.local-tools/Sculpt-recording.json`, run `npm run recording` on the computer running Safari. Open `http://127.0.0.1:4180/`, resize the window, then start screen recording and select **Play recording**. This mode reads only the saved clip and listens on loopback.

To transfer to another device, choose **Save recording file** in the connected recording preview. Move the JSON privately to that device. Put the generic `Sculpt.html` built by `npm run offline` in a folder by itself on a computer on the same trusted Wi-Fi. Run `python3 -m http.server 4178` from that folder. On the phone, open `http://<computer-local-ip>:4178/Sculpt.html?recording-file`, select the JSON and play. The browser reads it locally. Share the screen recording with the **Fictional follow-up** label visible. Keep the JSON private and remove the transferred copy when finished.
