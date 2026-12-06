# System Weaver — Warsztat zadań

## Authority and scope

The user selected this direction and hero B in System Weaver and explicitly requested it for this fork. It supersedes the earlier Poster People visual target. Historical kit and audit documents are preserved; their API, routing and state contracts remain useful, but serif headings, pink actions, heavy contours and people illustrations are no longer visual requirements. No external chat or global skill is needed to implement this guide.

## Visual roles

- Canvas #F6F7FC; white panels; headings #130B43; body #3F3A5A; muted text #6B6381 (contrast correction for small text on the canvas and panels).
- Primary/link #604FCD, hover #4D3DB5, selected surface #EFECFF, border #E7E5EF.
- Destructive actions use #B42318 with white text, preserving readable contrast in reset/withdrawal confirmations.
- Poppins when locally available, otherwise Segoe UI/sans-serif. No runtime font dependency.
- Panels 12–16px radius, controls 8px, restrained borders and soft shadows.
- Hero B: centered white surface, headline “Praca z AI to więcej niż kod.”, purple underlined “kod”, integrated keyword/location search. Homepage uses the minimal variant: no Build / Apply / Lead eyebrow, prototype/free-profile notes, job-title shortcuts or supporting footnote. Keep category navigation outside the hero. Below featured offers, show a restrained Match Score explanation without fabricated results or employment promises. No people art or floating decorative cards.
- Job cards: company, title, location, work mode, seniority, category and salary with agreement basis. The title link stretches over the card. Company and bookmark actions remain above it and independent. Preserve visible keyboard focus.
- Offers: full description, tasks, requirements, company and distinct salary/conditions/apply panel. On narrow screens conditions precede the reading section. Use existing complete job data rather than sparse placeholders.

## Implementation owners

Host token overrides are in tokens.css. The final src/app/workshop.css layer adapts existing pp-* APIs without a second component library. WorkshopHero owns home/listing search. JobCard and SalaryFact are shared across lists. Keep existing Base UI primitives, render API, responsive dialogs, hash route and section-focus behavior.

Preserve persona selection, Zod/domain operations, saved jobs, applications, employer decisions and versioned localStorage. The older standalone prototype is visual evidence only: do not copy its disabled submission into this functional app. Data and authentication remain simulated locally. MatchScore remains red/orange/yellow/green; it is not a hiring probability or a competence assessment.

## Verification

Run npm run check and independently inspect relevant failures. Check homepage search, URL-backed listing filters, full-card navigation, bookmark separation, long descriptions and desktop/mobile layout. Do not claim browser or visual acceptance from source inspection or a successful build. npm run design-system:check checks the preserved legacy kit only; its preview at port 8952 does not represent the current application.

## Candidate contribution journey

The user selected mockups 1B, 2A, 3A, 4A, 5A and 6B. Offer entry explains own/shared/effect; a four-step form collects one project, responsibility boundaries and optional measurements, then shows an editable approval preview. Keep the candidate form focused and centered; never require a numeric improvement when a qualitative result or measurement gap is honest. After submission return directly to My applications with Etap N/6 and a compact project summary. Recruiter and candidate views must display the same approved snapshot; never replace actual candidate data with the prepared Marek example. Candidate application stage progress and the form stepper are separate concepts.

## Recruiter contribution journey

The user selected 1B, 2B, 3A, 4B and 5A. Use the searchable application table with actual attachment badges, a right-edge preview drawer, three numbered source sections, an adjacent assessment panel, then full saved history with compact stage progress. Retain Lucide icons: FileText for attachments/CV, FolderOpen for projects, UserRound for own work, Users for shared work, BarChart3 for effects, Target for the problem, Plus for contextual questions and ClipboardList for the decision. Use existing Base UI dialog focus handling and tabs. On mobile keep the table horizontally scrollable inside its region, make the drawer full width and stack source/assessment/history panels.

Approved candidate snapshots are read-only source material. Keep reviewer references, observations and questions separate and private; stage changes require an explicit save and must use existing allowed transitions. Show an honest absence state for applications without a project, including the legacy prepared example. Never infer authorship, invent measurements or seed new applications into user storage. The new src/app/recruiter-journey.css layer follows the shared Warsztat palette and controls.

## General recruiter process controls

The full application source view also provides a right-column process panel, independent of contribution assessment. Keep stage selection, explicit closure with hiring/rejection, and private interview feedback visible beside the reading sheet. Save feedback separately or atomically with a stage/closure; history retains its snapshot. Allow hiring or rejection immediately after the first conversation, and retain version-1 compatibility. Closed employer decisions expose an explicit reasoned correction/reopening action; feedback stays read-only until reopening, and candidate withdrawal remains protected. Preserve prior events and show the latest cycle after a restart; an unvisited continuation is skipped when hiring directly after the conversation. Context/candidate navigation follows the process panel. Stack panels below source on mobile; never hide process controls with the optional context rail. Retain ClipboardList, MessageSquare, Save, Check and X icons and the shared Warsztat control styling.

## Candidate updates and continuous recruiting

Keep public feedback in a separate labeled composer from the private interview note, including at the first stage and after closure. Public text may be sent alone or atomically with a stage/decision; never copy internal observations or reasons into it. Add unread candidate updates outside the clean hero and to the candidate workspace, with links, current status, message history and explicit acknowledgement. Use Bell/MessageSquare/Send icons with the shared palette and visible focus. Keep process controls usable after each save and next to history; do not force navigation back through the project. Local same-origin tabs synchronize data while retaining separate selected personas. Retire one-time stage-reset startup code so reading the application cannot change its stage.
