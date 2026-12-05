# Adopt the accepted System Weaver direction

## Intent

The user explicitly requests the Warsztat zadań design approved in System Weaver, replacing the fork's Poster People visual direction. Use the accepted hero B, light lavender canvas, navy text, purple actions, restrained panels and full-card offer links. Preserve React/Base UI, hash routes, fixtures, persona selection, application submission, employer decisions and versioned persistence. The earlier standalone demo's disabled application UI must not replace the real local application workflow.

## Acceptance

- Home and job listing share the centered hero B and working query/location search.
- Typography, tokens, controls, cards and full offer pages follow the accepted style.
- Entire job cards navigate, with independent company/save actions and visible keyboard focus.
- Existing role and data operations remain available; no migration or reset.
- The immutable legacy kit remains unchanged; local guidance identifies the current direction.
- Run the repository verification command and meaningful independent checks; record actual results and browser limitations.

## Verification

Implemented the shared hero/search, homepage category links and offer cards, navy/lavender/purple host theme, card-wide links with independent save/company actions, and richer offer typography/conditions layout. Updated active local guidance without editing the legacy agent-kit.

- Typecheck, ESLint and all 27 unit tests pass; production build passes.
- Changed files are Prettier-formatted; git diff --check passes.
- npm run check stops at 133 pre-existing formatting failures outside this change.
- design-system:check fails the legacy .nvmrc byte hash because checkout has CRLF. Normalizing that file to LF in memory matches the manifest hash exactly. The immutable kit was not edited.
- verify:packet fails the baseline CSV byte comparison (CRLF versus LF), outside the redesign.
- Existing 34 browser cases could not launch: required Playwright chromium_headless_shell-1243 is absent. The suite was stopped after launch failures. No browser binaries or OS dependencies were installed. Updated design expectations and added a home search / full-card / bookmark separation journey; all 35 cases are discovered with --list, but the new journey is unexecuted.
- CUA also fails to initialize because its runtime-assets path is missing. Desktop/mobile visual acceptance remains unverified.
- The dev URL http://127.0.0.1:3001/ returns HTTP 200.

## Separate review

Reviewed the component diff, source CSS specificity and route/data ownership after implementation. Fixed related-card layout overrides, mobile salary/bookmark placement and nested description heading typography. Existing filter parsing, offer content, persona operations and storage were not replaced. No deployment or commit was performed.
