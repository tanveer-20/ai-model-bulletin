# Bug Record: A Regex Assumption Swallowed 221 Lines of Live CSS

- **Date**: 2026-10-22
- **Severity**: High (visible on every deployed screen)
- **Status**: Resolved
- **Impacted Area**: `src/App.css`

---

## 1. Bug Verification

### Problem Statement
The deployed radar's model table — the app's default view — rendered with
zero styling: no cell padding, no row separators, no header emphasis.
Creator text collided straight into the next column ("Open Community262k"),
fresh-batch rows looked like duplicated lines, and nothing read as a table.

The user reported it with a screenshot of the live deployment.

### Reproduction & Evidence
- `git log -S "telemetry-table" -- src/App.css` showed the table's styles
  were introduced in the original design-system commit (`2d7b6ae`) and last
  *touched* by `22ce102` — the final-sweep commit, which was only supposed
  to delete two dead `.card-inspect-link` blocks.
- `git show 22ce102 -- src/App.css` confirmed the sweep commit deleted an
  entire contiguous span: `.telemetry-table-wrapper`, `.telemetry-table`,
  its `th`/`td`/hover rules, the floating compare tray, the leader badge,
  the sync toast banner, the settings toggle switch, the toggle slider and
  the page loader — everything between the dead block and `.page-loading-dot`.
- The e2e suite reported green because `--update-snapshots` had regenerated
  the table baselines to the broken state, and the post-run review read only
  two non-table surfaces.

- **Expected Behavior**: removing two dead style blocks removes two style
  blocks.
- **Actual Behavior**: a regex deletion removed roughly 221 lines of live
  styles, and the broken result was baked into the visual baselines.

---

## 2. Root Cause Analysis ("Why It's Happening")

The dead blocks were removed with a hand-written regex whose end anchor was
`}\n` — a closing brace immediately followed by `\n`. The working tree is
CRLF (`core.autocrlf=true`), so every real block ends `}\r\n`, which the
pattern never matches. A non-greedy scan therefore skipped past the
intended block and kept scanning until it found a closing brace followed
*only* by `\n` — the first block that earlier node-script edits had rewritten
with LF line endings — roughly 200 lines past the target.

Two mistakes then compounded it:

1. The follow-up check greps searched only for `card-inspect-link`, so both
   dead selectors being *gone* read as success while the collateral deletion
   was silent.
2. The baseline review was spot-checked (two images) instead of read fully,
   so the styled-table regression never met a human eye before push.

---

## 3. The Fix

- The deleted span was restored byte-exact from `3d14461:src/App.css`
  (the last commit before the sweep), spanning from `.card-inspect-link {`
  to `.page-loading-dot {`, re-inserted ahead of the surviving
  `.page-loading-dot` rule.
- Inside the restored span, the two intentionally-dead blocks
  (`.card-inspect-link` and `:hover`) were removed precisely, so the sweep's
  original intent is kept and nothing else.
- Every regenerated visual baseline was then reviewed image-by-image
  (eleven changed files), not spot-checked.
- **Self-healing**: none needed beyond redeploy — the styles are bundled,
  so the next Vercel build restores the rendered table with no user action.

### Changed Files
- `src/App.css` — the restored block (+221 lines net vs the broken commit).

### Why this can't recur the same way
The verification standard now requires the full baseline review after every
visual change, and shell edits on this repo's CSS go through the edit tool
(anchor matching on real bytes) rather than hand-built regexes with
line-ending assumptions.
