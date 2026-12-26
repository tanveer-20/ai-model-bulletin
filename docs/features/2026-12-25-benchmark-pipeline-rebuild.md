# Feature Specification: Benchmark scores that actually reach the page

- **Date**: 2026-12-25
- **Author**: Pair-Programming Session
- **Status**: Built and tested on `benchmark-rebuild`. Not yet live
- **Scope**: Pipeline | Data Sync | Frontend

All counts below were measured on 2026-12-25 against live data: 490 OpenRouter
entries, which the current rules turn into 218 synced releases. Two reviewers
then tried to break the first draft; section 4 lists what they proved and what changed.

---

## 1. Problem Statement

### User Need & Context
The site exists to compare new models, but the live site shows a score for only
34 of 234 releases. Most of that is our own doing:

| Where scores are lost | Evidence |
|---|---|
| **Old 30-release cap.** Until today (`bbacf71`) the nightly job wrote only the 30 newest releases, so Supabase `models` holds 46 synced ones and scores for the rest have nowhere to go. | `external_benchmarks` holds 233 rows. The existing matcher covers 98 of 218 releases. The next nightly run should lift this by itself if all sources respond. |
| **Settings discarded.** If a model was tested at two efforts, both scores are dropped. | 26 metric readings lost, 6 releases left with nothing. |
| **Names not recognised.** Unknown labs (MiMo, Hy, Inkling) and vendor spellings do not match. | A stricter name key covers 23 more releases. |
| **Most of the data is ignored.** Only 2 of about 100 Epoch files are read. | The Epoch Capabilities Index alone covers 95 releases and already includes Claude Opus 5.6. |
| **Fragile fetches.** LMArena needs over 100 paged requests, stops at 10,000 of 11,532 rows, and returned 429. The Epoch download hit the 20 second timeout. | Both failed in one local run. LMArena's single 655 KB parquet file returned every row in one request. |
| **Dead columns.** | MATH-500, MMLU-Pro, HumanEval and speed have zero rows. |

### User Stories & Acceptance Criteria
- [x] At least 110 of the 218 synced releases show a score, and every flagship with a published score does.
- [x] Every score names its source, date and test setting.
- [ ] A score published by a source is live within 24 hours.
- [x] Each release is listed once, whichever layer it came from.
- [x] When a source fails, its last good scores stay and are marked with their age. Nothing is blanked.
- [x] A name the matcher cannot place is reported, never guessed.
- [x] "No score" remains wherever nobody has published one.

### Non-Goals
- Scoring every release. Even with every source found, coverage tops out near 132 to 134 of 218. The rest are small-lab, "pro" and speciality models nobody has tested publicly.
- Running benchmarks ourselves.
- Copying figures by hand from launch posts.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Repair in place.** Fix the `models` table and add aliases. Quick, about 98 to 104 releases, but scores stay baked into releases and the next stale table hides them again.
2. **One commercial feed.** Artificial Analysis's index covers 44 releases here, its GPQA and HLE figures are paid, and its docs send redistribution questions to their team.
3. **Rebuild the middle, keep the ends (selected).** Keep the free sources. Replace matching, storage and joining.

### Sources

| Source | Gives | Releases | Terms |
|---|---|---|---|
| Epoch AI: Capabilities Index | One overall score with a range | 95 | CC BY 4.0 |
| Epoch AI: own runs | GPQA Diamond 82, FrontierMath 76, SimpleQA Verified 72, AIME 87, SWE-bench Verified 14 | see left | CC BY 4.0 |
| LMArena (Hugging Face file) | Human preference, with range and votes | 87 | CC BY 4.0 |
| OpenRouter `benchmarks` field | Artificial Analysis and Design Arena, already matched by id | about +18 | **Reuse terms unclear. Off until confirmed.** |

Epoch files ending `_external` keep their original licences, so they are out of the first version.
Counts exclude variants (see Matching). The index, Arena and GPQA together cover 112 releases; all first-version sources cover 114. All of the first-version sources are free and need no key.

### Design & Architecture
- **Data model.** One reading per row, any number per release:
  `{ model, benchmark, value, low?, high?, setting?, variant?, source, url, measuredAt?, retrievedAt }`.
  The index publishes no measurement date, so it shows the retrieval date, labelled as such. A model's release date is never used as a measurement date.
