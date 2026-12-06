# Deploy Pilot: publish the latest local changes on main

## Intent and acceptance criteria

The user requested merging the latest local work into `main` on 2026-12-06
after noticing that the GitHub-backed Vercel deployment lacked local repairs.
This explicitly authorizes committing and pushing this work, superseding the
earlier local-only scope recorded in `production-readiness.md`.

- Preserve the existing readiness, recovery, accessibility and write-queue repairs.
- Run the repository quality gate with the already installed Microsoft Edge.
- Review the changes separately before committing; preserve the archived kit.
- Check the current remote branch and publish the reviewed source to `origin/main`.
- Report the resulting commit and actual verification evidence separately from
  any hosted deployment status.

## Source review

Only `main` exists locally. The initial local and remote tip is `c759e82`;
the newer work is uncommitted rather than a separate branch to merge.
FEATURES.md already records the diagnostic/recovery and write-coordination changes.
No additional product behavior is introduced by this publication task.

Reviewed the write transaction and mirror rollback, bounded diagnostic payload,
awaited form actions, release procedure, dependency lockfile, browser regression
coverage and participant package boundaries. The archived design-system integrity
check passes. Remote fetch confirmed no newer commits on `origin/main`.

## Validation

This environment has Node.js 24.22.3 but no npm
executable on PATH, so the exact package-script check steps are invoked through
their installed Node.js entry points, in the same order. Browser checks explicitly
select the existing Microsoft Edge installation; no browser is installed.

- Formatting, archived design-system integrity (67 files), six kit renderer tests,
  ESLint, TypeScript and baseline packet verification passed.
- All 73 unit tests passed across 14 files.
- The production build passed. It reports dependency annotation and bundle-size
  warnings, with no build errors.
- All 55 browser scenarios reported passing, including two-tab concurrent edits,
  transaction abort recovery, unavailable storage and static artifact rollback.
  The runner stalled during preview-server shutdown after the scenarios completed;
  stopping only its verified Vite process on port 3106 released teardown. The
  runner then reported `55 passed (3.8m)` and exited successfully (code 0).
- Manifest/lockfile dependency declarations and installed direct versions agree.
- The separate source review found no blocking issue in the publication diff.
- These checks establish local behavior in Edge, not remote Chromium CI or the
  status of the GitHub-triggered Vercel deployment.
