# Repair PostHog PR merge build

## Intent and acceptance criteria

Fix PR #3 after main's PostHog wizard integration was merged into it.

- Repair the npm ci failure by synchronizing @posthog/react in the lockfile.
- Restore the app JSX removed during conflict resolution.
- Use one initialization and one SDK client for browser and wizard events.
- Accept both environment variable naming schemes, preferring VITE_POSTHOG_*.
- Preserve anonymous masked capture and local recovery; do not identify the shared
  synthetic personas or send rendering failures to a second error boundary.
- Run npm ci, the full verification gate and configured browser analytics test.
- Push the repair to PR #3 and confirm its Vercel preview builds successfully.

## Diagnosis

Vercel deployment dpl_BCDeVT1EX2V3WYPvvgPhHtNbH876 for commit 18ffce4 failed
at npm ci: @posthog/react@1.11.3 was missing from package-lock.json. The merged
main.tsx also references app without defining it, and combines two independently
configured posthog.init paths. Both React hooks and browser capture must share one
instance with the PR's privacy settings. The wizard's safe custom event calls are
retained; synthetic-person identification is removed to retain the anonymous contract.

## Validation and separate review

Separate review applied the React checklist: the provider receives the existing
client instead of initializing another SDK; initialization remains outside React
and StrictMode. The restored app retains PrototypeErrorBoundary and local recovery.
The wizard's PostHogErrorBoundary and identity effect are removed to retain SYS-14's
anonymous/error-local contract. The hooks' safe custom event calls remain untouched.
README, architecture and FEATURES.md reflect the merged behavior and env aliases.

Clean npm ci passed with 424 packages after temporarily stopping the local Vite
process that held a Windows native module open. The local server was restarted on
port 3001. Participant source packaging and pristine manifest verification passed.
The initial corrected configured build passed. Full npm run check passed:
formatting, reference checks, lint, types, 77 unit tests across 15 files, baseline
packet, build and 56 Edge browser journeys. The configured-only analytics test is
skipped by the unconfigured regression build and was verified separately.

The extended configured test exposed that HashRouter pushState navigation does
not emit native hashchange. AnalyticsRouteTracker now bridges pathname changes
through a dedicated event to the existing deduplicated capture listener; native
hash/back-forward changes remain supported and both listeners are cleaned up.
StrictMode duplicate effects and query-only changes do not add pageviews. Unit
coverage exercises the router event, duplicate native event and listener cleanup.
The final configured build and extended Edge browser test passed, including a real
persona-selection route transition and absence of $identify/persona name payloads.
The final commit's full Linux CI and Vercel preview are checked after pushing.
