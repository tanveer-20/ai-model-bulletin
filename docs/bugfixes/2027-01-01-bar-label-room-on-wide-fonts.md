# Bug Record: Bar labels sit closer than 8px to the choice edge

- **Date**: 2027-01-01
- **Severity**: Medium
- **Status**: Resolved
- **Impacted Area**: CSS (primary navigation, phone sort bar)

---

## 1. Bug Verification

### Problem Statement

CI job **End-to-end, accessibility** fails `tests/e2e/smoke.spec.ts` › `gives every choice in a bar room around its label` on desktop-chrome and mobile-chrome. The assertion is `expect(received).toBeGreaterThanOrEqual(8)` for `.app-nav`.

Failed runs: [53165043349](https://github.com/tanveer-20/ai-model-bulletin/actions/runs/53165043349), [53165058173](https://github.com/tanveer-20/ai-model-bulletin/actions/runs/53165058173), [53165274621](https://github.com/tanveer-20/ai-model-bulletin/actions/runs/53165274621) (PR #1 and merge `bcd9c6c`). The same test failed the same way on 26 December 2026, run [51932629391](https://github.com/tanveer-20/ai-model-bulletin/actions/runs/51932629391), on the commit that introduced the check (`839ca15`). PR #1 did not change this CSS; `main` has been red on this job since the check landed.

### Reproduction & Evidence

CI received values, identical on every retry:

| Viewport | Received | Required |
|---|---|---|
| desktop-chrome (1440) | 7.3125 | ≥ 8 |
| mobile-chrome (390) | 7.546875 | ≥ 8 |

The 26 December failure used the same two numbers.

On this workspace the default UI font resolves to Noto Sans, and the same test passes (Compare gap about 11px on desktop). Forcing **DejaVu Sans** reproduces CI exactly:

| Place | Tightest label | Gap with DejaVu Sans |
|---|---|---|
| Desktop nav, Compare with count 3 | `Compare` | 7.3125 px |
| Phone nav, Compare | `Compare` | 7.5469 px |
| Phone sort, Context | `Context` | 3.156 px |
| Phone sort, Newest | `Newest` | 4.813 px |

The smoke test never reached the sort bar on CI, because the nav assertion runs first. After the nav is fixed, the phone sort bar would fail the next line (`≥ 6`).

- **Expected Behavior**: Every navigation label has at least 8px between the text and the edge of its choice; every sort label has at least 6px.
- **Actual Behavior**: With a wide fallback sans, Compare (and on a phone, Context and Newest) sit inside those margins.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

`.segments-track` gives every choice an equal share of the bar. The desktop nav is 590px wide, so each of the five tabs is 116px. From 761px the compare count takes the icon's place, but the badge is at least 19px plus padding, wider than the 17px icon, and **Compare** in DejaVu Sans is 75px. The leftover on the right of that word is 7.3125px.

On a 390px phone the dock is `calc(100% - 28px)`. **Compare** at `.6875rem` is 55px in a 70px tab, leaving 7.55px. The sort bar shares a row with the search button; **Context** is 66px in a 72.5px choice, leaving 3.16px. The 26 December change moved the sort arrow under the label below 480px, which stopped the arrow from eating width, but the words themselves are still too wide for a wide fallback font.

`body` asks for Hanken Grotesk, which the app never loads. The browser falls through to `system-ui` / `sans-serif`. GitHub's Ubuntu image resolves that to a wider face than this workspace's Noto Sans, so the test is green locally and red on CI. The test is measuring the right thing.

### Code Trace

- `src/index.css` line 188: `.app-nav { width: 590px; }`
- `src/index.css` lines 207–208: phone dock `width: calc(100% - 28px)` and `font-size: .6875rem`
- `src/index.css` lines 190–194: compare count `min-width: 19px`
- `src/components/ModelsPage.css` lines 114 and 129–131: phone tools width, sort type size only reduced below 360px
- `tests/e2e/smoke.spec.ts` lines 71–100: the room measurement

### Why Safeguards Missed It

The 26 December record measured crowded tabs on the author's machine and added this test, but CI on that commit already failed with 7.3125 / 7.546875. Later catalogue commits were pushed with `GITHUB_TOKEN`, which does not start CI, so `main` stayed untested until PR #1.

---

## 3. The Fix & Verification

### Solution Architecture

Give the bars enough width, and the phone labels a slightly smaller size, so a wide fallback sans still clears the spec:

- Desktop nav: 590px → 640px.
- Phone nav: side inset 14px → 8px, label size `.6875rem` → `.65625rem`.
- Phone sort: type size `.8125rem` up to 760px (already used below 360px).

Equal-width segments stay. The test stays at 8px / 6px.

### Modified Files & Key Changes

- `src/index.css`: desktop and phone nav width and phone nav type size.
- `src/components/ModelsPage.css`: phone sort type size.
- `docs/bugfixes/2027-01-01-bar-label-room-on-wide-fonts.md`: this record.

### Self-Healing & Migration

None; no stored data.

### Verification Results

Measured after the CSS change, with DejaVu Sans forced:

| Viewport | Nav gap | Sort gap |
|---|---|---|
| desktop 1440 | 12.313 px | ≥ 10.656 px |
| phone 390 | 10.016 px | 7.563 px |

- [x] Smoke room test passes on desktop and phone (default font and DejaVu measurements)
- [x] Full Playwright suite matching CI: 99 passed, 19 skipped
- [x] Production build passes (`npm run build`)
- [x] Linter passes (`npm run lint`)
- [x] Typecheck passes (`npm run typecheck`)
