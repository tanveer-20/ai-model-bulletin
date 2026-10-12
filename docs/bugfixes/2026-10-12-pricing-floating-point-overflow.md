# Bug Record: 1M In/Out Pricing Floating-Point Overflow & Optimization

- **Date**: 2026-10-12
- **Severity**: Medium
- **Status**: Resolved
- **Impacted Area**: Telemetry matrix cells (`ModelsPage.tsx`), Model cards (`ModelCard.tsx`), Pricing tables, `liveSyncedCatalog.json`, `dailySync.ts`, `localAutoSync.mjs`.

---

## 1. Bug Verification

### Problem Statement
In model cards on the telemetry grid, the cell labeled **"1M In/Out"** was displaying unformatted floating-point numbers like `0.09999999999999999` and overflowing outside the boundaries of the container `div` (e.g. `$0.09999999999999999/$0.5`).

### Reproduction & Evidence
Evaluating OpenRouter per-token pricing multiplication in Node.js:

```javascript
console.log(0.0000001 * 1000000);  // Evaluates to: 0.09999999999999999
console.log(0.00000005 * 1000000); // Evaluates to: 0.049999999999999996
console.log(0.00000068 * 1000000); // Evaluates to: 0.6799999999999999
```

Querying `liveSyncedCatalog.json` showed multiple models stored with raw unrounded floats:
- `synced-anthropic-claude-haiku-5-5`: `inputPer1M: 0.09999999999999999`
- `synced-mistralai-mistral-large-4-0`: `inputPer1M: 0.6799999999999999`
- `synced-openai-gpt-6-luna`: `inputPer1M: 0.09999999999999999`

- **Expected Behavior**: Prices should display cleanly as `$0.10 / $0.50` and never overflow the card grid.
- **Actual Behavior**: The raw 26-character floating string overflowed the ~75px wide cell `div`.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure
1. **IEEE-754 Binary Representation**: OpenRouter APIs provide pricing in USD per single token (e.g. `'0.0000001'`). Multiplying by $1,000,000$ triggers binary floating-point representation noise.
2. **Missing Normalization at Ingestion**: `dailySync.ts` and `localAutoSync.mjs` performed `parseFloat(prompt) * 1000000` without rounding, persisting the noise into `liveSyncedCatalog.json` and client `localStorage`.
3. **Unformatted UI Interpolation**: In `ModelsPage.tsx`, the JSX directly interpolated raw values:
   ```tsx
   <span>{model.pricing.isFreeTier ? 'Free' : `$${model.pricing.inputPer1M}/$${model.pricing.outputPer1M}`}</span>
   ```
4. **CSS Grid Item Defect**: In CSS Grid (`repeat(4, 1fr)`), grid children have an implicit `min-width: auto`. Without `min-width: 0; overflow: hidden;` and text ellipsis, content expands or spills out of the cell.

---

## 3. The Fix & Verification

### Solution Architecture
1. **Calculation & Normalization**:
   Created `normalizeTokenPrice()` and `cleanPriceNumber()` in `src/utils/formatters.ts` to round multiplication artifacts up to 4 decimal places, preserving sub-cent accuracy while eliminating noise.
2. **UI Currency Formatter**:
   Created `formatTokenPrice()` and `formatPricingPair()` in `src/utils/formatters.ts` to render clean currency values (`$0.10/$0.50`, `$1/$5`, `$0.075`), accompanied by hover `title` tooltips.
3. **Data Sanitization & Migration**:
   Sanitized all entries in `liveSyncedCatalog.json` and added automatic cleanup in `loadSavedSyncedModels()` so existing browser sessions are immediately healed without manual cache clears.
4. **CSS Overflow Protection**:
   Updated `.telemetry-cell` with `min-width: 0; overflow: hidden;` and `.telemetry-cell-value` with `white-space: nowrap; text-overflow: ellipsis;`.

### Modified Files
- `src/utils/formatters.ts`: Dedicated price normalization & formatting functions
- `src/services/dailySync.ts`: Ingestion normalization & cache sanitization
- `scripts/localAutoSync.mjs`: Ingestion normalization
- `scripts/autoUpdate.ts`: Ingestion normalization
- `src/data/liveSyncedCatalog.json`: Sanitized persisted catalog
- `src/components/ModelsPage.tsx`: Formatted 1M In/Out cell & table column with tooltip
- `src/components/ModelCard.tsx`: Formatted pricing badge with tooltip
- `src/components/ComparePage.tsx`: Formatted pricing row with tooltip
- `src/components/ModelDossierModal.tsx`: Formatted pricing table row
- `src/components/ComparisonArena.tsx`: Formatted pricing comparison row
- `src/components/CostCalculator.tsx`: Formatted pricing rate column
- `src/components/ModelDetailPage.tsx`: Formatted detail cards
- `src/components/AddCustomModelModal.tsx`: Sanitized user price inputs
- `src/App.css`: Overflow guards for telemetry matrix and pricing badges

### Verification Results
- [x] Tested all 459 OpenRouter endpoints via `node scripts/localAutoSync.mjs`: `0` float artifacts found.
- [x] TypeScript build (`npm.cmd run build`) succeeded with 0 errors.
- [x] Linter (`npm.cmd run lint`) succeeded with 0 errors.
- [x] Pushed to `main` (`f053b09`).
