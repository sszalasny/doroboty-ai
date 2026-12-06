# Recruiter UI release and rollback

## Change and release identity

Release the production drawer positioning fix and the restored recruitment
progress together through one pull request from `feat/local-improvements` to
`main`. The last known source baseline is `357bb46`. Keep both fixes in one commit
so their source changes can be reverted together. Local validation passed 73 unit
tests and 56 Edge browser tests plus the remaining repository quality checks.

## Before merging

Review the PR diff and GitHub CI result. If the Vercel Git integration creates a
preview, check the exact PR version there: open Karolina's candidate list and the
Marek application preview on desktop and a narrow screen. Confirm the full panel,
close button and footer fit, six steps render, CV preview works and Escape returns
focus. Open the full application, assessment and history: progress appears once
and reflects the saved stage. Do not reset the production scenario.

## Release

Merge the reviewed PR into main. The existing GitHub/Vercel integration is expected
to build the updated main; verify its production deployment reaches Ready and
matches the resulting main commit before considering the release complete.
Check https://doroboty-ai-opal.vercel.app/ in a fresh browser context with synthetic
personas. Repeat the preview, progress, CV and Escape smoke checks. This document
does not claim that a preview, CI run or new production deployment has passed.

## Durable source rollback

On GitHub, open the merged PR and use Revert to create a new PR undoing it. Review
and merge the revert PR into main, then verify the resulting Vercel production
deployment. This preserves history and provides a reviewable recovery. With CLI,
create a new branch from current main and revert the squash commit, or the merge
commit with `git revert -m 1 <merge-commit>` as appropriate; do not reset or force
push main. Reverting only this release preserves unrelated later work.

## Urgent hosting rollback

If the page is broken and waiting for a source rebuild is unacceptable, use the
Vercel project's rollback operation to restore the prior known-working production
deployment, after checking its commit and target. The baseline before this PR is
`357bb46`. Follow with the source revert so main agrees with the hosted version.
Inspect the project's auto-assignment state before resuming releases: a Vercel
rollback can stop new production deployments receiving the live domain until an
explicit promotion restores it. No provider rollback has been executed or rehearsed
as part of opening this PR.

The patch changes display only, with no schema migration, data reset or storage-key
change. Neither a source revert nor a hosting rollback is a backup of browser data.
