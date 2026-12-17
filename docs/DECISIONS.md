# Decision log

Initial planning session, December 17, 2026. Accepted decisions describe product direction. Proposals still need validation. For future entries use a new ID, date, status, decision, reason and consequence.

## Accepted on December 17, 2026

| ID | Decision | Reason and consequence |
| --- | --- | --- |
| D01 | Enter Hevy Labs in Data Visualization. | The story is the connection between workout history and measured change. Aim for Staff Favorite through craft. Community Choice is a bonus. |
| D02 | Build a standalone mobile-first web app with desktop support. | One link lets judges and friends try it without installation or a separate account. |
| D03 | Use Hevy-inspired dark colors, blue accents and familiar controls with an independent identity. | Users should recognize the context. Use our own name and artwork, with a clear companion disclosure. |
| D04 | Use a matte, monochrome 3D sculpture with subtle anatomy and cinematic lighting. | A readable silhouette and restrained lighting take priority over medical detail, photorealism and futuristic effects. |
| D05 | Keep entry, playback and comparison in one continuous scene. | The body stays visible as controls change. Omit a marketing page, onboarding tour, navigation tabs and dashboards. |
| D06 | Offer Try demo and Connect with Hevy immediately. | Anyone can see the full story with labeled synthetic data. Judges must also be able to use their own accounts. Both paths use the same player. |
| D07 | Workouts change light. Tape measurements change shape. | Separate activity from observation. A measurement represents circumference and cannot establish muscle gain or causation. |
| D08 | Treat each measured region and side independently. | The first reading establishes that region's baseline. Subsequent readings can increase or decrease it. Missing values leave it alone. |
| D09 | Give measurement moments more screen time. | Slow briefly, move the camera gently, show the recorded change and settle back. Use restraint when several readings coincide. |
| D10 | Use a bottom timeline with measurement markers, play/pause, scrubbing, speed and replay. | Viewers can watch a short story or inspect a specific point without opening another view. |
| D11 | End with a faint original outline and hold-to-compare. | A direct comparison makes small changes legible. Release restores the latest state. Keep the summary to elapsed time and workouts. |
| D12 | Keep sparse histories useful. | Show real workouts even with no repeated measurements. Offer the demo separately. Never fill personal gaps with sample data. |
| D13 | Use read-only Hevy OAuth, minimal permissions and private playback. | No separate signup, AI processing or permanent workout archive. Verify retention behavior before promising it publicly. |
| D14 | Prove the sculpture first and check API feasibility early. | The main risks are convincing deformation and access to dated measurements. Defer full authentication and infrastructure until the visual test works. |
| D15 | Launch a demo, run a limited beta, request review early and submit a finished build. | Public connections require approval. Later improvements do not count toward judged awards. |
| D16 | Keep the product focused on replay. | Exclude coaching, predictions, routine editing, workout logging, analytics pages, social feeds, achievements, body scans, custom avatars, nutrition and native apps. |

## Proposed on December 17, 2026

| ID | Proposal | How to resolve it |
| --- | --- | --- |
| P01 | Sculpt · Watch your training take shape. | Check naming conflicts and domain availability before committing to branding or purchasing anything. |
| P02 | Blender, Three.js, React Three Fiber, Next.js, TypeScript and Vercel. | Validate mobile rendering, asset rights, OAuth hosting and costs. Choose a custom animation clock or GSAP after the motion study. |
| P03 | Roughly 30 seconds for a typical replay, with a two-year, roughly 300-workout sample. | Test readability across dense and sparse histories. Adjust pacing before adding controls. |
| P04 | Keep a single neutral model for the first prototype. | Check whether one base mesh handles varied proportions respectfully. Decide how to map measurements without pretending to reproduce an individual. |
| P05 | Optional drag rotation, personal-record pulse and vertical video export. | Rotation and a stronger pulse need usability tests. Export is a stretch goal after the core ships, subject to privacy and sharing review. |
| P06 | Avoid a persistent database if possible. | Verify token lifetime, disconnect behavior, session storage and provider logging before choosing storage. |
