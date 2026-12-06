# Restore recruiter stage progress

## Intent and acceptance criteria

Restore the six-step recruitment progress display locally on
`feat/local-improvements`. The full recruiter view previously rendered it only
in history mode; the application preview drawer showed only a stage badge.

- Reuse ApplicationProgress and its existing stage/history projection in the
  drawer body and all full application modes, with no duplicate in history mode.
- Preserve closed/reopened process behavior, candidate privacy and role guards.
- Keep the preview heading, close control and footer within the viewport, with
  the progress and source content in the scrollable body.
- Verify desktop/mobile flows and record actual results. Do not push or deploy.

## Implementation and review

The full view now renders the shared progress section immediately after its
header, outside the project/review/history condition. The preview places it in
its scrollable body rather than its fixed heading. No stage calculations or data
mutations changed. The existing browser test checks six steps, the current step,
and visibility in preview, full source and assessment at three viewport widths.
FEATURES.md is updated for the restored recruiter visibility.

## Separate review and visual inspection

Reviewed both edited React components using the Vercel React guidance. They reuse
the existing pure progress component without new effects, state, listeners or
data dependencies. Stage/history props still come from the approved application.
History renders exactly one progress section. Candidate-facing behavior is unchanged.

Inspected production-build screenshots in Edge at 1790px and 390px. The six stages
are horizontal on desktop and vertical on mobile, with current-stage emphasis;
heading and footer remain visible and source content scrolls inside the drawer.
An independent browser inspection confirmed six steps in each preview and one
progress section in each history view. Screenshots remain in ignored artifacts.

## Validation results

Passed the complete check sequence on Node.js 24 and installed Edge: formatting,
kit integrity and six renderer tests, ESLint, TypeScript, 73 unit tests, baseline
packet verification, production build and all 56 browser tests. As in earlier
runs, the preview-server teardown needed its verified Vite process stopped after
all scenarios passed; the runner then reported `56 passed (2.0m)` and exited 0.
Package-script steps used their installed Node entry points because npm is absent
from this environment's PATH. Existing nonfatal build warnings are unchanged.
Changes remain local, uncommitted and unpublished.

## Publication scope update

The user subsequently requested a pull request targeting main and a reversible
production release. Committing and pushing this branch and opening that PR are
now authorized. Keep the two recruiter fixes together in one commit; merging and
the production smoke check remain separate from PR creation.
