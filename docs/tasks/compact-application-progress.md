# Compact application progress and listing label

## Intent

Make the recruiter stage strip smaller. Only the current active step retains the visible secondary label Teraz; remove other repeated step captions. Add a plain Etap N/6 label on the employer candidate list using the same stage/history mapping, retaining closed/withdrawn status text and avoiding a false completed-stage number.

## Verification

Implemented smaller padding, spacing and 26px stage marks; only the current active stage has the visible Teraz caption. Other states retain accessible descriptions. The employer candidate list now displays Etap N/6 beside the existing status. Shared application-stage.ts derives both views from the same existing stage/history state, including closed processes. No storage or transition changes.

Verification: all 40 unit tests and production build/typecheck pass. Existing stage tests now cover the single current caption and shared list label for live and stopped cases. Visual/browser checks remain unverified due to the known unavailable runtime. The full check still encounters baseline repository formatting failures.

Separate review: inspected detail/list integration and responsive geometry; connector positions match smaller stage marks. Candidate list scope is employer-only for the added number; terminal statuses keep their explicit status instead of implying a completed hire.
