# Fourth employer and homepage order

## Intent and acceptance

Add a fourth synthetic employer with two complete published jobs and move Top Pracodawcy below the homepage offers (including their Match Score explanation). Preserve existing records and active local work. New company: Pixel Forge, Gaming; jobs: AI Gameplay Engineer (Build) and AI Content Designer (Apply). Bundle a local thematic photo and original mark. The company page must expose both job details and existing application flow.

Extend the initial marketplace and add an idempotent additive expansion for older valid saved scenarios. Never overwrite existing company/job records, re-create removed jobs for an existing company, write on read, or overwrite corrupt/colliding/at-capacity saves. Import validation and version remain compatible. Historical baseline evidence remains unchanged.

Verify fresh and existing scenarios, collision/preservation behavior, four cards and homepage order, both new job links and desktop/mobile layout. Run the project verification gate with the installed Edge and process-only analytics overrides for the offline browser suite. No production deployment.

## Results

- Updated SYS-07/PUB-14 in FEATURES.md; immutable design kit and historical baseline evidence remain unchanged.
- Formatting, design-reference checks, lint, TypeScript, all 80 unit tests, baseline packet validation and build passed. Updated the two fixture-dependent expectations from 2 to 3 Build jobs and from 6 to 8 listing results. Added tests for non-writing legacy expansion, idempotency, edited/hidden/deleted records and identity conflicts.
- Separate review checked referential integrity, schema/capacity guards, unchanged existing IDs, existing application preservation and read-only expansion until a normal explicit save. The new synthetic company is added only when none of its identities conflict; an already-present company is never refreshed from fixtures. No new dependencies or production actions.
- Full `npm run check` passed, exit 0: **80 unit tests and 62 browser tests passed; 1 analytics test skipped** because this build disables analytics. Installed Edge was used with process-only whitespace host overrides; no .env edits. The five carousel tests verify four cards, actual DOM geometry placing the carousel below offers, company links and counts, photo/logo loading, scrolling/keyboard/accessibility at 1280/390/320px, hidden-job behavior and both new offer details → candidate selection → application entry. Actual desktop/mobile carousel captures were inspected; existing build warnings about Zod comments and bundle size remain nonblocking. Log: ../.tools/fourth-employer-check.log.
- Local development preview remains at http://127.0.0.1:3001/#/; a reload reads the expanded scenario without a reset. Changes remain on feat/doroboty-portal-improvements; no push, merge or deployment.
