# Candidate contribution journey — selected screens

Implement the user's selected 1B, 2A, 3A, 4A, 5A and 6B: offer invitation, guided project context, three responsibility inputs, effect/optional measurement, full approval preview and application-list confirmation. Candidates can save incomplete drafts and resume; submitted project/identity/CV remain immutable. Recruiters read actual submitted project data and can review it using the existing contribution workflow. Preserve legacy v1 data without project fields and historical example notes; never substitute Marek's prepared data for another candidate's project. Local scenario only, no remote messages, uploads or AI calls.

Acceptance: complete candidate→recruiter flow; per-step validation, explicit consent reset after edits, backward navigation, save/reload/resume, duplicate protection, inaccessible/ineligible offers, privacy and optional metrics without invented data. Preserve existing source/generated draft data. Verify domain/storage and existing affected browser journeys; report browser limitations accurately.

Verification:

- Production build/typecheck, ESLint and all 46 unit tests pass (40 existing and six new candidate-project tests).
- New tests cover incomplete draft serialization/resume, qualitative effects and numerical measurement gaps, immutable project snapshots, actual candidate facts in employer review/history, ownership, approval, duplicate protection and legacy v1 loading.
- Updated affected browser journeys for the four-step wizard, legacy hidden-source preservation, PDF access, fresh approval, save/reload, candidate→recruiter handoff and direct-list confirmation without confetti. Browser test discovery succeeds (37 cases). Execution/visual acceptance remain blocked by missing Playwright Chromium and CUA's runtime-assets initialization error; no browser installation or real-user validation was performed.
- Required npm run check stops at 129 pre-existing formatting failures. git diff --check passes. Dev server serves the candidate module with HTTP 200 on port 3001.
- No reset, commit, push, deployment, Circle post or Questlog submission.

## Separate review

Reviewed draft/approval boundaries, applicant/employer route authorization and fixture isolation after implementation. Legacy source/generated fields remain separate and preserved. New applications carry their own approved project; recruiter points and history labels derive from that immutable data, while only the original Marek example uses prepared fallback. Candidate rendering omits employer assessments and private event notes. Optional measurements never manufacture a before/after number; a supplied numerical claim requires a measurement explanation or an explicit gap. Form-step progress and six-stage recruiting progress use separate components. Removed the old form/confetti route behavior in favor of selected 6B while retaining CV and ordinary status actions.

## Manual review entry

Open /#/auth/sign-in?audience=candidate&next=%2Faplikuj%2Fai-product-manager and choose Anna Kowalska. Marek already has the original example application for this offer, so duplicate protection intentionally shows its saved record. Use another offer for a new Marek application. Fill the four steps, save/reload, approve and submit; then switch to Karolina Wiśniewska to inspect Anna's actual submitted project in Candidates. All records stay in the same browser scenario.
