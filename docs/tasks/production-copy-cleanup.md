# Production copy cleanup

## Intent and acceptance

Create a new branch from main, remove user-visible prototype/demo/fictional-data labels and remove the measurement-basis field throughout the project submission and reading journey. Keep product terminology about prototyping work, existing declaration/verification semantics, local-storage privacy facts and engineering/source provenance intact. Do not invent verification or rewrite unrelated user-authored material.

- Clean homepage/listing, profile picker, application notices, recruiter/candidate materials, settings/privacy and authored employer/Anna copy.
- Remove measurement basis from form, preview, candidate/recruiter reading and reference details. Numeric entries must no longer require a hidden text field. Retain the legacy property for version-1 compatibility.
- Existing saves receive exact authored-copy replacements, preserving stages, IDs, private feedback, reviews, custom text and other records. Reads do not write storage.
- CV attachments use new v2 files with only the teaching notice removed. V1 originals stay byte-identical in the engineering archive, outside public assets. All other selectable text and embedded layout/fonts are preserved; both PDF pages are rendered and visually inspected. Custom CV text remains untouched.
- Test production copy and old-save recovery, field removal and submission, desktop/mobile flows and full verification. Follow the established PR → successful checks → merge → production verification workflow.

## Results

- Full verification passed locally: **85 unit tests and 68 browser tests passed; 1 configured-analytics test skipped** in the offline test build. Formatting, immutable design reference, lint, types, baseline evidence validation and build passed. Used installed Edge with process-only analytics host overrides. Log: ../.tools/production-copy-verified-check.log.
- Production-copy checks cover public routes, settings, employer/candidate records at 1280/390px and metadata; numeric results submit with no measurement-basis input or hidden validation requirement. Earlier audit runs found the leftover listing badge and the old CV-version regex; both were corrected before the successful gate.
- Both CV v2 pages were rendered with Poppler and inspected. Pypdf confirmed all selectable text is identical except the removed teaching notice; teaching Subject metadata is cleared. V1 archive Git blob hashes match the original public files. Existing snapshot/custom-CV tests validate v2 download bytes and custom text fallbacks. Provenance READMEs moved to docs/assets so they are not public assets.
- Separate review checked exact authored-copy matching, preservation of custom text/stages/private notes, compatibility of old measurement data, stable reference IDs and cleanup of remaining user-facing labels. Informational privacy/local-storage facts and candidate declaration semantics remain truthful. Historical evidence and immutable design kit are unchanged.
- Release follows the established PR/check/merge flow; PR and production verification results are recorded in the chat and GitHub. Local checks alone do not claim a deployed result.
