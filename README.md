# Maintenance History Review

A CEN 4010 prototype based on the equipment and issue-history workflow in an existing R&D maintenance tracker. A maintenance reviewer enters a symptom for one asset, sees ranked historical incidents and their recorded findings, and decides whether a candidate is relevant.

## Setup and run

Install Node.js 24 and open a terminal in this directory. The prototype uses built-in Node modules and needs no package installation, API key, or environment configuration.

```sh
node build.mjs
```

Open `demo.html` in a browser. The build produces a self-contained file that works offline.

## Demonstration

| Equipment | Symptom | Observed outcome to look for |
|---|---|---|
| Air Handler A | Intermittent airflow and a rattling noise | `ISS-101` appears first with its date, matching terms, and recorded finding. Select **Mark relevant**, then **Dismiss** to see the review state change. |
| Air Handler A | Airflow | The app reports that the evidence is weak and prompts for details or maintenance-lead review. |
| Exhaust Fan | Intermittent airflow | The app reports that the asset has no incident history and requests maintenance-lead review. |
| Air Handler A | and the | The app asks for descriptive symptom words. |

## Architecture and data

The browser passes the equipment ID and symptom to an in-memory search module. The module weights symptom terms using term frequency-inverse document frequency (TF-IDF), filters to the selected asset, ranks candidates by cosine similarity, and returns at most three records. A candidate needs at least two shared terms and a similarity score of 0.25. The result exposes the historical record ID and shared terms for review. The criteria are prototype defaults tested with the included examples.

`history.mjs` contains fictional equipment and incidents. Review decisions apply to the current screen and reset with a new input or a reload. The search executes in the browser. Keep real maintenance data, backups, credentials, and internal links out of this project.

## Tests

```sh
node --test
```

The tests cover candidate ranking, source traceability, equipment isolation, weak or absent history, invalid input, and review authority. The built-demo test runs the bundled interface script against a simulated DOM. Use the demonstration table for browser checks.

## Scope and limitations

The demo focuses on incident retrieval and review. TF-IDF relies on shared words, so paraphrasing and a small history can produce missed matches. The example cases establish behavior on fictional data. Operations testing would be needed to measure match quality or time savings. Historical actions appear as source evidence. A maintenance lead remains responsible for diagnosis and work decisions.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for fixture, review, and validation guidance. The source is available under the [MIT License](LICENSE).
