# Diagnose and repair scenario CI failures

## Intent and acceptance criteria

Repair the browser scenario failures reported by PR #3's Linux CI without
weakening product assertions, masking failures with retries or adding fixed sleeps.

- Reproduce failing scenarios using an available Chrome browser and inspect the
  boundary between clicks, React rendering and durable IndexedDB commits.
- Distinguish application bugs from test setup and synchronization races.
- Keep reload/persistence, privacy, role boundaries and business assertions intact.
- Add deterministic regression coverage for any corrected application bug.
- Run the repository verification gate and configured analytics coverage.
- Push the repair to PR #3 and follow its CI to a passing result.

## Initial evidence

Run 47633673708 built successfully, then reported 8 failed and 4 flaky browser
scenarios: submission, withdrawal, profile changes, reset/import, legacy drafts,
recruiter notes and process revisions. Several read storage or reload immediately
after a click, while writes complete asynchronously through Web Locks/IndexedDB.
Other failures concern conditional recruiter controls. These are hypotheses until
reproduced. The previous main run also failed in these scenario families.

## Validation and review

## Diagnosis and changes

Chrome on Windows passed the original 15 affected scenarios, confirming the
platform/timing dependence. Code inspection identified missing synchronization:
application() returned directly from clicking Submit; tests reloaded after draft,
profile, note and withdrawal clicks; reset and submission fixtures read storage
immediately; reviewMode/openHistory used non-waiting isVisible checks before the
destination could render. A visible stage can also precede the IndexedDB commit.

The test helpers now wait for the application's aria-busy=false transaction signal,
completed navigation and explicit success feedback before reload/storage assertions.
Recruiter helpers wait for the requested layout and assert the resulting stage.
Scenario fixtures replace both localStorage and the authoritative IndexedDB copy
under the same write lock. Existing validation, privacy, history, role and durability
assertions are retained. The npm exec separator ensures --with-deps reaches
Playwright in CI, instead of npm consuming it as an unknown npm option.

No application behavior changed. FEATURES.md was reviewed and needs no update.

## Validation and separate review

All 16 affected Chrome scenarios pass after the changes, including the new
deterministic submission regression: hold the write lock in another tab, observe
the pending form and absence of an application, release the lock, await navigation,
then reload and verify the submitted project. No fixed sleeps or increased retries
were added. Lint and TypeScript pass.

Separate review verified that pending writes are awaited before fixture replacement,
both fixture stores commit before navigation, validation-failure clicks are still
tested directly, and stage/history controls are checked after rendering. The full
gate and configured SDK browser test are rerun; final local and Linux CI execution
evidence is recorded in PR #3.
