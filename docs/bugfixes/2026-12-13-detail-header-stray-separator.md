# Bug Record: Model page header ends on a stray "·"

- **Date**: 2026-12-13
- **Severity**: Low
- **Status**: Resolved
- **Impacted Area**: Components (`ModelDetailPage`)

---

## 1. Bug Verification

### Problem Statement

Synced releases have no badge, and their detail header read "OpenAI · Oct 26, 2026 ·" — a separator with nothing after it.

### Reproduction & Evidence

Production `#/models/synced-openai-gpt-6-1-terra-pro`, header text: `OpenAI\n·\nOct 26, 2026\n·\n`.

- **Expected Behavior**: Separators only between items that are shown.
- **Actual Behavior**: Both separators rendered unconditionally; the badge was conditional.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

The second `<span className="detail-hero-dot">` sat outside the `model.badge &&` condition.

### Code Trace

- `src/components/ModelDetailPage.tsx` `.detail-hero-subtitle` (~L115–120).

### Why Safeguards Missed It

Curated releases, which the page was designed around, always carry a badge.

---

## 3. The Fix & Verification

### Solution Architecture

Each separator is rendered together with the item it introduces (release date, badge), so none can dangle.

### Modified Files & Key Changes

- `src/components/ModelDetailPage.tsx`: separators moved inside the date and badge conditions.

### Self-Healing & Migration

None; rendering only.

### Verification Results

- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Verified on local dev server: synced GPT-6.3 Astra reads "OpenAI · Dec 11, 2026"; curated GPT-5.6 Sol reads "OpenAI · Jul 9, 2026 · Frontier SOTA Titan"
