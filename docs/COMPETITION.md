# Hevy Labs entry plan

Planning snapshot from December 17, 2026. Recheck the [official rules](https://www.hevyapp.com/labs/rules/), [award criteria](https://www.hevyapp.com/labs/) and [developer terms](https://developers.hevy.com/terms) before release.

**Category — Data Visualization.** One-line pitch for the submission form *Your training log knows a story your mirror can't tell. Sculpt plays it back.* Lead with the story, not the heat map (D70).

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

The prepared answers and screenshots are in [the entry sheet](ENTRY.md). While Labs is open, the entry form is separate from the integration review. Hevy's portal says to allow 5–7 days for review and lists developers@hevyapp.com as the contact.

1. Create an OAuth application in the [Developer Portal](https://developers.hevy.com/). Use Hevy’s ten-account allowance for pre-approval testing. The synthetic demo can be shared independently of personal account access.
2. Request integration review early and confirm approval and public activation separately from the contest entry. At launch, every eligible Hevy user can connect through OAuth without a Sculpt invite list or account cap. Verify access on the production site with an account outside the pre-approval test group. If review is delayed, contact the organizers via the Discord linked on the [Labs page](https://www.hevyapp.com/labs/).
3. Prepare entrant and team details, project name, pitch, audience, stack, existing/new status, category, API read rationale, portal app name and **public client ID only**. Include the live URL, concise testing instructions, privacy URL and three screenshots. Suggested shots show a workout, a measurement and comparison.
4. Keep a clean repository link ready. The landing page mentions a repo, while the form reviewed during planning did not show a dedicated field. Confirm the latest requirements before sharing source. Never include private credentials, user histories or secrets.
5. Follow the [portal intake](https://developers.hevy.com/labs) and the [official form linked from the rules](https://form.typeform.com/to/CEbSAyiA). Confirm the final build, save its revision and submission receipt. Judges assess features available at submission. Keep the link operational through judging.
6. Optional promotion includes a captioned 10–15 second vertical demo, a Discord preview and community posts where permitted. Use sample footage. See the [promotion guide](https://www.hevyapp.com/labs/promotion-guide/). No posting or submission has been authorized by this plan.

## Sculpt integration review

**Status · December 22, 2026.** The owner reported submitting the review request. Approval is pending and the ten-account allowance applies. Check that the submitted website and redirect URI match the table below, since earlier versions of this page listed the Render test.

Request public OAuth approval for the existing **Sculpt** app in the signed-in [Hevy Developer Portal](https://developers.hevy.com/apps). Hevy's approval lifts the pre-approval account allowance. The Hevy Labs competition entry has its own [submission form](https://form.typeform.com/to/CEbSAyiA).

| Application detail | Value |
| --- | --- |
| App name | Sculpt |
| Website | [sculpt.denizaa.com](https://sculpt.denizaa.com/) |
| OAuth redirect URI | `https://sculpt.denizaa.com/api/auth/callback/hevy` |
| Access | Read-only OAuth for each user's own account |
| Hosting | Cloudflare Workers. The earlier Render test is not part of the entry. |
| Privacy notice and support | [Sculpt privacy notice](https://sculpt.denizaa.com/privacy) with operator contact and browser controls |

**Description to paste**

> Sculpt is an independent web companion that turns a user’s Hevy history into a private 3D replay. Logged workouts light up the muscle groups trained. Recorded circumferences drive the figure’s shape, with before-and-after comparisons where a site has repeat readings. Visitors can try the 22-second fictional demo before connecting their account.

**Why the app needs Hevy data**

- Workout history supplies dates, exercises, sets, loads and session duration for the timeline, weekly heatmap and summary.
- Body measurements supply dated circumferences for the before-and-after comparisons. A missing measurement leaves the corresponding shape unchanged.
- Exercise templates supply muscle-group metadata when available. The app can still build the replay when Hevy denies template access. Confirm the app’s selected scopes in the portal before listing them in the form.

**Reviewer instructions**

> Open Sculpt and watch the public demo. Choose **Connect with Hevy**, review the access notice and authorize with your own account. On return, play or scrub your private history. A workout-only history still shows training activity. If your account has repeat circumferences, the player shows the available comparisons at the end. Choose **Disconnect** to clear the Sculpt session. To revoke the integration in Hevy, open **Apps and AI plugins** in Hevy settings.

**Data handling to paste**

> Sculpt uses a session cookie to tie a private replay to the authorizing browser. Cloudflare Workers holds short-lived OAuth session state and tokens server-side in SQLite-backed Durable Objects. Disconnect or about two hours of inactivity clears the active session. The replay is processed in memory during the request. The browser receives normalized replay fields and keeps them in the open tab for up to 15 minutes so reloads don’t repeat the API requests. The service does not use the username or profile picture returned during OAuth. Sculpt uses no persistent workout database, sharing feed or third-party analytics. Worker invocation logs and traces are disabled. Hosting infrastructure and the applicable retention terms are covered in the privacy notice.

### Before sending the request

- Include the [Sculpt privacy notice](https://sculpt.denizaa.com/privacy) with the review request. See §8–9 of the [Hevy API Developer Terms](https://developers.hevy.com/terms) and the [Cloudflare Data Processing Addendum](https://www.cloudflare.com/cloudflare-customer-dpa/).
- Confirm the current scopes in the portal. The owner’s real HTTPS callback reached Sculpt with no logged exchange or history errors. Review the authorized replay’s dates and measurements and test disconnect with the owner or another consenting tester.
- Ask Hevy for a higher request allowance. All Sculpt visitors share the limit of 1,000 requests per 5 minutes for each server IP address. A history with 300 workouts takes about 37 requests, so roughly 27 first loads fit in one window. See [request limits](M3.md#request-limits).
- After submitting from the app’s signed-in portal, record the submission status here. Once Hevy approves and enables public OAuth, confirm a fresh account outside the test group can connect. Keep the competition submission status separate.

### Privacy notice

The [public notice](https://sculpt.denizaa.com/privacy) is maintained in [the site source](../study/privacy.html).
