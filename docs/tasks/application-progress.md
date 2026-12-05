# Recruiter application progress

## Intent

Add a clearly visible stage strip below the candidate header in employer application details. Reuse existing stage/history state; no extra progress value or persistence. It must update with recruiting decisions, distinguish completed/current/future stages, and show rejection/withdrawal without implying hiring completion. Preserve candidate view and existing history/focus behavior.

## Verification

Implemented an employer-only six-stage strip below the candidate header, with text states and aria-current. Rejection/withdrawal uses the last reached stage from history; hiring alone completes all stages. Narrow screens use a vertical layout. Existing status focus, stage actions and persistence remain unchanged.

- Production build (including typecheck), ESLint and all 40 unit tests pass.
- Three new server-render tests check current/remaining stages, rejection/withdrawal and hiring semantics. They are not visual/browser verification.
- Changed files pass formatting and git diff --check. npm run check stops at 130 baseline formatting failures.
- Dev component URL returns HTTP 200. Browser visual/mobile checks remain unverified due to the already confirmed unavailable CUA runtime and missing Playwright Chromium.

## Separate review

Reviewed insertion scope, dynamic stage updates and terminal-state semantics. Candidate view does not render this employer-only strip. The component derives everything from existing application stage/history and stores no independent progress value. No stage-changing controls or percentage estimates were introduced.
