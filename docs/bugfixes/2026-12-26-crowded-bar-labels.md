# Bug Record: Labels touching the edges of their tab

- **Date**: 2026-12-26
- **Severity**: Low
- **Status**: Resolved
- **Impacted Area**: CSS (navigation bar, sort bar on phones)

## 1. Bug Verification
Reported from the live site: with releases staged, "Compare" and its count filled the whole tab.

A check of nine views at eight widths (360 to 1920) measured the gap between each label and the edge of its button:

| Where | Gap before |
|---|---|
| Compare tab with a count, every width from 768 | 1.7 px |
| Sort by "Context", 390 px phone | 0 px |
| Sort by "Newest", 390 px phone | 0.7 px |

It also found "Check for new ones" was only 25 px tall to a finger. It found no page that scrolls sideways and no clipped text.

- **Expected Behavior**: Every label has clear space on both sides.
- **Actual Behavior**: Labels with an extra mark touched the highlight's edges.

## 2. Root Cause Analysis ("Why It's Happening")
`.segments-track` in `src/index.css` gives every choice an equal width, so the sliding highlight can move by whole steps. A choice that grows (a count, or a sort arrow) gets no extra room. The compact sort arrow applied only up to 360 px wide.

The visual baselines included the crowded tab, so they recorded the fault as correct.

## 3. The Fix & Verification
The extra marks no longer need width:
- `src/index.css`: from 761 px, the count takes the Compare icon's place. Phones keep the corner badge.
- `src/components/ModelsPage.css`: up to 480 px, the sort arrow sits under its label. The link has a taller touch area.

`tests/e2e/smoke.spec.ts` now measures the space around every label in both bars, on desktop and phone sizes. No stored data is involved.