- **Storage.** CI writes `src/data/benchmarkReadings.json` and commits it, as it already does for the catalogue. No database table, no migration, and git gives history and undo. Loaded as its own chunk.
- **Joining.** The app joins readings *after* the catalogue layers are combined, so a stale row in any layer cannot hide a score. The key is a new `sourceId` (the OpenRouter id) that every release must carry: mapped by hand on the 18 curated entries, kept when a synced copy folds into one, and recovered from `links.openRouter` on Supabase rows, which have no `stableId`.
- **One row per release.** `composeCatalog` folds Supabase rows into curated entries the way it already folds synced ones.
- **Matching.** Build one normalised key per release from its id, dated id, Hugging Face id and name. Accept only an exact key that belongs to one release. A small reviewed alias list covers the rest. No fuzzy matching. Keys are built from every release that can be displayed, not only the last 365 days, so older ones keep their scores.
- **Variants.** Fallback, quantised (GGUF, INT4), instant, pre-release, open-weight and differently dated versions are not the listed model. They are stored with a `variant` label and never used as its headline score. Third-party hosts are named.
- **Settings.** Keep every setting. The list ranks only by the Capabilities Index and Arena. Single benchmarks appear in the sheet and Compare with every setting shown, because the highest effort is not always the best score (Sonnet 5 GPQA: max 80.3, xhigh 90.5) and models are tested at different efforts.
- **"Best".** Same benchmark and setting only, and not when the published ranges overlap. Fable 5.2 (168.6 to 175.9) and GPT-6.3 Astra (170.5 to 179.2) are a tie.
- **Failure.** Checked per source *and* benchmark, because losing the whole index still leaves 84% of Epoch's rows. A failed fetch, a missing file or column, or a drop of over 20% keeps the old readings and flags the run. If three runs in a row agree on the smaller set, it is accepted, so withdrawn scores do go away. An empty result is never accepted.
- **UI.** The main column becomes the Capabilities Index, then Arena. The sheet lists all readings with source and date. A credits line covers CC BY.
- **Retired.** MATH-500, MMLU-Pro, HumanEval and speed columns; `external_benchmarks` after one release.

---

## 3. Implementation & Validation

### Tasks & Milestones
1. [x] **Stop duplicates.** Done 2026-12-26 in `8dcbd2e`. See `docs/bugfixes/2026-12-26-curated-models-listed-twice.md`.
2. [ ] **Re-measure and check the job.** After the 26 December run, 108 of the 235 listed releases have a score. Still to do: read the Actions history (see Open questions).
3. [x] **Readings file and sources.** `scripts/syncScores.ts` writes `src/data/scores.json`: 690 readings for 120 releases.
4. [x] **Matcher.** `src/domain/scores/match.ts`, a reviewed alias list, and `docs/reports/unplaced-scores.json`.
5. [x] **Interface.** Index column with its range, every setting in the sheet, fair comparison in Compare, credits.
6. [x] **Guard rails.** `src/domain/scores/retain.ts`. Retention and coverage checks per source and benchmark. They run in the nightly job, not the pre-commit hook, which would block publishing.
7. [ ] **Clean-up.** Dead columns are gone. Still to do after one release: the old sync (`syncBenchmarks.ts`, `external_benchmarks`), and the seven models that do not exist (needs approval, as it deletes database rows).

### Verification & Testing
- [x] Matcher tests use saved real names, including near misses such as `gpt-5.5`, `gpt-5.5-pro` and `gpt-5.5-instant`.
- [x] Replay test: each benchmark failing in turn changes no other source's readings.
- [x] Scores of eight flagships (over 40 readings) checked against the raw source files, not the web pages.
- [ ] Live site checked after deploy: coverage, credits, desktop and phone.

### What was built differently from the plan
- **Variants are not stored.** Fallback, quantised, instant and differently dated versions go to the unplaced report only. Nothing in the interface would have used them.
- **The file is `scores.json`, bundled with the app** rather than loaded as its own chunk, so scores never pop in late. The first load is 181.8 kB gzipped, up from 170.6 kB, against a budget of 200 kB.
- **Links go to each benchmark's page**, not to single run logs.
- **The key is worked out, not stored:** from `stableId`, a hand-written map for curated releases, or the OpenRouter link (`src/domain/scores/attach.ts`).
- **A lab's own figures stay**, in rows labelled "Reported by", and are never compared with independent ones.

### Result
On the live database response of 26 December, 121 of 235 releases have an independent score, 103 of them an index. Seven more show only "reported" figures, and those are the seven models that do not exist. Unscored releases stay unscored because these sources do not publish a result that can be placed with certainty.

---

## 4. Review: what was proved and changed

Every item was rerun or reproduced before being accepted.

| Finding | Change |
|---|---|
| 18 cases of one model, benchmark and setting with two values, 16 of them caused by merged variants | Variants kept apart. Coverage is still 112 |
| Joining by id misses 11 curated flagships, and Supabase rows carry no `stableId` | Explicit `sourceId` |
| The next nightly run lists 11 models twice | New first milestone |
| A whole benchmark can vanish inside the 80% rule | Checks per benchmark |
| After a real 25% drop the 80% rule never recovers | Accept after three matching runs |
| Highest effort scores below a lower effort in 15 cases | Lists rank by index and Arena only |
| "Best" ignores overlapping ranges | Overlap is a tie |
| The index has no measurement date | Show retrieval date |
| Releases older than 365 days lose scores but stay listed | Match against everything displayed |
| The low count was blamed on early joining | Cause corrected to the 30-release cap |

The two remaining same-setting clashes are repeat rows in the source (Opus 4.6 SWE-bench, Qwen3.8 27B Arena). Rule: newest measurement, then most votes; otherwise show neither.

### Open questions
- The nightly job committed on 23 and 26 December but not on 24 or 25, although it wrote to the database on 25 December. The Actions log needs reading before scores depend on that commit.
- Whether Artificial Analysis and Design Arena scores may be shown publicly.
