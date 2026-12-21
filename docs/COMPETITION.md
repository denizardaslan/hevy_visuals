# Hevy Labs entry plan

Planning snapshot from December 17, 2026. Recheck the [official rules](https://www.hevyapp.com/labs/rules/), [award criteria](https://www.hevyapp.com/labs/) and [developer terms](https://developers.hevy.com/terms) before release.

**Category — Data Visualization.** One-line pitch for the submission form *Replay your Hevy workouts on a 3D figure that lights up as you train and changes shape when you log new measurements.*

Demonstrate clear presentation, accurate data use and thoughtful design. The strongest demonstration is a workout pulse followed by a later measured change and an immediate before/after comparison.

## Dates

| Event | Istanbul time |
| --- | --- |
| Entries open | December 16, 2026 |
| Internal target for finished entry | January 15, 2027 |
| Submission closes | January 17, 2027 at 10:59 (January 16 at 23:59 PST) |
| Community Choice count | January 20, 2027 at 10:59 (January 19 at 23:59 PST) |
| Winners announced | January 20, 2027, organizer date |

## Rules that affect the plan

- Entrants must be 18 or older, have a valid Hevy account and developer access, and be eligible under applicable law and international transfer restrictions. Solo and team entries are allowed. Confirm team shares and a representative if applicable.
- One category per project. The portal currently supports one app per developer account. Existing projects and AI-assisted development are allowed. The rules waive the usual Pro requirement for integration creation during the competition. Check continued access afterward.
- Data Visualization pays €1,000 for first and €500 for runner-up. Eligible entries also compete for Staff Favorite (€2,500) and Community Choice (€1,500). Maximum €5,000 per project from an €11,000 base pool. Existing genuine connections count. No manufactured connections.
- Ownership stays with the entrant. Secure third-party asset rights. Hevy can review and display entries for competition purposes. Wider marketing permission is optional. Commercial use and ongoing access remain subject to developer terms. Winners should expect eligibility, tax and bank checks.
- The [Help Centre](https://help.hevyapp.com/hc/en-us/articles/34462134138775-How-to-Record-Body-Measurements-and-Progress-Photos) lists weight and waist for free accounts. Detailed circumferences require Pro to record. Plan for judges with sparse data.

## Review and submission

1. Create an OAuth application in the [Developer Portal](https://developers.hevy.com/). Use Hevy’s ten-account allowance for pre-approval testing. The synthetic demo can be shared independently of personal account access.
2. Request integration review early and confirm approval and public activation separately from the contest entry. At launch, every eligible Hevy user can connect through OAuth without a Sculpt invite list or account cap. Verify access on the production site with an account outside the pre-approval test group. If review is delayed, contact the organizers via the Discord linked on the [Labs page](https://www.hevyapp.com/labs/).
3. Prepare entrant and team details, project name, pitch, audience, stack, existing/new status, category, API read rationale, portal app name and **public client ID only**. Include the live URL, concise testing instructions, privacy URL and three screenshots. Suggested shots show a workout, a measurement and comparison.
4. Keep a clean repository link ready. The landing page mentions a repo, while the form reviewed during planning did not show a dedicated field. Confirm the latest requirements before sharing source. Never include private credentials, user histories or secrets.
5. Follow the [portal intake](https://developers.hevy.com/labs) and the [official form linked from the rules](https://form.typeform.com/to/CEbSAyiA). Confirm the final build, save its revision and submission receipt. Judges assess features available at submission. Keep the link operational through judging.
6. Optional promotion includes a captioned 10–15 second vertical demo, a Discord preview and community posts where permitted. Use sample footage. See the [promotion guide](https://www.hevyapp.com/labs/promotion-guide/). No posting or submission has been authorized by this plan.

## Sculpt integration review

Request public OAuth approval for the existing **Sculpt** app in the signed-in [Hevy Developer Portal](https://developers.hevy.com/apps). Hevy's approval lifts the pre-approval account allowance. The Hevy Labs competition entry has its own [submission form](https://form.typeform.com/to/CEbSAyiA).

| Application detail | Value |
| --- | --- |
| App name | Sculpt |
| Website | [Live Sculpt test](https://sculpt-https-test.onrender.com/) |
| OAuth redirect URI | `https://sculpt-https-test.onrender.com/api/auth/callback/hevy` |
| Access | Read-only OAuth for each user's own account |
| Hosting | Render, Frankfurt. The current live build is `03e6238`. |
| Privacy notice and support | Pending publication and confirmation of the public contact address |

**Description to paste**

> Sculpt is an independent web companion that turns a user’s Hevy history into a private 3D replay. Logged workouts light up the muscle groups trained. Recorded circumferences drive the figure’s shape, with before-and-after comparisons where a site has repeat readings. Visitors can try the 22-second fictional demo before connecting their account.

**Why the app needs Hevy data**

- Workout history supplies dates, exercises, sets, loads and session duration for the timeline, weekly heatmap and summary.
- Body measurements supply dated circumferences for the before-and-after comparisons. A missing measurement leaves the corresponding shape unchanged.
- Exercise templates supply muscle-group metadata when available. The app can still build the replay when Hevy denies template access. Confirm the app’s selected scopes in the portal before listing them in the form.

**Reviewer instructions**

> Open Sculpt and watch the public demo. Choose **Connect with Hevy**, review the access notice and authorize with your own account. On return, play or scrub your private history. A workout-only history still shows training activity. If your account has repeat circumferences, the player shows the available comparisons at the end. Choose **Disconnect** to clear the Sculpt session. To revoke the integration in Hevy, open **Apps and AI plugins** in Hevy settings.

**Data handling to paste**

> Sculpt uses a session cookie to tie a private replay to the authorizing browser. Cloudflare Workers holds short-lived OAuth session state and tokens server-side in SQLite-backed Durable Objects. Disconnect or about two hours of inactivity clears the active session. The replay is processed in memory during the request. The browser receives normalized replay fields. The service does not use the username or profile picture returned during OAuth. Sculpt uses no persistent workout database, sharing feed or third-party analytics. Worker invocation logs and traces are disabled. Hosting infrastructure and the applicable retention terms are covered in the privacy notice.

### Before sending the request

- Publish a privacy page with the confirmed operator and support contact, purposes, lawful bases and any applicable condition for measurement data, hosting and transfer details, retention, and access, deletion and withdrawal instructions. Confirm the Render data-processing terms for this service and the actual request-log behavior before describing either. See §8–9 of the [Hevy API Developer Terms](https://developers.hevy.com/terms) and the [Render Data Processing Addendum](https://render.com/dpa).
- Confirm the current scopes in the portal. The owner’s real HTTPS callback reached Sculpt with no logged exchange or history errors. Review the authorized replay’s dates and measurements and test disconnect with the owner or another consenting tester.
- After submitting from the app’s signed-in portal, record the submission status here. Once Hevy approves and enables public OAuth, confirm a fresh account outside the test group can connect. Keep the competition submission status separate.

### Privacy notice draft

**Complete before publishing.** Confirm the operator’s public name and contact, the lawful grounds and any applicable conditions for using circumference data, and the provider’s actual retention and transfer terms. Confirm the consent flow meets those grounds before submitting the request.

**Who runs Sculpt.** Sculpt is an independent companion operated by **[confirmed operator]**. You can contact **[confirmed public support email]** about your data, including requests for access, correction or deletion.

**Usage statistics.** If enabled on the service, Sculpt counts replay opens and successful Hevy connections by default to understand how often the service is used. Cloudflare hosts the two totals and processes IP addresses to deliver requests. The totals contain no individual usage records or workout details. Choose **Usage statistics → Turn off** to stop counting in this browser. A first-party cookie remembers that choice for up to 400 days. Sculpt also honors Global Privacy Control. **[Confirm the lawful basis for any personal data processed and publish the contact for objections before activation.]**

**What Sculpt reads.** The demo uses fictional data. When you connect Hevy, Sculpt reads your workouts and body measurements to show your personal training timeline. It uses exercise information to map movements to muscle groups when that information is available. Hevy also returns your username and profile picture during sign-in. Sculpt does not use those fields. **[Confirm lawful grounds and the applicable consent or withdrawal process.]**

**How the replay is hosted.** Cloudflare hosts Sculpt. An opaque browser cookie connects you to a short-lived server session that holds your Hevy OAuth tokens. Sculpt processes workouts and measurements in memory for each replay and sends the result to the browser that connected. Disconnect or about two hours of inactivity clears the active session. Cloudflare’s SQLite storage supports [point-in-time recovery](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#pitr-point-in-time-recovery-api) for up to 30 days, which can retain earlier session records. **[Confirm provider terms and any applicable transfer safeguards.]**

**How to end access.** Choose **Disconnect** in Sculpt to delete the current Sculpt session and stop its access from that browser. The session also clears after about two hours of inactivity. You can revoke Sculpt’s authorization in Hevy under **Apps and AI plugins**. Contact the support address for help with access, withdrawal and deletion requests. **[Confirm any applicable rights and complaint contact.]**
