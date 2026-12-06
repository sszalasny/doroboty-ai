# Recruiter drawer position in production

## Intent and acceptance criteria

Fix the recruiter application preview that opens partly above the viewport on the
Vercel build in Microsoft Edge, while preserving the existing right-edge drawer.
Work locally on `feat/local-improvements`; do not commit, push or deploy.

- Reproduce against the production build and compare computed position in Edge.
- Keep the drawer within the viewport on desktop and mobile, including short
  windows, with its heading, close control and footer visible.
- Keep long content scrollable inside the body, CV preview usable and Escape
  returning focus to the trigger.
- Run the repository quality checks and record actual results.

## Investigation

The shared DialogContent centers normal dialogs with Tailwind translation utility
variables. The recruiter drawer overrides `translate: none` in its unlayered CSS.
The optimized build rewrites the adjacent transform/translate resets into
`transform: translate(0)`, leaving Tailwind's individual translate active. Check
computed style and geometry before choosing the repair.

Reproduced in Edge at 1790 × 863 on both local production preview and the public
deployment: the drawer's top is -431.5px and its computed translate is -50% -50%.
Its layout top remains 0px, confirming an extra translation rather than scroll
position or different stored application data. Reset both Tailwind translation
variables on the drawer, matching the existing filter-dialog strategy.

## Behavior register

Reviewed FEATURES.md for the existing recruiter drawer contract; this repair
restores its specified position without changing product behavior, routes, roles
or application data. No register update is needed.

## Review and evidence

The new geometry assertions failed before the repair at all three tested widths
(1790, 1280 and 390px). The desktop top was -360px in a 720px viewport; the mobile
left was -195px. After the repair the same scenarios pass, including the heading,
close button, footer link, CV preview and Escape/focus return.

A separate Edge inspection of the rebuilt production artifact at 1790 × 863
measured x=1070, y=0, width=720, height=863, and translate=0px. Before/after
screenshots in ignored artifacts were visually inspected. The panel is attached
to the right edge with the complete heading and footer visible.

Reviewed the final source diff separately: the reset is scoped to the recruiter
drawer and uses the same translation-variable strategy as the existing filter
dialog. Default centered dialogs are unaffected. The fix is retained by the
production optimizer, confirmed in the browser rather than inferred from CSS.

## Validation results

The full repository check sequence passed using Node.js 24 and the installed
Microsoft Edge: formatting, archived kit integrity and six renderer tests, ESLint,
TypeScript, 73 unit tests, baseline verification, production build and 56 browser
tests. As in the previous local run, the runner waited on its preview-server
shutdown after all scenarios passed. Stopping only the verified Vite test process
released teardown; the command exited 0 with `56 passed`. No browsers were installed.
Because npm is absent from PATH in this environment, package-script steps were run
through their installed Node entry points in the same order.

Build warnings about dependency annotations and bundle size are unchanged and
nonfatal. The final change is local and uncommitted; nothing was pushed or deployed.

## Publication scope update

The user subsequently authorized a pull request targeting main, together with the
recruiter progress fix. The original local-only restriction describes the repair
stage; committing, pushing and opening the reviewed PR are now in scope.
