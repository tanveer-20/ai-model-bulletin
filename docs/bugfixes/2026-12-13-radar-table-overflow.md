# Bug Record: Radar table scrolls its Actions column out of view at 1280px

- **Date**: 2026-12-13
- **Severity**: Medium
- **Status**: Resolved
- **Impacted Area**: CSS (`App.css` `.telemetry-table`)

---

## 1. Bug Verification

### Problem Statement

On a 1280px-wide desktop window the Radar table's last column header read "A…" and the bookmark buttons were partly hidden behind a horizontal scrollbar.

### Reproduction & Evidence

```
// #/models at 1280px
{ wrap: 945, table: 1007 }   // 62px of overflow inside .telemetry-table-wrapper (overflow-x: auto)
cols: COMPARE 89, MODEL 101, CREATOR 105, SWE-BENCH 103, GPQA DIAMOND 130,
      ARENA ELO 98, SPEED 66, CONTEXT 86, PRICING (IN / OUT) 147, ACTIONS 83
```

- **Expected Behavior**: All ten columns fit the wrapper on a standard desktop width.
- **Actual Behavior**: 62px overflow; the Actions column was cut off unless the user scrolled the table sideways.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

Ten columns with `white-space: nowrap` headers and `14px` side padding on every `th`/`td` (280px of padding in total) exceeded the 945px content width left beside the sidebar.

### Code Trace

- `src/App.css` `.telemetry-table th` / `.telemetry-table td` — `padding: 12px 14px`.

### Why Safeguards Missed It

The wrapper's `overflow-x: auto` hides the overflow instead of breaking the layout, and the SPEED/ACTIONS columns were added after the padding was chosen.

---

## 3. The Fix & Verification

### Solution Architecture

Side padding reduced to `10px` on header and body cells (80px recovered). The wrapper keeps `overflow-x: auto` for narrower windows.

### Modified Files & Key Changes

- `src/App.css`: `.telemetry-table th`, `.telemetry-table td` padding `12px 10px`.

### Self-Healing & Migration

None; style only.

### Verification Results

- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Verified on local dev server at 1280px: `{ wrap: 945, table: 945, scrolls: false }`; Actions column and bookmark buttons fully visible
