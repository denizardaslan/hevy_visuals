# Hevy Labs entry answers

Prepared December 22, 2026 for the [Hevy Labs entry form](https://form.typeform.com/to/CEbSAyiA). Entries close January 17, 2027 at 10:59 Istanbul time (January 16 at 23:59 PST). The form's exact questions were not visible while preparing this. [Hevy's entry steps](https://developers.hevy.com/labs) ask for a live link, a repo and three screenshots. The integration review is a separate request.

| Field | Answer |
| --- | --- |
| Project name | Sculpt |
| Category | Data Visualization |
| Live link | https://sculpt.denizaa.com/ |
| Repo | https://github.com/denizardaslan/hevy_visuals (private until the owner shares it) |
| Privacy notice | https://sculpt.denizaa.com/privacy |
| Portal app name | Sculpt |
| Client ID | Copy the public client ID from the [app page](https://developers.hevy.com/apps). Never paste the client secret. |
| New or existing project | New. The first commit is from December 2026. |
| Team | To confirm by the owner |

## Pitch

> Your training log knows a story your mirror can't tell. Sculpt plays it back.

## Description

> Every workout you log is a small piece of a bigger story: the muscles you kept coming back to, the ones you avoided, the weeks you vanished and the day you returned. Sculpt replays that story on a 3D body. Training lights it up, breaks let it go dark, and only your real measurements change its shape. At the end you see what changed, and the hours, sets and weeks it took.

## The story

> 1. You start as a plain statue.
> 2. The work begins. Muscles light up week after week.
> 3. Life happens. When you stop training, the body goes dark. Then you come back.
> 4. Your records rise beside you.
> 5. Your first measurement meets your latest: this is what changed.
> 6. Then the price: the hours, sets and weeks it took.

## Who it is for

> Anyone who logs in Hevy and wants to look back at what they put in. It works with workouts alone. People who also log measurements see their body change too.

## What makes it different

> A heat map shows what you trained. Sculpt shows what it took to get here. It has a beginning, breaks, comebacks and an ending, all from your own log. It never guesses muscle gain from your lifts: workouts only change the light, and only logged measurements change the shape.

## How it uses the Hevy API

> Read-only OAuth. Workouts supply the timeline, weekly muscle heat and totals. Exercise templates supply the muscle groups. Body measurements drive the figure's shape. Sculpt doesn't store workouts or measurements on its server.

## Built with

> JavaScript, Three.js and custom shaders, Rive artwork for the medals, and Cloudflare Workers with Durable Objects for sign-in sessions.

## How to test

> 1. Open sculpt.denizaa.com. A 22-second demo with fictional data starts by itself.
> 2. Drag the figure to turn it.
> 3. Choose Connect with Hevy and allow read access.
> 4. Watch your replay. Drag the timeline to any date.
> 5. If you have at least two readings for the same body part, a comparison plays near the end. Hold to compare shows your first readings.
> 6. Choose Disconnect when you are done.
>
> If it says Sculpt is busy, Hevy's request limit was reached. Try again in about five minutes.

## Screenshots

All use fictional data. Phone versions have the same names ending in `-phone`.

1. [Training heat and medals](entry/1-training.png)
2. [A measured change](entry/2-measurement.png)
3. [Closing totals](entry/3-summary.png)

## Video

[Sculpt demo](media/sculpt-demo.mp4), 27 seconds, fictional data. Use it for the Reddit post.

## Reddit post

Replace both brackets with the owner's own hours and honest reaction. Post after Hevy approves the app, because only ten accounts can connect before that.

**Title:** I spent [X] hours in the gym, so I turned them into a movie

> The mirror only shows you today. It doesn't show the weeks you suffered, the month you disappeared, or how many times you skipped legs.
>
> So I made Sculpt. It takes your Hevy history and plays it back on a 3D body. You see what you trained, when you stopped, when you came back, and how many hours it all took.
>
> If you log your measurements, the body changes with you too. Not perfect, but I tried to make it feel real.
>
> Mine was [your honest reaction]. What does yours say?
>
> sculpt.denizaa.com
>
> (Made for Hevy Labs. Free, read-only, not an official Hevy app.)

## Before submitting

- [ ] Hevy has approved the app, or the organizers have confirmed how to proceed.
- [ ] The repo is public or the judges have access, and the latest work is pushed.
- [ ] Every answer matches the live site.
- [ ] The confirmation is saved privately.
