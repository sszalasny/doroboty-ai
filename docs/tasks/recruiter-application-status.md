# Recruiter private note and closed outcomes

## Intent and acceptance

Initially prepare feat/recruiter-application-status for local user approval. The user reviewed the local changes and subsequently authorized merging into the default branch main (called master in the request). Publish through a pull request and merge only after CI passes.

- Before the first conversation actually occurs in the current recruiting cycle, label the private field “Notatka wewnętrzna”, with an appropriate placeholder/save label. After the conversation retain “Feedback po rozmowie”. Scheduling alone does not count; restarting the process resets the label. Preserve the existing private storage field and candidate/public-feedback separation.
- New history snapshots use the appropriate note label; old history captions are interpreted using the event's recruiting cycle without rewriting saved history.
- Hired and rejected applications have distinct green/red banners, icons and text in details and the preview drawer, plus badges/row accents on the recruiter list. Withdrawal and reopened applications must not be shown as rejected or hired.
- Preserve closed-record read-only behavior, corrections/reopening, note persistence, focus and mobile overflow/accessibility.
- Verify local desktop/mobile and relevant end-to-end flows, run the project gate, review the final diff, and provide review screenshots plus a working local link without changing the user's existing application stages.

## Results

- Implemented on the local branch `feat/recruiter-application-status`. No push, pull request, merge or deployment was performed.
- The private field uses “Notatka wewnętrzna” until the first conversation actually occurs in the current cycle. Its placeholder, save action, notices and history captions follow the same rule. Existing saved note text and historical events are preserved.
- Hired and rejected records have green/red icons, explicit outcome text and banners in details and the preview drawer, plus badges and row accents in the list. Reopening removes the outcome decoration.

## Checks

- Full `npm run check` completed with exit code 0: formatting, immutable design kit, lint, TypeScript, 86 unit tests in 17 files, packet validation, production build and 72 browser tests passed. One configured-analytics browser test was skipped in this offline local run; PostHog hosts were disabled through process-only environment overrides.
- All four targeted recruiter-status browser tests passed. Coverage includes note timing, saving/reloading, candidate privacy, historical caption compatibility, list/drawer/details, reopening, desktop at 1280px and mobile at 390px, overflow and no serious/critical Axe findings.
- Reviewed the changed React components, current-cycle history handling and historical note prefixes. Existing storage schema, closed-record controls, public-feedback separation and focus behavior are preserved.
- Test outcome records were created in isolated browser contexts; the user's existing application stages were not changed.

## Local visual review

- Review gallery: http://127.0.0.1:3001/artifacts/recruiter-review.html (HTTP 200; all gallery images loaded).
- Inspected desktop/mobile screenshots for internal notes, hired/rejected details and the application list. Gallery screenshot: `artifacts/recruiter-review-desktop.png`; individual captures: `artifacts/recruiter-internal-note.png`, `artifacts/recruiter-hired-{1280,390}.png`, `artifacts/recruiter-rejected-{1280,390}.png`, and `artifacts/recruiter-outcomes-list-{1280,390}.png`.
- Review artifacts remain local and ignored by Git and the production build. The user approved the local review and authorized publication. Remote CI and merge status must be verified separately.
