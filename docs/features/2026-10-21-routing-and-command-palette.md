# Feature Specification: Routing in the URL & a Command Palette

- **Date**: 2026-10-21
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend | Architecture

---

## 1. Problem Statement

### User Need & Context
The application kept its navigation state in React state, so:

1. **A view could not be linked to, shared, or bookmarked.** A reader who found a model dossier could not send anyone else to it.
2. **The browser's back button did nothing.** Stepping back from a model returned to the same page, because there was no history to step through.
3. **A refresh always lost the reader's place**, dropping them back on the radar.
4. **Reaching anything took a hunt.** With five destinations and fifty-odd models, a reader who knew the name of the thing they wanted still had to find it.

### User Stories & Acceptance Criteria
- [x] As a reader, the current view is in the address, so I can copy it, share it, or bookmark it.
- [x] As a reader, the browser's back button steps back through the views I visited.
- [x] As a reader, a refresh keeps me where I was.
- [x] As a reader, one keystroke opens a search over the catalogue and the application's commands.
- [x] As a reader, the palette can be driven entirely from the keyboard.
- [x] Edge cases handled: an unknown or empty address, an encoded model id, a query string, a destination that no longer exists.

### Non-goals
- Server-side rendering or a real server; the application is a static site.
- Replacing the hash with clean paths, which would need a rewrite rule on every host.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: A routing library.** Rejected for now — it is a sizeable dependency for five destinations and one parameter, and the bundle is already the largest thing the audit flagged.
2. **Option B: Keep the state, mirror it into the URL.** Rejected — two sources of truth for the same thing, which is exactly the kind of desynchronisation the domain work just removed elsewhere.
3. **Option C (Selected): One small routing module.** `src/services/router.ts` owns the URL format and exposes `useRoute()` → `{ route, navigate }`. Nothing else in the application knows how a route is written down. The hash is used so the application needs no server configuration.

For the palette, the matcher is a separate, tested module: a query matches when its characters appear in order, and results are ranked — a prefix beats a word match, which beats a scattered one — with ties keeping the original order.

### Design & Architecture
- `src/services/router.ts`: `parseHash`, `formatHash`, `useRoute`. The pure functions are unit tested; the hook is thin.
- `src/components/CommandPalette.tsx`: the palette, with `src/utils/fuzzy.ts` doing the matching and ranking.
- The destinations are defined once, in `src/components/nav/items.ts`, and used by both the navigation and the palette.

---

## 3. Implementation & Validation

### Tasks & Milestones
- [x] Milestone 1: The routing module and its unit tests
- [x] Milestone 2: The application reads and writes the route
- [x] Milestone 3: The command palette, its matcher and its keyboard handling
- [x] Milestone 4: End-to-end coverage for links, history, reload and the palette

### Modified / Created Files
- `src/services/router.ts` *(new)*: the route type, the hash format, and the hook.
- `src/services/__tests__/router.test.ts` *(new)*: 8 tests, including round-trips and the fallbacks.
- `src/utils/fuzzy.ts` *(new)* + `src/utils/__tests__/fuzzy.test.ts` *(new)*: the matcher and its ranking, 11 tests.
- `src/components/CommandPalette.tsx` *(new)*: the palette.
- `src/App.tsx`: the navigation state comes from the route; the palette is wired to ⌘K / Ctrl+K.
- `src/App.css`: the palette's styles.
- `tests/e2e/routing.spec.ts` *(new)*: 6 tests, run at both viewports.

### Verification & Testing
- [x] Unit tests — 121 passed
- [x] End-to-end — 60 passed (including 12 routing and palette tests)
- [x] Typecheck, lint and production build pass
- [x] **No visual snapshot changed.** The routing and the palette are invisible until they are used, and the visual suite proves it.

### A note
Two of the palette's failures during the work were the *test* rather than the feature: the keystroke was sent before React had mounted, and one expectation used a query that no model could satisfy. Both are now covered by the spec, which waits for the application to be ready before it types.

### Follow-ups
- The 618 inline styles are still inline; moving them into the stylesheet is the remaining piece of Step 3.
