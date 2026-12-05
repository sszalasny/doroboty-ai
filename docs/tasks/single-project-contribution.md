# Single project contribution view

User approved removing the redundant map/text switch. Replace both layouts and responsibility filters with one Wkład w projekt tab: candidate's own work; team work and boundaries; project effect and missing information. Keep project context, all five stable reference IDs, contextual questions, saved notes and decision history. Details are visible without switching modes. No storage migration or reset.

Verification: production build/typecheck, ESLint and all 40 unit tests pass. Updated existing browser journeys to use Wkład w projekt, the three headings and contextual questions; no new tests were added for the simple reversible layout. Full check remains blocked at 129 baseline formatting files. Browser visual verification remains unavailable due to the known runtime issue.

Separate review: inspected grouping and reference preservation. All five existing IDs remain usable, including project context; stored reviewer notes and historic decisions are not migrated or rewritten. The three groups contain the same authored example data, with details directly visible. Removed unused switch/filter layout CSS and replaced the old component import with ProjectContribution. Updated the current feature register and walkthrough.
