# FrontierRadar

A bulletin for the language models that matter to people making model
decisions: what they cost, how fast they are, what they are good at, and —
just as importantly — **which of those figures anybody has actually
published**.

The application is a Vite + React single-page application. It works with no
backend at all: without Supabase configured it runs from its bundled
catalogue, and the live sources it reads are labelled with where their
entries came from.

---

## Getting started

```bash
npm install
npm run dev          # http://localhost:5173
```

That is the whole setup. There is no required configuration; the application
runs offline from its bundled data.

### Environment variables

| Variable | Required | What it does |
|---|---|---|
| `VITE_SUPABASE_URL` | no | The Supabase project the catalogue and articles are read from. |
| `VITE_SUPABASE_ANON_KEY` | no | The anonymous key for that project. |

With neither set, the application runs in **offline mode**: the curated
catalogue, the bundled article library, and a labelled sample in place of any
live source it cannot reach. Copy `.env.example` to `.env` to configure it.

### The database

`supabase-admin.sql` creates the `knowledge_posts` table, enables row-level
security, and grants write access only to accounts whose
`app_metadata.role` is `admin`. See
[ADR 0003](docs/adr/0003-role-based-admin.md) for the reasoning and for the
one-line SQL that promotes an account.

---

## How the application is put together

```
src/
  domain/        The rules. Pure, tested, no React.
    catalog/       Which release wins when it appears in more than one layer
    compare/       The rows of the showdown, and which cell wins
    feed/          The byline rules, the freshness vocabulary, the curriculum
    ingest/        One implementation of reading a source
  services/      The parts that talk to the outside world
  components/    The interface
  data/          The bundled catalogue and article library
  styles/        The token layer and the utility classes
```

The rule the codebase follows: **the rules live in `src/domain/`**. Filtering,
sorting, comparison rows, bylines and freshness are pure functions with
tests, and the components render what those functions decide. A rule that
lives inside a component cannot be tested without rendering it.

### The catalogue

Three layers, merged per release in a documented precedence — a reader's own
entry, then the synced catalogue, then the curated entry. The merge is
`src/domain/catalog/compose.ts`; see
[ADR 0001](docs/adr/0001-catalog-layers-and-precedence.md).

### Where the numbers come from

Every figure in the interface is a *reading*: a value, the form of the
benchmark it belongs to, who published it, when it was read and where to
check it. Hover any number and it says so — "SWE-bench Verified · Source:
Anthropic · Read 2026-10-21 · https://…".

**A measurement nobody published is shown as a dash, never as a zero or an
estimate** — see
[ADR 0002](docs/adr/0002-unpublished-numbers-are-unknown.md). A curated figure
with no source behind it is not shown at all, so the catalogue cannot drift
away from its sources without it being noticed.

The curated catalogue was checked against primary sources in October 2026;
the findings, the sources, and the corrections that followed are in
[docs/research/2026-10-21-benchmark-verification.md](docs/research/2026-10-21-benchmark-verification.md).
Seven releases that were never released under the names the catalogue gave
them were removed, and every unverifiable figure became a dash.

---

## Working on it

The gate before a change is committed:

```bash
npm run typecheck     # tsc -b over the app, the tests and the scripts
npm run lint          # oxlint
npm run test          # vitest
npm run build         # tsc -b && vite build
npm run e2e           # playwright
npm run bundle:budget # the initial payload must stay under 200 kB gzipped
```

`npm run e2e` needs a dev server; it starts one if there is not one already.
To check the production build instead of the dev server, build it, run
`npm run preview`, and set `E2E_BASE_URL=http://localhost:4173`.

A pre-commit hook runs the type checker and the linter on staged files.

### Things that will bite you

- **The article library is the largest thing the application ships.** It is
  fetched when the Feed is opened, not with the first paint. Keep it that way.
- **`content-visibility: auto` on the feed articles** means the styles of
  off-screen articles are not recalculated until they are scrolled into view.
  An accessibility scan that reads computed styles of the whole page will see
  stale values; the accessibility suite sets the theme before the page loads
  for that reason.
- **The visual baselines are platform-specific** (Playwright suffixes them
  with the platform) and they are skipped in CI. Regenerate them locally with
  `npm run e2e:update` after an intentional visual change.
- **The clock is pinned in the visual suite.** The header shows the time of
  the last sync, which changes every minute; the suite fixes the clock rather
  than masking the value, because a mask is painted over the element's own
  box and the text after it moves.

---

## The documentation

| Where | What |
|---|---|
| [GLOSSARY.md](GLOSSARY.md) | The vocabulary the code uses, and what to call it instead |
| [docs/adr/](docs/adr/README.md) | The decisions that were made, and why |
| [docs/features/](docs/features/) | What was built in each phase, and how it was verified |
| [docs/research/](docs/research/) | The source-by-source verification of the catalogue |
| [docs/bugfixes/](docs/bugfixes/) | Defects, their cause, and their fix |
| [docs/GUIDELINES.md](docs/GUIDELINES.md) | The documentation protocol this repository follows |

`AGENTS.md` holds the rules for anyone — human or agent — changing this
codebase: documentation first, then the change, then the gate.
