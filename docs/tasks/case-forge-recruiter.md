# Case Forge — recruiter decision simulation

## Intent and acceptance

Build for the recruiter, not the candidate. Extend the existing example application with a clearly fictional reasoning trace, evidence references, observations and interview questions. Preserve the normal applicant/employer flows. Reuse ApplicationRecord, RecordSheet, Base UI controls and process history in the accepted System Weaver style.

The example trace must not appear on real local submissions or imported unrelated records. Notes must survive reload/export/import, remain absent from candidate rendering and be recorded with a stage decision. Legacy version-1 saves must still load without reset. No remote AI or fabricated competency score.

## Verification

Implemented: prepared five-step trace on the existing Marek/BrightLabs example, evidence selection, structured observations/questions, explicit save without stage changes, and immutable assessment text snapshots on recruiting decisions. The new employer tab is first for this example; Answer/CV remain available. No candidate submission UI or remote AI was added.

- Typecheck, ESLint, production build and all 32 unit tests pass (27 existing plus five new domain/persistence tests).
- New tests cover legacy-v1 loading, assessment serialization/import, immutable decision snapshots, ownership/role/terminal protections and invalid/unrelated evidence rejection.
- Formatting passes for changed implementation files; git diff --check passes.
- npm run check stops at 130 baseline formatting failures outside this change. Earlier legacy-kit and packet byte checks remain subject to Windows CRLF issues documented in system-weaver-style.md; those files were not edited.
- Added desktop/mobile browser journeys for save/reload/stage-history and candidate-view omission. Test discovery lists 37 cases. The new journeys were not executed: required Chromium executable is absent. Browser binaries were not installed.
- CUA still fails initializing its missing runtime-assets path. Visual acceptance, keyboard interactions and screenshot capture remain unverified.
- Dev server serves the new component with HTTP 200 on port 3001. No deployment, Circle post or Questlog submission was made.

## Separate review

Reviewed the source diff and data boundaries after implementation. CandidateApplication explicitly projects history without employer notes and ApplicationRecord reads no assessment fields for candidates. Legacy saves do not require new fields or reset. Fixed stage handling so an edited assessment is captured atomically with the decision; clearing an existing assessment cannot silently reuse the old value. Kept the ordinary no-assessment stage flow. Updated the employer keyboard journey for the new first tab while preserving the candidate Home-key behavior.

Prepared manual demonstration steps in case-forge-scenario.md. This work verifies prototype mechanics, not recruiter usability, candidate competence or commercial impact.
