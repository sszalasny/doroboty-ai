# Anna demo application

User request: simulate Anna applying to AI Product Manager at BrightLabs with a complete project contribution so the employer can exercise every recruiting stage.

Prepare an additive, one-time local scenario bootstrap through the existing submit operation. Never replace an existing application, stage, review or unrelated data. Preserve unreadable storage and storage-denial behavior. New application starts submitted, contains clearly synthetic context/own/team/effect/measurement data, uses the saved Anna CV and has no employer assessment. Select BrightLabs employer only after successful creation. A persisted marker prevents recreation after reset or import; initialState and the historical evidence remain unchanged.

Browser automation initialization is unavailable (OS path error). The app will apply this prepared scenario on refresh; actual browser-local application cannot be asserted without that refresh. Verify domain/storage behavior with focused tests and run relevant project checks. Review privacy, repeat loading, existing applications and failure handling separately.

Implementation and separate review: the bootstrap is restricted to import.meta.env.DEV, uses the existing submit operation and local storage validation, and leaves production builds/initialState unchanged. Reviewed existing-application preservation, duplicate prevention, reset/import marker persistence, read-only snapshot and recruiter-private review boundaries. Four focused tests verify full progression through all six stages, preservation/repeated load, existing reviewed applications, corrupt storage and write denial. The app is reachable at port 3001. Browser initialization failed, so applying the browser-local scenario requires a refresh and was not observed directly.

Verification results: 50 unit tests passed (including 4 new bootstrap cases); ESLint and TypeScript/production build passed. The required full check stops at the repository's existing formatting failures. No browser interaction or visual acceptance was claimed.
