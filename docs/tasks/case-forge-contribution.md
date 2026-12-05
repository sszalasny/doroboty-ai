# Case Forge pivot — contribution map

## User decision

The user rejected the reasoning-task prototype: reasoning can be explored in an interview. The active problem is understanding the candidate's contribution to earlier projects. Replace the active task trace with a recruiter-facing contribution overview and contextual questions. This supersedes the earlier direction; it is not evidence that the new concept is validated.

## Acceptance

- Overview of one prior project with own, shared, other-person and unknown responsibility.
- Visible context, actions, team boundaries and claimed effect; no invented verification or competency score.
- Prepared, explicitly fictional Marek example; expanded details are authored prototype material, not quotations or new research evidence.
- Map and equivalent text view use identical information. Recruiter can select points and draft contextual questions, save notes, and record a stage decision with an immutable snapshot.
- Preserve previous task assessments and history, but do not reinterpret their references as contribution evidence. Old v1 data continues to load.
- Keep existing applicant/employer flows and System Weaver styling.

## Verification

Implemented the contribution map as the active first tab of the Marek example. It provides responsibility filters, an equivalent text view, selected project references, contextual question drafts and locally saved recruiter notes. Expanded project details are explicitly fictional. The 25% claim stays a project-level declaration, not independently verified personal impact.

- Typecheck, ESLint, production build and all 37 unit tests pass (including five contribution-specific tests).
- Tests cover legacy-v1 loading, separate preservation of task and project notes, export/import, decision snapshot history, invalid reference IDs, ownership/role restrictions and terminal-state edit rejection.
- Browser cases were updated for the map, filters, text view, contextual questions, save/reload and candidate privacy. Discovery succeeds (37 browser cases); they remain unexecuted because required Playwright Chromium is absent.
- CUA still fails initializing its runtime-assets path. Visual acceptance, screenshots and browser interactions remain unverified.
- npm run check stops at 130 baseline formatting failures outside this change. Local dev server serves the new component with HTTP 200.
- No reset, deployment, Circle post or Questlog submission was performed.

## Separate review

Reviewed the component/data diff and preservation boundaries after implementation. Task-review references and project-point references have separate schemas/fields; saved task notes remain in an archive and are not silently reassigned. New decision snapshots use project labels and do not append stale task assessments. Candidate views still omit employer fields and private event notes. Filtering cannot remove selected review references, and drafting a question does not send a message. The map and text layout render the same points.

The prior Supersprint decision document remains historical; this task note records the user's current direction. No tree or earlier discovery results were rewritten. Browser verification remains an explicit open check.
