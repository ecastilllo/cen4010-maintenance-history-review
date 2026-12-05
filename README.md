# R&D Maintenance Tracker

CEN 4010 final project based on Eduardo Castillo's existing Claude artifact. It brings preventive maintenance schedules, service history, issue follow-up, and contractor records into one browser interface. This release includes fictional records for a training facility.

The sample history spans February-November 2026 and includes 12 facility assets, 5 pilot maintenance tasks, 39 service events, 10 issues, 8 contractor visits, and 6 contacts.

[Open the running tracker](https://ecastilllo.github.io/cen4010-maintenance-history-review/) � [Source repository](https://github.com/ecastilllo/cen4010-maintenance-history-review)

## Run locally

Download the source or clone the repository and open `index.html` in a browser. The tracker has no build step, service, package installation, or API key. Chrome or Edge is recommended for the linked JSON file and backup-folder controls. The hosted version is the easiest way to use a stable browser origin for IndexedDB.

```sh
git clone https://github.com/ecastilllo/cen4010-maintenance-history-review.git
cd cen4010-maintenance-history-review
```

## Demonstrate the maintenance workflow

1. From **Dashboard**, find **Training Air Handler** (`AH-101`) under **Next 15 due**. The initial fictional record uses a 30-day interval and has an overdue status. Open **Equipment**, expand **Building Utilities / HVAC**, and find the same asset under **Needs attention**.
2. Select **Log service**, enter the completed work, and save. The tracker records the service date and moves the next date to 30 days after the latest recorded service. Open the equipment record or **Service Log** to see the result. Refresh to verify the record stays available in the same browser.
3. Find **Standby Exhaust Fan** (`FN-401`) in **Equipment** to show **NO DATA** when scheduling inputs are missing. Open **Pilot Machines** to see a runtime-based task and the selected due-date basis.
4. In **Settings & Export**, enter an upcoming warning window smaller than the due-soon window. The settings form rejects it. Restore the defaults of 30 and 60 days afterward.
5. Optional for the walkthrough. Open **Issues** and review the fictional open air-handler issue. Use the closure form to enter a fix and date before marking it closed.

## Architecture and implementation

`index.html` contains the original artifact's interface, scheduling rules, storage adapter, and an embedded fictional JSON dataset. Forms update collections of equipment, pilot maintenance tasks, service events, issues, visits, or contacts. Scheduling uses the last service date, fixed dates, or projected runtime. The dashboard and calendar display computed status; the maintenance user remains responsible for recording or confirming completed work.

The browser loads its cached dataset first, then falls back to the embedded fixtures. IndexedDB saves edits locally. Existing browser-only demo sessions receive the expanded sample history once, preserving original records and settings. A user-authorized JSON file or backup folder provides optional export or file-backed storage. A linked file can replace browser state according to the artifact's reconciliation rules. Use fictional data and backups with the public demo.

Claude assisted the original design and implementation. Codex traced the existing workflows, produced the redacted edition, and added assignment validation and documentation. The running tracker uses deterministic scheduling logic. It has no runtime model service or account requirement.

## Test and limitations

Run `node --test tracker.test.mjs` with Node.js 24. The suite checks fixture redaction and references, date and runtime precedence, missing data, CSV formatting, and one-time fixture expansion. See [validation evidence](VALIDATION.md) for expected outcomes and observed results. Scheduled dates depend on the browser's current date. The demo does not simulate multiple users writing to the same external file. Browser permissions and file API support vary. A due status is a planning aid and does not attest that work was completed.
