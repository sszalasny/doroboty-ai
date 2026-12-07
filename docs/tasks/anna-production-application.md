# Anna application in the deployed scenario

## Intent and acceptance

Ship the existing synthetic Anna Kowalska → BrightLabs AI Product Manager application in the production build, with its complete approved project, CV and submitted-stage history. This static prototype has no server database: each browser has its own version-1 scenario. Do not introduce a backend or real personal data.

- Use a stable application ID and timestamp, the existing domain submit operation and explicitly fictional project/answer content. Fresh/reset scenarios include the example; older valid saves/imports add it once in memory without writing on load.
- Add an optional version-1 example marker so intentional imports/deletions and earlier skipped expansions do not re-seed on every read. Preserve existing Anna applications at any stage, reviewer notes, candidate drafts, all unrelated records and selected persona. Skip unavailable/conflicting records and capacity limits. Corrupt storage remains protected.
- Remove the development-only write-on-load/persona-switch bootstrap. Candidate and employer see the same snapshot in built production pages; reload and closure retain changes.
- Keep historical teaching evidence separate. Update behavior documentation; use explicit unsubmitted test fixtures for existing first-submission journeys and separately test the shipped production default.
- Run the full gate, perform a separate review, open a PR, wait for all available PR checks, merge to main, then confirm the linked Vercel production deployment and the actual production UI.

## Results

- Full `npm run check` passed locally (exit 0): formatting, immutable design reference, lint, types, 82 unit tests, baseline packet validation, build and 65 browser tests; 1 configured-analytics test skipped in the offline test build. Used installed Edge with process-only analytics host overrides; no environment files changed. Log: ../.tools/anna-production-check.log.
- New browser checks cover both employer/candidate perspectives at 1280/390px, shared project content, stable IDs, stage changes and reload, legacy saves with an old dev marker, startup without writes and preservation of the unrelated Marek application. Actual mobile recruiter/project/process rendering was inspected.
- Separate review checked initialization cycles, deterministic domain submission, marker round-trips, legacy ID/draft/closed-decision preservation, explicit clearing/reset semantics and coordinated persistence. Existing first-submission tests now use a deliberately unsubmitted scenario fixture; production-default tests exercise the real shipped seed. Removed the old DEV-only write-on-load/persona switch. No dependencies or historical evidence changed. A visibility wait was added before inspecting the remounted source-view controls to avoid a navigation race.
- PR checks, merge and Vercel release verification follow these local checks. Their observed results are recorded in the PR/chat; a local test pass does not claim release success.
