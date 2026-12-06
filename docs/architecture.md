# Architecture

One React/TypeScript application is built by Vite into static files. HashRouter renders routes under /#/; route parameters created in the browser require no hosting rewrites. The running app currently uses local CSS tokens, Timeless font and Base UI primitives. New and changed UI must follow the accepted Poster People [design system](design-system/README.md), adapted into the existing stack; installing its reference did not convert runtime styles. There is no server data/API layer.

## Data flow

JSON marketplace/person fixtures → initialState → PrototypeProvider → feature views. Local operations go through transition with shared Zod schemas and explicit role/ownership/transition checks for coherent simulation. All roles still have access to the same browser data; these checks are not security.

Candidate source notes, generated draft and approved application are distinct fields. Submission snapshots CV, candidate name, job title, scenario score and summary. Employer stage events are appended, with private-in-the-UI notes. Profile/job edits do not rewrite submitted records.

The version-1 JSON remains mirrored under the existing localStorage key. Current-version writes use an IndexedDB read/write transaction containing the latest committed JSON snapshot, avoiding stale per-renderer localStorage views. The first successful write copies an existing valid legacy scenario without changing its JSON schema; import/reset replace both copies. No server database is involved. If the mirror write fails, no new transaction snapshot is committed; if the transaction aborts after a mirror write, the previous committed snapshot is restored where storage remains available and memory is retained for export. Clearing site data removes both stores. Import validates schema/version, unique IDs, cross-references and stage history before replacing state. Unreadable/incompatible saves are protected against automatic overwrite; settings can download the original raw save, import a valid file or explicitly reset. Failed/quota-limited persistence leaves the in-memory app usable and offers export. Import/export is capped at 2 MB; no binary CV storage.

## Features

src/features/prototype owns model/storage/state and page compositions. src/features/jobs retains reusable presentation/filter/description logic; src/components/ui owns Base UI controls. Keep changes small.

LocalStorage is origin-specific. Reload preserves state; another browser/device/port starts separately. Storage/focus/visibility events synchronize shared scenario data; sessionStorage preserves the selected persona per tab. Web Locks serialize each read/transition/write sequence and explicit import/reset across current-version same-origin tabs. Forms await the operation before confirming or navigating. Lock acquisition times out after five seconds; missing coordination refuses mutation. A tab with failed persistence retains its in-memory scenario for export and does not silently flush it over newer shared data when storage recovers. There is no cross-device coordination; close other editing tabs before explicitly replacing the entire scenario with import/reset. Hash links reference records in the receiving browser, not transferred records.

## Local error diagnostics

The root error boundary provides a recovery screen without clearing persisted data.
Runtime errors, unhandled rejections, rendering failures and storage failures are
recorded as category, local code and timestamp only. At most 20 events are kept in
volatile page memory, with no error message, stack, URL, form contents or automatic
network delivery. Settings and the recovery screen provide a manual JSON download.
Reload discards diagnostics. See [release and recovery](RELEASE.md).

## Optional browser analytics

When both public `VITE_POSTHOG_KEY` and `VITE_POSTHOG_HOST` build variables are
configured, main.tsx asynchronously initializes PostHog outside React. The
analytics feature tracks initial/hash-route pageviews and masked browser
interactions. AnalyticsRouteTracker bridges React Router pathname changes to the
deduplicated capture listener; native hash navigation remains supported.
It strips URL queries, disables replay/error collection/surveys and
never receives scenario state. Anonymous identity is memory-only. Without the
variables the SDK is not initialized. Wizard React hooks use the same client for
custom events, without identifying synthetic personas. The wizard's
VITE_PUBLIC_POSTHOG_* variables are accepted as configuration fallbacks.
Local recovery diagnostics remain independent.
See [setup](../README.md#optional-posthog-browser-analytics).

## Evidence and distribution

The baseline historical CSV and JSON are separate from interactive state. Future evidence must arrive in a separately reviewed package. package:participant copies only explicit allowed files/directories, including the complete docs/design-system guide/kit, and omits docs/source, historical task notes, agent run history and .git. A packet verifier checks the baseline data; packaging also verifies a pristine file/hash manifest. Ordinary checks permit participants to edit code and generate build/test output without invalidating a distribution fingerprint. Instructor repository history is never participant-safe.

## Checks

npm run check and ./scripts/verify run formatting, design-system reference integrity/example checks, lint, types, unit tests, build and Playwright against the static preview. Playwright checks external requests, complete workflows, error/recovery behavior, keyboard controls and mobile layout. No test starts system services. npm run dev only starts Vite.
