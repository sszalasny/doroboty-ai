# Production readiness assessment

## Intent and acceptance criteria

Assess the current static teaching prototype before a possible Vercel release for
3–4 testers using synthetic data. The project owner will respond to problems.
Hosting is not selected yet; no deployment or production verification is included.

- Evaluate every production-readiness baseline item against inspected sources and
  executed local checks, with explicit exclusions and missing evidence.
- Save the Polish, offline schema-2 report in `docs/production-readiness.html`.
- Keep preparation, deployment verification and real-use observation separate.
- Present findings and a concrete repair package before changing application code.
- Preserve unrelated work and do not install tools, commit, push or deploy.

## Assessment scope

React/Vite static build, hash routing, shared browser-local scenario, simulated
personas, JSON import/export and synthetic CVs. There is no backend, real account
system, external AI call, payment flow or remote application data store. The
prototype must not be used for real recruitment records or confidential data.

## Evidence handling

The HTML contains source/environment fingerprints, per-item evidence and results.
Temporary extracted JSON, audit output and supplementary Edge test configuration
stay outside the repository. Browser artifacts remain in ignored test directories.
The standard Chromium run could not start because its required browser binary is
missing. Supplementary checks use the already installed Microsoft Edge; this does
not establish that the standard Chromium gate passes.

## Approved repair package

The user approved local repairs and a fresh assessment after reviewing the first
report (7/18 preparation requirements). Preserve the completed result in history.

- Update vulnerable development dependencies within the existing version ranges;
  inspect lockfile changes and repeat the dependency audit.
- Enforce LF checkouts, restore the archived kit's original manifest bytes and
  format maintained sources. Exclude the generated readiness report from Prettier.
- Support an explicitly selected installed Edge for local browser checks while
  retaining provisioned Chromium in CI. Do not install browsers or system tools.
- Repair outdated browser selectors without reducing behavioral assertions;
  investigate failures against the actual UI. Correct active-theme contrast.
- Add local, bounded, privacy-safe error diagnostics and a recovery screen; keep
  user-entered text, complete URLs and error stacks out of diagnostic records.
- Document and rehearse release smoke, artifact rollback and scenario recovery.
- Recheck browser-local write conflicts and report remaining scope decisions.

Acceptance requires the complete local quality gate, fresh evidence for all
applicable preparation items and an inspected, updated offline HTML report. Keep
hosting, budget and external communication decisions explicit when not confirmed.
No deployment, paid service, commit or push is authorized by this package.

## Approved concurrency repair

The new two-tab test reproduced a lost profile update. The user separately approved
an origin-wide write queue, awaited form results and conflict tests. Serialize the
read/transition/write sequence and explicit import/reset with Web Locks; bound lock
acquisition and refuse persistent writes when coordination is unavailable. Preserve
tab-local personas, unreadable saves and in-memory recovery after storage failure.
Do not silently flush an unsaved stale scenario over another tab's newer data.

The probe observed serialized native locks but stale localStorage reads in another
renderer. The final implementation therefore reads the committed version-1 JSON
inside an IndexedDB read/write transaction, preserving localStorage as a compatible
mirror. Do not replace this with a timed delay or a localStorage-only lock. A mirror
write failure must not commit a new copy; an aborted transaction attempts mirror
rollback and keeps memory available for export. Tests exercise both failure paths.

## Behavior register review

Update FEATURES.md for the new diagnostic/recovery behavior and the supported test
channel. Local results do not establish deployment or human visual acceptance.
