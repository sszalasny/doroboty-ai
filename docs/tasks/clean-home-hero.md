# Clean homepage hero

User request: remove prototype/free-profile notes, job-title shortcuts and Build/Apply/Lead from the homepage hero; add Match Score information below the offers.

Keep the approved hero B typography, headline, description and working search. Scope the minimal variant to the homepage; category navigation below the hero and listing filters retain their behavior. Remove the free-profile claim from the lower homepage copy too. Add a restrained informational panel immediately after the featured offers, without invented scores or a claim that matching is calculated. Preserve existing job/card/bookmark behavior and note actual verification limits.

Implementation/review: homepage-only minimal WorkshopHero variant removes all supporting hero notes/shortcuts/eyebrow and retains search. The Match Score panel follows the featured card list inside its container; its copy makes no calculated-score or competence claim. Reviewed source order, semantic heading/aside labels, mobile flex shrinking, listing isolation and unchanged card/search callbacks. Lower homepage guidance no longer mentions a free profile. FEATURES and the active design guide were updated.

Verification: ESLint and TypeScript/production build passed; touched files pass Prettier. Required full check stops at existing repository formatting failures. The local app returns HTTP 200. Browser/visual verification remains blocked by unavailable computer-use initialization and missing Playwright Chromium; no new tests were added for this reversible presentation-only change.
