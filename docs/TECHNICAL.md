# Technical plan

The production architecture remains a proposal. The [local replay](M2.md) uses plain JavaScript, Three.js and local Rive artwork. See [decisions D26–D34](DECISIONS.md) for the current playback rules. A dependency-free local Node server (`server/`, D40) adds private personal playback on loopback. It is a stepping stone and does not settle the hosted stack below.

## Architecture

- **Browser** — One responsive scene using TypeScript, React Three Fiber and Three.js. Render on the device. Keep the player independent of data source. Use one clock to drive captions, light, camera, morphs and seeking.
- **Asset pipeline** — Create or license a neutral model, keep editable Blender sources and export an optimized GLB with regional morph targets. Use a rig for pose only if needed. Inspect joints, symmetry and shading when multiple changes overlap.
- **Server** — Start with Next.js routes for OAuth, session handling and Hevy requests. Keep client secrets and Hevy tokens server-side. Send only the fields the player needs to the authorized browser.
- **Hosting** — Evaluate Vercel with a stable HTTPS origin and a registered callback URL. Verify runtime limits, provider terms, logging, asset delivery and cost before committing. A custom domain can follow name clearance.

## Verify before relying on the API

Check the [Developer Portal](https://developers.hevy.com/) against an authorized test account when implementation begins. Record the actual scopes, historical coverage, pagination, units, timestamps, timezone behavior, rate limits and error responses using invented examples. Confirm whether exercise metadata supports muscle mapping. Do not assume that every field in the Hevy interface is available through OAuth.

The [measurement guide](https://www.hevyapp.com/features/track-body-measurements/) lists neck, shoulders, chest, waist, abdomen, hips and left/right upper arms, forearms, thighs and calves. Verify each. Body weight is optional text. Defer body fat display unless it serves the story. Exclude progress photos, profile details and workout notes.

If dated circumferences are unavailable, flag the impact on personal replay before proceeding. Keep testing the synthetic prototype. Never substitute volume-based estimates for unavailable measurements.

## Replay rules

1. Normalize timestamps, units and side identifiers. Keep recorded precision for display. Preserve missing fields. Deduplicate paginated events and use a stable order for equal timestamps.
2. Convert either source to dated workout highlights and sparse measurement records. Treat the first valid circumference for each region as its reference. Interpolate the illustration between actual readings of the same site and side. Hold the last shape after the final reading and use discrete readings for reduced motion.
3. Prototype a bounded mapping from relative circumference change to regional mesh deformation. A tape reading cannot determine a unique 3D shape. Validate the range visually, avoid disproportionate exaggeration and preserve the exact numeric label.
4. Aggregate sets and relative loads of known exercises once per Monday–Sunday week. Interpolate from the previous map after the week closes, including weeks with no workouts. Compare a load only with a prior reference for the same exercise. Leave unmapped exercises out of the heatmap. Keep the date as the only caption during the turn.
5. Derive each frame from playback time. Scrubbing backwards must restore the interpolated shape for that time and exclude future workouts from the heatmap and statistics. Compare first and latest valid readings only where a comparison exists. Restore the latest state on release, cancellation or focus loss.

Test with the [motion study](EXPERIENCE.md), simultaneous entries, mixed units, one-sided data, long gaps, duplicate records, empty history and dense multi-year histories. Test real mobile performance, asset loading, resize and background/resume. Provide a clear fallback when 3D rendering fails.

## Privacy and release checks

- Request only essential read access. Explain purpose, permissions, recipients and retention before connection. Verify the OAuth flow, callback state validation, secure session cookies, expiry, revocation and disconnect handling.
- Keep personal responses out of shared caches, URLs, telemetry, fixtures and logs. Cache public static assets separately. Clear session data on disconnect. Check provider logs and backups before making retention claims.
- Publish a privacy notice covering lawful handling of sensitive data, processors, deletion and contact details. Review [developer terms](https://developers.hevy.com/terms) before using a provider or changing data use.
- No cross-user analytics on Hevy data, training models, selling data or default sharing. Use only synthetic data for public demos and promotion. Review permissions before adding export.
- Usage statistics count existing service requests by default when enabled and keep only two event totals in a separate store. Honor browser opt-out. Keep Hevy history, identifiers and request metadata out of that store. See [usage statistics](M3.md#usage-statistics).
- Test denial, expired authorization, partial retrieval, throttling and network errors. Keep demo access independent of the API. Verify a second browser cannot access another session's data.
