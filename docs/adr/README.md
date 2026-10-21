# Architecture decision records

Decisions that were made, and why. One file per decision, numbered in the
order they were taken. The format is deliberately short: the value is in
recording *that* a decision was made and *why*, not in filling out sections.

| # | Decision | Status |
|---|---|---|
| [0001](0001-catalog-layers-and-precedence.md) | The catalogue has two layers, and a reader's own entry outranks both | accepted |
| [0002](0002-unpublished-numbers-are-unknown.md) | An unpublished number is shown as a dash, never as a zero or a guess | accepted |
| [0003](0003-role-based-admin.md) | Administrator is a role in the account's metadata, not the fact of a session | accepted |
| [0004](0004-hash-routing.md) | Routing is a hash route, hand-rolled | accepted |
| [0005](0005-bundle-budget.md) | The initial payload has a budget of 200 kB gzipped | accepted |
| [0006](0006-who-writes-the-catalogue.md) | The catalogue is written by the browser, and that is still an open question | **open** |

The vocabulary these decisions use is in [GLOSSARY.md](../../GLOSSARY.md).
The phase records — what was built, in what order, and how it was verified —
are in [docs/features](../features).
