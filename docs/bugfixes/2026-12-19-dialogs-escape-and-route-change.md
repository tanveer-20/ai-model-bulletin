# Bug Fix: Dialogs ignore Escape and outlive the route; pages open mid-scroll

- **Date**: 2026-12-19
- **Scope**: Frontend

---

## 1. Bug Verification

Found during the interface audit
([2026-12-19-interface-overhaul](../features/2026-12-19-interface-overhaul.md)),
in the browser at 1211 × 908 and 375 × 812.

| Step | Expected | Actual |
|---|---|---|
| Open *Add custom model*, press Escape | The dialog closes | It stays open |
| Open *Add custom model*, go to `#/models/gpt-5-6-sol` | The dialog closes | It stays open over the new page |
| Scroll the Radar, open a release | The release opens at the top | It opens at the Radar's scroll offset |

The two dialogs also had no `role="dialog"`, no accessible name and an
unlabelled icon-only close button.

## 2. Root Cause Analysis

- `AddCustomModelModal.tsx` and `ExportImportModal.tsx` each drew their own
  overlay. Neither listened for Escape, and neither declared itself a dialog.
  Only `CommandPalette.tsx` handled Escape, in its own code.
- `App.tsx` held the dialogs' open flags and never reset them on navigation.
- `App.tsx` called `window.scrollTo(0, 0)` inside the **theme** effect, so the
  scroll reset ran when the theme changed and on first load, never when the
  route changed.

## 3. The Fix

- New `src/components/Dialog.tsx`: the one modal surface. It closes on Escape
  and on the backdrop, sets `role="dialog"`, `aria-modal` and `aria-labelledby`,
  focuses itself on open and returns focus to the opener on close, and labels
  its close button.
- `AddCustomModelModal.tsx`, `ExportImportModal.tsx`: render inside `Dialog`.
  Titles are now "Add a release" and "Back up and restore".
- `App.tsx`: one effect keyed on the route resets the scroll position and closes
  every dialog. The theme effect only applies the theme.

No stored state changes, so there is nothing to self-heal.

### Verification

- In the browser: the dialog opens with focus on itself, closes on Escape, and
  focus returns to *Add custom model*. Opening it and changing the hash to
  `#/compare` closes it, and the page opens at `scrollY` 0.
- `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run build`: pass.
- `npm.cmd test`: 309 of 309 pass.
