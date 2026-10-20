# Feature Specification: Design System Foundations — Dead Code, Type Floor & Reduced Motion

- **Date**: 2026-10-21
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend

---

## 1. Problem Statement

### User Need & Context
The rendered audit found three kinds of avoidable harm in the interface layer:

1. **Dead code in the bundle.** Eight components (`ModelCard`, `ModelDossierModal`, `ComparisonArena`, `WatchlistNotesView`, `CostCalculator`, `FilterToolbar`, `Header`, `LiveTicker`) were imported nowhere. They were a second, stale generation of the interface: they referred to models that no longer exist ("Claude 3.7", "o1/o3-mini"), and they carried their own styles.
2. **Type below the readable floor.** Forty-nine declarations set text at 9.6–11.8px. The smallest labels — the ones carrying the benchmark names inside the telemetry matrix — were the hardest to read on the screens that matter most.
3. **Motion that ignored the reader.** The interface animated unconditionally: a pulsing live dot, a spinning refresh icon, staggered card entrances, and an 0.8s bar fill. A reader who has asked their operating system for less motion still got all of it.

### User Stories & Acceptance Criteria
- [x] As a reader, no text is smaller than 12px.
- [x] As a reader who has asked for reduced motion, the interface stops moving.
- [x] As a maintainer, the bundle carries only code the application actually uses.
- [x] As a maintainer, the stylesheet carries only rules the application actually uses.
- [x] Edge cases handled: a reader with reduced motion still sees the final state of every animation; a reader on a small screen sees the same floor.

### Non-goals
- Moving the 618 inline styles into the stylesheet; that is the next slice.
- Restructuring the model card (the remaining `nested-interactive` finding) and the responsive shell; the slices after this one.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: Delete the dead components and their styles by hand.** Rejected — 25 rules and 8 files is exactly the kind of manual sweep that leaves stragglers.
2. **Option B: Delete only the components, leave the styles.** Rejected — 25 orphaned rules would remain, and nothing would prevent more accumulating.
3. **Option C (Selected): Delete the components, then derive the unused rules from the source and prune them.** A script reads the class names the live source actually uses, walks the stylesheet rule by rule, and removes any rule whose selector mentions *only* classes nothing uses. The visual suite then proves the removal was safe: with the rules pruned, every screenshot is byte-identical.

### Design & Architecture
- **Type floor**: 12px (0.75rem). Forty-nine declarations were raised to it.
- **Reduced motion**: a single `prefers-reduced-motion` block that shortens every animation and transition to nothing, rather than removing the states they produce — the final state of each animation is what the reader needs.
- **Dead-rule pruning**: a rule is removed only when *every* class in its selector is unused, so a state that decorates a live component (`.is-comparing`, `.active`) is never taken with it.

---

## 3. Implementation & Validation

### Tasks & Milestones
- [x] Milestone 1: Delete the eight unused components
- [x] Milestone 2: Derive the unused rules from the live source and prune them
- [x] Milestone 3: Raise the type floor to 12px
- [x] Milestone 4: Honour `prefers-reduced-motion`
- [x] Milestone 5: Regenerate the catalogue snapshot (it had been written before the source labels existed)

### Modified / Created Files
- `src/components/{ModelCard,ModelDossierModal,ComparisonArena,WatchlistNotesView,CostCalculator,FilterToolbar,Header,LiveTicker}.tsx` *(deleted)*: eight unused components, roughly a thousand lines.
- `src/App.css`: 25 orphaned rules removed (2,022 → 1,834 lines; 42.9 kB → 32.5 kB built).
- `src/index.css`: the `prefers-reduced-motion` block.
- `src/components/*.tsx`, `src/App.tsx`: 49 type declarations raised to the 12px floor.
- `src/data/liveSyncedCatalog.json`: regenerated, so the snapshot reads "Live release tracked from OpenRouter."

### Verification & Testing
- [x] Unit tests — 94 passed
- [x] End-to-end — 48 passed
- [x] Accessibility — all 20 axe scans still pass, in both themes; raising the type floor did not introduce a contrast failure
- [x] Typecheck, lint and production build pass
- [x] Proof the pruning was safe — with the orphaned rules removed, every visual snapshot was byte-identical, so nothing that renders was taken with them
- [x] The visual snapshots were then regenerated and reviewed by hand after the type floor

### Follow-ups
- The 618 inline styles are still inline; moving them into the stylesheet is the next slice.
- The model card is still a `div[role=button]` containing buttons (41 `nested-interactive` findings); restructuring it is the slice after that.
- The responsive shell — a desktop rail, the mobile dock overlap, the compare grid on a 390px screen, and safe-area insets — follows.
