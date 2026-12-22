# Playback, testing and recording

Detailed notes moved from the README. Start with the [README](../README.md) to run Sculpt.

## Playback controls

Drag left or right on the sculpture to turn it while the calendar plays. Hold still to inspect a muscle as the heat changes. Flick to spin faster, then let the automatic turn take over. Pause for precise positioning. The figure returns to the front for comparisons and totals. Seeking resets your viewing angle.

Drag the timeline or use its arrow keys to inspect an event. The speed button cycles through 1×, 0.75×, 0.5× and 1.5×. Reduced motion allows direct dragging, disables automatic turning and coasting, keeps the camera and medallions still and switches directly between observed sizes. At the end, hold to compare or focus the comparison button and use Enter to toggle. After the last comparison, four Rive medals rise beside the sculpture, two on each side. They count up to total workouts, working sets, gym time and active weeks. The coins continue to shimmer while the labels stay still. Each Monday–Sunday week with at least one workout counts once. Without comparisons they appear as training ends. Gym time adds the recorded session minutes and rounds the total to the nearest hour. A plus indicates missing durations and a dash means no time was available. Replay resets the readings and camera.

Add `?full` to view the original two-year, 2½-minute demo with three featured comparisons and 14 measured regions.

## Workout-only playback

Personal training plays for up to 50 seconds, followed by six seconds per comparison from recorded circumferences. Add `?full` for the original pace. Heat appears automatically. When muscle metadata is missing, Sculpt checks exact standard exercise names and notes matches in the source label’s tooltip. Unknown exercises remain unlit. A silver figure can also mean a rest week or that the first week has not closed yet.

## Rebuild and test

After changing the base mesh, run `python3 scripts/figure.py` and then `python3 scripts/morphs.py` to rebake the circumference targets. Run `npm run offline` to build the self-contained `Sculpt.html`. Run `npm test` for timeline, camera, geometry, normalization and account-flow checks. For browser checks, install Chromium with `npx playwright install chromium` and run `npm run test:browser`. It covers demo playback and the account flow against a local fake of Hevy. Alternatively set `CHROMIUM_PATH` to an installed Chromium executable. See the [replay findings](M2.md) for test coverage and open questions.

## Record the short synthetic demo

Run `npm run offline -- --short-demo` and open `Sculpt-Short-Demo.html` in your browser. Select **Play recording** to see ten seconds of workout heat and three separate workout medals, followed by the arm and waist comparisons. The four animated summary medals begin at 22 seconds and stay on screen. The file opens offline with its fictional dataset ready to play. The running app also supports `/?short-demo`.

## Record a personal demo

If the local owner has configured a `recording.json` file in `.local-tools/`, connect Hevy as usual and select **Recording preview**. The preview covers the 12 weeks ending on the latest logged workout and preserves gaps within that window. It compares the supplied starting circumferences with explicitly fictional values shown at the last logged workout date. Only sites with a starting circumference are included. The baseline keeps its original date, and the visible workout calendar starts at the first workout in the selected window. The recording starts with 10 seconds of workout heat, then shows six seconds per featured comparison and holds the final totals. With two comparisons, the totals appear at 22 seconds. The public demo and personal replay keep their own data.

For Safari on a different computer from the project workspace, build `Sculpt-Recording.html` with `npm run offline -- --recording`. Save that HTML and the recording JSON to the Mac, open the HTML in Safari, click **Choose recording file** and select the JSON. Once the sculpture loads, resize Safari and start capture before selecting **Play recording**. This works from the local file without a server. The HTML is generic and the private JSON is read only in the browser.

With the saved JSON at `.local-tools/Sculpt-recording.json`, run `npm run recording` on the computer running Safari. Open `http://127.0.0.1:4180/`, resize the window, then start screen recording and select **Play recording**. This mode reads only the saved clip and listens on loopback.

To transfer to another device, choose **Save recording file** in the connected recording preview. Move the JSON privately to that device. Put the generic `Sculpt.html` built by `npm run offline` in a folder by itself on a computer on the same trusted Wi-Fi. Run `python3 -m http.server 4178` from that folder. On the phone, open `http://<computer-local-ip>:4178/Sculpt.html?recording-file`, select the JSON and play. The browser reads it locally. Share the screen recording with the **Fictional follow-up** label visible. Keep the JSON private and remove the transferred copy when finished.
