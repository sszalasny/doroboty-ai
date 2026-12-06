# Releasing and recovering the static demonstration

## Agreed scope

This is a synthetic-data demonstration for 3–4 testers. The project owner responds
to problems through the testers' existing direct contact channel. The owner agreed
to no paid services and to pausing tests until the next day if necessary. There are
no genuine accounts, private recruitment records, payments or external AI calls.
Choose a static host and confirm its free-plan limits before publishing. Vercel is
under consideration; no provider project, account settings or deployment has been
verified. Do not enable paid usage as a consequence of this procedure.

## Prepare one identifiable release

1. Use Node.js 24 and npm. Run `npm ci` from the exact source version and lockfile
   being assessed. Do not copy a personal `.env` into the release.
2. Run `npm run check`. CI uses provisioned Playwright Chromium. On a Windows
   computer with an existing Microsoft Edge installation, explicitly select it:

   ```powershell
   $env:PLAYWRIGHT_CHANNEL = "msedge"
   npm run check
   ```

   This selects a browser; it does not install one or change CI's default. Record
   the actual channel and result. Missing browsers are an incomplete check.

3. Keep the complete `dist/` output, its file SHA-256 hashes, the Git commit and
   the assessed working-tree fingerprint together as a release archive. A dirty
   tree requires the actual source snapshot too; a commit alone cannot identify it.
   Do not overwrite the previous known-working archive. Static files contain only
   the application and public assets, not repository history or instructor sources.
4. Open the production build locally, use synthetic data and export the scenario
   before testing changes. A different origin, port or browser has different storage.
5. Publish the entire tested artifact together. Confirm the host serves `index.html`,
   JS, CSS, local fonts, example PDFs and baseline CSV. Hash routes need no server
   rewrites. A source build hosted remotely must be mapped back to the assessed
   source and configuration before marking deployment checks as passed.

## Smoke check and stop condition

At the exact target address and release version, before inviting testers:

1. Open the home page and search. Open an offer and refresh its hash deep link.
2. As Karolina publish a synthetic job. As Anna save it, complete and approve an
   application. As Karolina review it and save a recruiting decision. Return to Anna
   and confirm the status survives reload. Check both desktop and narrow screens.
3. Export a changed scenario, import it into a separate browser context and verify
   the saved content after reload. Confirm invalid imports leave the old state intact.
4. In Settings download diagnostics. Confirm categories/codes/times are readable;
   no form contents or credentials belong in the file. Check console and network
   errors locally without sending logs to an external service.
5. Stop admission or pause the test if entry/assets, the main journey or persistence
   fails, if important content is inaccessible, or if real/private data appears.
   Tell testers to stop editing and export their synthetic scenario where possible.
   Restore the previous complete artifact. A successful build alone is insufficient.

## Restore the previous artifact

1. Ask testers to pause and export their scenario through Settings. If the screen
   cannot render, download diagnostics from the recovery screen before refreshing;
   do not clear site data. Unreadable saves can be downloaded from Settings once
   the app opens. An unsaved in-memory change may need re-entry.
2. Select the last known-working complete static archive, with its recorded hashes
   and compatible version-1 scenario schema. Restore the complete artifact at the
   same origin, keeping assets and `index.html` from the same release. The exact
   provider operation must be verified after a host is selected; do not guess it.
3. Repeat the smoke check. For a first failed deployment with no earlier hosted
   artifact, leave testing paused and restore the known-working local artifact.
   Do not claim a hosted rollback has been rehearsed from the local test alone.
4. If needed, import the tester's last valid scenario into an isolated context first,
   inspect it, and obtain their confirmation before replacing their working data.
   A code rollback cannot reconstruct edits that were never exported or saved.
5. Tell testers which version is restored and whether they can resume. Investigate
   the failure before attempting another release.

`tests/e2e/recovery.spec.ts` rehearses artifact replacement on an isolated local
HTTP server: known-working build → deliberately broken asset reference → same
known-working build. It verifies hash identity, recovery and preserved browser
state, then exports and restores that state in a separate context. It does not
exercise a hosting provider or a real user's browser.

## Diagnose a problem and contact the owner

The tester should contact the project owner in the existing direct channel with
steps, approximate time, device/browser and a downloaded diagnostic file, if
available. Do not send real CVs, form contents or the complete scenario as a bug
report. Diagnostic records contain only event category, local code and time, keep
at most 20 events in the current page's memory, and disappear on reload. They are
not sent automatically. Download them before refreshing a broken page.

The owner first checks the address/release and static asset loading, then reproduces
the problem in an isolated synthetic scenario. Check storage availability and the
2 MB limit. Current-version tabs coordinate writes with Web Locks and a transactional local copy on HTTPS/localhost. Existing version-1 exports remain compatible; import/reset update the copy and its localStorage mirror. Clear complete site data to remove both stores. Each lock acquisition
waits at most five seconds; a timeout or missing lock support leaves
the saved scenario untouched. Retry only after resolving the blocked tab. Failed
storage retains unsaved memory for export; reload only after exporting it. Older
app versions do not participate in this queue, so pause tests when replacing a
release. Close other editing tabs before import/reset, which explicitly replace
the entire scenario. Never reset a tester's data as the first remedy.

## After deployment and first use

Run production-readiness again with the actual address, artifact/source mapping
and non-secret configuration identity. Verify HTTPS, actual configuration, smoke,
deployed error visibility and delivery of a safe alert to the owner. Free-plan limits
and the mechanism preventing paid usage need inspection in the selected account.
The local audit does not establish these facts.

Before testing, agree what each tester will attempt and which failures require a
pause. After the 3–4 sessions, inspect successful completion, errors and actual
resource use against the agreed zero-spend scope. No traffic is not proof of capacity.
