# Top employers carousel

## Intent and acceptance

Add a homepage employer discovery carousel inspired by the supplied offer component and RocketJobs. Preserve Warsztat zadań, existing Base UI controls, hash routing and browser-local scenario data. Use the existing three synthetic employers rather than inventing unrelated active recruitments.

- Cards show a locally bundled thematic photo, synthetic brand mark, company name/summary, industry beside the “Otwarte rekrutacje” CTA and current published vacancy count.
- The CTA opens the existing company page containing that employer's published jobs. No changes to scenario schemas, imported records or persistence.
- Use a reusable scroll primitive in src/components/ui/offer-carousel.tsx and employer composition in src/features/employers. Native scrolling, CSS hover and reduced-motion support replace the sample's framer-motion dependency.
- Visible arrows reflect actual scroll bounds, respond to resizing and remain keyboard accessible. Touch/trackpad and keyboard navigation work without autoplay. No page overflow at 320/390/1280px.
- Empty eligible employers omit the section. Employers without published jobs are excluded. Copy makes synthetic profiles explicit.
- Run npm run check (the scripts/verify gate), inspect desktop/mobile and conduct a separate review pass. Record actual results below.

## Verification

- Initial `npm run check`: formatting, immutable kit verification (67 files/6 renderer tests), lint, TypeScript, 77 unit tests, baseline packet validation and build passed. Browser execution was unavailable because the configured Playwright Chromium binary is absent; no browser binaries or OS dependencies were installed.
- Reused the installed Edge with `PLAYWRIGHT_CHANNEL=msedge`. Targeted browser suite: 4 passed, covering 1280/390/320px layout, local photo/logo loading, bounded buttons, keyboard scrolling, per-company recruitment links/counts, zero published jobs and Axe accessibility (zero violations in the carousel).
- Inspected actual desktop and mobile renders in `artifacts/top-employers-detail-{1280,390,320}.png`. Cards use white surfaces, purple actions and local geometric marks. Adjacent card peeks indicate horizontal scrolling. Category and CTA share the footer; the short “Design” label keeps this readable on narrow screens.
- Browser verification found a 4px initial snap offset that incorrectly enabled the previous button. Added matching scroll padding, then reran the browser suite successfully. The image check now scrolls offscreen lazy images into view before checking decode, reflecting native lazy loading.
- Separate review: checked React effect cleanup, ResizeObserver updates, unchanged scenario/persistence contracts, imported/missing employer behavior, custom local logo precedence, hash URLs, reduced-motion handling, names/focus and CSS scope. No additional dependencies or edits to the immutable kit. The feature register records PUB-14.
- Full `npm run check` with Edge repeated all nonbrowser checks successfully; browser results were 57 passed, 4 failed and 1 skipped. All four failures were existing no-external-request assertions receiving configured PostHog requests from the local build environment, not carousel/asset requests. Rebuilt with process-scoped whitespace overrides for the four current/legacy PostHog key/host variables, then removed those process variables before rerunning the complete browser suite: **61 passed, 1 skipped (analytics requires a configured build)** in 2.6 minutes, exit 0. No .env file, analytics implementation or production configuration was changed. Thus all verification stages passed with analytics disabled for the browser test artifact; the original analytics-enabled full invocation itself is not a green gate. Logs: ../.tools/top-employers-final-check.log, top-employers-offline-build.log and top-employers-offline-e2e.log.
- Existing build warnings concern Zod comment annotations and bundle size; they do not prevent output generation. Final changed-file Prettier check and git diff --check passed. Changes remain on feat/doroboty-portal-improvements; no push, merge or deployment was performed.
