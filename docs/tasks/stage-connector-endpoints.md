# Stage connector endpoints

The user observed lines entering the numbered circles. Replace center-to-center incoming connectors with outgoing edge-to-edge segments. Use one shared 26px circle-size variable for the mark and both connector endpoints. On narrow screens the outgoing vertical segment starts at the circle bottom and ends at the next row/circle top, allowing label-dependent row heights. Last step has no outgoing connector; color still follows the reached status of the destination step.

Verification: reviewed desktop and mobile connector geometry in source; changed CSS passes Prettier. The full check still stops at 129 existing formatting failures. Separate review confirmed the final step has no outgoing segment and connector color follows the next step. Visual/browser verification remains unavailable due to the known runtime issue. Behavior register reviewed; this is a geometry correction with no product behavior change.
