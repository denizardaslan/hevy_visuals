<div align="center">

# Sculpt

**Your training log knows a story your mirror can't tell. Sculpt plays it back.**

[**Open Sculpt**](https://sculpt.denizaa.com/) · [Watch the video](docs/media/sculpt-demo.mp4) · [Privacy](https://sculpt.denizaa.com/privacy) · [Credits](https://sculpt.denizaa.com/credits)

<a href="https://sculpt.denizaa.com/"><img src="docs/media/sculpt-demo.gif" width="360" alt="A 3D figure turns while trained muscles glow red, then its arm and waist change to match new measurements, and medals show the training totals"></a>

</div>

Sculpt turns a [Hevy](https://www.hevyapp.com/) workout history into a 3D replay. Muscles light up as you train and go dark when you stop. The figure changes shape only when you log new measurements. At the end you see what changed, and the hours, sets and weeks it took.

It runs in the browser on phones and computers. The demo starts by itself, with no account needed.

> Everything shown on this page is fictional demo data.

## What you see

| Training | Change | Totals |
| :---: | :---: | :---: |
| <img src="docs/entry/1-training-phone.png" width="240" alt="Shoulders, core and thighs glowing red beside medals for sets, average time and workouts"> | <img src="docs/entry/2-measurement-phone.png" width="240" alt="A gold line measuring the chest, with the before and after sizes below"> | <img src="docs/entry/3-summary-phone.png" width="240" alt="The finished figure with medals for workouts, sets, gym time and active weeks"> |
| Each week lights the muscles you trained. More sets or heavier loads glow brighter. | Your first and latest measurements, compared on the body. | Workouts, sets, gym time and active weeks. |

Drag the figure to turn it, or drag the timeline to any date. At the end, hold **Hold to compare** to see your first readings again.

## Honest by design

- **Workouts change the light. Only measurements change the shape.** Sculpt never guesses muscle gain from your lifts.
- **Read-only.** Sculpt asks Hevy for read access to workouts, exercises and body measurements.
- **Your history isn't stored on the server.** It is prepared in memory and sent to your browser. The open tab keeps a copy for up to 15 minutes, and **Disconnect** clears it. See the [privacy notice](https://sculpt.denizaa.com/privacy).

The body is an illustration of your measurements, not an exact scan.

## Use it with your own history

1. Open [sculpt.denizaa.com](https://sculpt.denizaa.com/) and choose **Connect with Hevy**.
2. Allow read access in Hevy.
3. Watch your replay. Workouts alone are enough. Two or more readings of the same body part add a comparison.

While Hevy reviews the app, only a small number of test accounts can connect. The demo is open to everyone.

## How it works

```mermaid
flowchart LR
  H[Hevy API] -->|read-only OAuth| W[Cloudflare Worker]
  W -->|prepared history| B[Browser]
  B --> L[Workouts: muscle light]
  B --> S[Measurements: body shape]
```

| Part | Built with |
| --- | --- |
| 3D player | JavaScript, Three.js and custom shaders (`study/`) |
| Medals | Original artwork animated in Rive |
| Live backend | Cloudflare Workers and Durable Objects (`worker/`) |
| Local backend | Node.js (`server/`) |
| Tests | Node's test runner, Playwright and Miniflare (`tests/`) |

## Run it locally

You need Node.js 22 or newer, and a browser with WebGL 2.

```bash
npm ci
```

```bash
npm start
```

Open the address it prints. The demo works without any setup.

To load your own history, copy `.env.example` to `.env` and fill in one option:

- **OAuth app:** create an app at [developers.hevy.com/apps](https://developers.hevy.com/apps) with read access to workouts, exercises and body measurements. Register `http://localhost:3000/api/auth/callback/hevy` as its redirect URI.
- **Personal API key:** requires Hevy Pro. Anyone who can reach the local server can then read your account, so use it only on your own computer.

Never commit `.env`.

### Test

```bash
npm test
```

```bash
npm run test:browser
```

```bash
npm run test:cloudflare
```

The browser tests need Chromium, installed with `npx playwright install chromium`. All tests use synthetic data.

## Documentation

| Document | What it covers |
| --- | --- |
| [Experience](docs/EXPERIENCE.md) | The storyboard and interaction design |
| [Body animation](docs/ANIMATION.md) | How light and shape work, and why |
| [Technical plan](docs/TECHNICAL.md) | Rendering, data handling, sign-in and hosting |
| [Usage](docs/USAGE.md) | Playback details, rebuilding assets and recording demos |
| [Hosting and verification](docs/M3.md) | Deployment, limits and test records |
| [Decisions](docs/DECISIONS.md) | What was decided and why |
| [Milestones](docs/MILESTONES.md) | Progress and open work |
| [Hevy Labs entry](docs/ENTRY.md) | Competition answers and screenshots |

## Credits

The muscle map is adapted from [Muscle Atlas by BeastX889](https://github.com/BeastX889/muscle-atlas-3d), [Z-Anatomy](https://www.z-anatomy.com/) and BodyParts3D, © The Database Center for Life Science. The adapted map is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See [asset sources and rights](docs/ASSETS.md) for everything else.

Built by [Deniz Arda Aslan](https://github.com/denizardaslan) for Hevy Labs. Sculpt is an independent project and is not affiliated with or endorsed by Hevy.
