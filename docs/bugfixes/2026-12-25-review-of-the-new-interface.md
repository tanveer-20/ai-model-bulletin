# Bug Fix: what a review of the new interface proved

- **Status**: Fixed
- **Date**: 2026-12-25
- **Affected Component/Service**: catalogue ingest, routing, release sheet, Compare, Feed, backups

## 1. Bug Verification

Four reviewers drove real Chrome over every page at up to four sizes, in light
and dark, on `ee86591` plus the uncommitted interface work. The defects that
mattered:

| Expected | Actual |
|---|---|
| A price is free only when it is | Lyria ($0.04 to $0.10 a request), Jev Router and Switchyard (varying), GLM 5.3 ($0.45 in) read "Free" |
| Releases of the past year are listed | About 60 from labs outside the registry were dropped after 30 days |
| A release has one row | Grok 4.5, Grok 4.6 and Kimi K3 had two |
| "gpt 5.6" finds GPT-5.6 | No results, while "transformer" matched 172 |
| "Best" compares like with like | GPQA at max effort beat GPQA at xhigh; 1M beat 1M |
| Closing a release returns to its page | It could leave the app, or go back twice on a double press |
| A bad link shows the app | `#/models/%` left a blank page |
| Restoring a backup is safe | A release with no categories blanked the app; an empty file erased everything |
| "Check now" is truthful | Offline it said "Catalog verified" |

## 2. Root Cause Analysis

- `classify` read only the two token prices and turned negatives into zero.
- `isNoteworthy` judged each endpoint alone and gave unknown labs 30 days.
- `composeCatalog` matched curated releases by exact name.
- `matchesQuery` searched the text a sync pads required fields with.
- `buildCells` compared raw numbers without their published setting.
- `useRoute` kept "came from here" in one flag for the whole session.
- `sanitizeUserData` accepted entries the pages cannot read.
- `runDailySync` returned a failure as an ordinary empty result.
- `.row::before` painted over the unpositioned name.

## 3. The Fix

- Any other fee or a negative price means "No price". A release is admitted if any
  endpoint is, and its paid endpoint is the one listed. Every lab gets the year.
- Curated and synced copies also match by slug.
- Each history entry records the page a release was opened over, so Back, Forward,
  reload and Close agree.
- Backups are completed on the way in, and refused when they hold nothing.
- Also: focus after a removal, toasts above dialogs, dark field edges, year chart
  months, the 820px and 320px layouts, dragging the sheet by its handle.
- **Self-healing**: cached catalogues lose routers on read and gain anything the
  bundled snapshot has that they lack. Saved articles follow their article's id.
- **Verification**: regression tests beside each module, then build, lint and the
  end-to-end suite.

## Not fixed here

- New readers start with five saved releases and three notes they did not write
  (`DEFAULT_DATA` in `src/services/storage.ts`).
- Where a curated price and OpenRouter's differ, the curated one is shown.
