# R&D Maintenance Tracker

CEN 4010 final project for turning maintenance emails and shared-drive records into reviewable tracker updates. It builds on Eduardo Castillo’s existing Claude artifact, which brings schedules, service history, issue follow-up, and contractor records into one browser interface. This release includes fictional records for a training facility.

The sample history spans February–November 2026 and includes 12 facility assets, 5 pilot maintenance tasks, 39 service events, 10 issues, 8 contractor visits, and 6 contacts.

[Open AI Intake](https://ecastilllo.github.io/cen4010-maintenance-history-review/#intake) · [Source repository](https://github.com/ecastilllo/cen4010-maintenance-history-review)

## Run locally

Download or clone the repository, keep `intake.js` alongside `index.html`, and open `index.html` in a current browser. The tracker has no build step, service, package installation, or API key. The hosted HTTPS version is recommended for local storage, file hashing, and browser permissions. Chrome or Edge supports the optional linked JSON and backup-folder controls.

```sh
git clone https://github.com/ecastilllo/cen4010-maintenance-history-review.git
cd cen4010-maintenance-history-review
```

## Demonstrate AI intake

1. Open **AI Intake → Scan sample sources**. The five sources include a maintenance request, completed service, a scheduled inspection, an unrelated email, and a request missing an asset ID.
2. Review the `AH-101` email and approve the maintenance request. It creates an open record in **Issues**. Approve the `CW-420` service report and check the entry in **Service Log**.
3. Compare the `PS-410` schedule date with its current deadline and approve it. The new date appears in **Due reminders** and the **Calendar**. The reminder is an in-app view based on the configured warning window.
4. Show how an unrelated email and an incomplete request are held out of the tracker. Reload and rescan the sample sources to show existing approvals and retained source evidence.

You can also choose up to ten local `.txt` or plain-text `.eml` exports, each at most 64 KB. Include one `Asset:` line with the tracker ID, one date line (`Reported date:`, `Service date:`, or `Due date:`) in `YYYY-MM-DD` format, and a `Summary:` or `Work performed:` line. Give the classifier enough narrative to distinguish a request, a completed service, or an upcoming inspection. Files remain in the browser. The demo does not connect to an inbox, crawl a shared drive, or send reminders externally.

## Demonstrate the maintenance workflow

In **Service Log**, use **Search service records** to find a service by asset ID, asset name, report title, or filename. After approving the sample cooling-loop service, try `CW-420`, `cooling-loop-service.txt`, or `CW-420 cooling loop`. Words can be combined in any order. Search also covers the work description, vendor, and notes and respects the selected filters. Manual entries can have an optional report name. For existing entries with a documentation link, the tracker also searches its filename.

1. From **Dashboard**, find **Training Air Handler** (`AH-101`) under **Next 15 due**. The initial fictional record uses a 30-day interval and has an overdue status. Open **Equipment**, expand **Building Utilities / HVAC**, and find the same asset under **Needs attention**.
2. Select **Log service**, enter the completed work, and save. The tracker records the service date and moves the next date to 30 days after the latest recorded service. Open the equipment record or **Service Log** to see the result. Refresh to verify the record stays available in the same browser.
3. Find **Standby Exhaust Fan** (`FN-401`) in **Equipment** to show **NO DATA** when scheduling inputs are missing. Open **Pilot Machines** to see a runtime-based task and the selected due-date basis.
4. In **Settings & Export**, enter an upcoming warning window smaller than the due-soon window. The settings form rejects it. Restore the defaults of 30 and 60 days afterward.
5. Optional for the walkthrough. Open **Issues** and review the fictional open air-handler issue. Use the closure form to enter a fix and date before marking it closed.

## Architecture and implementation

`index.html` contains the original tracker interface, scheduling rules, storage adapter, and fictional fixtures. `intake.js` fits a Naive Bayes text classifier on 24 fictional examples, then classifies incoming text in the browser. The classifier reads narrative text. Separate field rules check the cited asset ID, source date, and summary for an approvable record. A reviewer explicitly commits the proposed change. Approved records keep a source fingerprint and evidence excerpts. Scheduling uses the last service date, fixed dates, or projected runtime.

The browser loads its cached dataset first, then falls back to the embedded fixtures. IndexedDB saves edits locally. Existing browser-only demo sessions receive the expanded sample history once, preserving original records and settings. A user-authorized JSON file or backup folder provides optional export or file-backed storage. A linked file can replace browser state according to the artifact's reconciliation rules. Use fictional data and backups with the public demo.

Claude assisted the original design and implementation. Codex traced the tracker and implemented the intake classifier, review workflow, tests, and documentation. The model is small and intended for the sample vocabulary. Company-wide use would require authorized read access, source parsing, identity and access controls, and a representative evaluation dataset.

## Test and limitations

Run `node --test` with Node.js 24. See [validation evidence](VALIDATION.md) for expected outcomes and observed results. The held-out examples verify the demonstration vocabulary. They do not establish classification accuracy for workplace data. Scheduled dates depend on the browser’s current date. Shared-file concurrency and external notifications are outside this release.
