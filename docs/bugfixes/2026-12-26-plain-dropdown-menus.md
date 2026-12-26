# Bug Record: Open dropdown menus did not match the app

- **Date**: 2026-12-26
- **Severity**: Low
- **Status**: Resolved
- **Impacted Area**: CSS (every `.select`: Settings, Models, Add a release, Feed publisher)

## 1. Bug Verification
Seen on the live site in Settings, "How often". The closed control was styled, but opening it showed the browser's own menu.

- **Expected Behavior**: The menu has the app's surface, corners, type and highlight.
- **Actual Behavior**: Square corners, a grey border and a light blue highlight with low contrast text.

## 2. Root Cause Analysis ("Why It's Happening")
`src/index.css` set `appearance: none` on `.select select`. That styles only the closed control. The browser draws the open list itself and ignores page styles.

The visual tests photograph closed controls only, so they did not catch it.

## 3. The Fix & Verification
The `.select` rules in `src/index.css` now use `appearance: base-select`, which lets a page style the open list of a real `<select>`. No component changed, so keyboard use and screen reader support stay the browser's own.

Browsers without support keep the previous menu. Touch devices keep the system's picker, which suits a finger better. No stored data is involved.

`tests/e2e/smoke.spec.ts` opens the Settings menu on desktop, checks its surface, and picks an option by keyboard.
