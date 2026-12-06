# Validation evidence

Run `node --test` with Node.js 24. Scheduling tests use a fixed December 4, 2026 date for due-status assertions.

| ID | Scenario | Expected and observed result |
|---|---|---|
| T1 | Parse the artifact and inspect public fixtures | Script parses. Fixture identifiers and source checks pass. |
| T2 | Log a dated service for the overdue air handler | October 31 becomes January 3, exactly 30 days after the service date. Status becomes `DUE SOON`. |
| T3 | Evaluate a fixed date and an asset without a valid schedule | The scale uses the fixed date. The standby fan shows `NO DATA`. |
| T4 | Compare calendar and runtime inputs | The earlier runtime forecast wins. Missing hours fall back to calendar and exceeded hours mark the task overdue. |
| T5 | Export CSV containing punctuation and a line break | Fields are correctly delimited and internal quotes are doubled. |
| T6 | Run the published maintenance workflow in a browser | The service advances the air handler’s deadline and survives reload. Missing schedule data is displayed and invalid warning windows are rejected. |
| T7 | Check expanded sample history | All linked service and issue records reference fixture assets. The dataset contains open and closed issues and contractor follow-ups. |
| T8 | Upgrade an existing browser demo | Adds the sample history once, preserves edits and warning windows, and leaves a linked-file snapshot intact. |
| T9 | Classify held-out email and drive examples | Distinguishes requests, completed service, schedules, and unrelated text using the narrative. Unfamiliar text can be flagged as uncertain. |
| T10 | Validate the source evidence | Extracts explicitly labeled fields, rejects an unknown or conflicting asset, and rejects invalid or conflicting dates. |
| T11 | Identify re-imported copies of source text | Identical text has the same SHA-256 fingerprint independent of line endings. Distinct example texts receive different fingerprints. |
| T12 | Run the browser intake workflow with separate fictional exports | The `TL-220` request appears under Issues and the `AC-110` report under Service Log. The `EL-320` inspection reminder uses the imported December 16 date. The approvals and evidence survive reload. Re-imported request text shows Approved without a second approval action. |
| T13 | Find service records by asset and report | Asset IDs and names, manually entered report names, intake filenames, and filenames from linked documents match. Mixed asset/report terms work in either order. Historical entries without report metadata remain searchable. |

T1-T5, T7-T11, and T13 are automated. T6 and T12 are manual browser walkthroughs and can be repeated with the README procedure. For T12, the live site also showed that the built-in unrelated email and incomplete request had no approval controls. Live dates and statuses reflect the current browser date. The held-out cases use fictional data. Production classification accuracy, shared-file concurrency, and workplace outcomes were outside the validation.
