# PostHog browser analytics

## Intent and acceptance criteria

Add the PostHog browser SDK to the existing GitHub application.

- Initialize once outside React, only with a configured public project key and host.
- Capture the initial page and hash route navigation, plus masked browser interactions.
- Never send form text, element text/attributes, search terms or scenario records.
- Disable session replay, automatic error collection and person profiles.
- Keep the application usable without configuration or when analytics fails.
- Document Vite/Vercel configuration, update the behavior register and privacy copy.
- Run the repository verification gate and perform a separate review pass.

## Source baseline

The local HEAD is f0f2dbb129fa5208a7771b6cba8b7d24effad5b0. Its tree
fb27e1ef1c7b20098c2171201608d67383291db4 matches the GitHub default branch
merge commit 698dff8f9acdb7569ccce02f03f8d87ed9f51bc1 observed on 2026-12-06.

## Validation and review

The owner's public EU project key and host are configured in ignored .env.local
and in Vercel production/preview/development variables. The SDK is loaded in a
separate asynchronous chunk only when configured. The participant package includes
the empty .env.example, never .env.local.

Separate review applied the React best-practices checklist: initialization is
outside React/StrictMode, there are no new component effects or rerenders, loading
does not block rendering, and hot-reload cleanup removes the route listener.
Masked autocapture does not receive application state; URL sanitization also
covers nested initial/session URL properties. The page-memory identity deliberately
does not support cross-reload visitor retention. Privacy copy/register are updated.

Executed checks:

- TypeScript and ESLint pass; 4 analytics unit tests pass.
- Configured production build passes. A separate Edge browser test intercepts the
  real SDK requests and verifies initial/hash pageviews, click autocapture and
  absence of private search, button text and attribute markers. It passes.
- The browser fixture supplies a normal user agent and disables navigator.webdriver
  only in the test, because PostHog excludes automated browsers. Its mocked remote
  configuration explicitly enables autocapture and its decoder reads SDK batch envelopes.
- CI runs that same configured-build test with a dummy public key and intercepted
  requests, independently of the unconfigured full regression suite.
- Final `npm run check` passed: formatting, reference checks, lint, types,
  77 unit tests across 15 files, baseline packet, static build and 56 Edge browser
  journeys. The configured-only analytics test is skipped by this unconfigured
  regression build and was separately executed successfully above.
- Participant source packaging and pristine manifest verification passed.

The first sandboxed regression run reported 56 browser tests passed but hung while
stopping its preview server. Its own processes were terminated; the final gate
completed with process cleanup permitted. No production deployment or real PostHog
ingestion has been asserted from intercepted requests.
