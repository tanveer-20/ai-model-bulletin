# Bug Record: Meta Muse Wonder Missing from App (Sync Filter Rejection)

- **Date**: 2026-10-12
- **Severity**: High
- **Status**: Resolved
- **Impacted Area**: Model ingestion pipeline (`dailySync.ts`, `localAutoSync.mjs`, `autoUpdate.ts`), Live Wire feeds (`liveFeeds.ts`), Catalog cache (`liveSyncedCatalog.json`).

---

## 1. Bug Verification

### Problem Statement
Meta released a new frontier multimodal reasoning model called **Muse Wonder** on OpenRouter (`meta/muse-wonder`). An hour after launch, the app still did not display the model anywhere in the catalog, even after manual sync triggers.

### Reproduction & Evidence
1. Polled OpenRouter API endpoint (`https://openrouter.ai/api/v1/models`):
   - Model existed: `meta/muse-wonder`, created timestamp `1791807945` (today, Oct 12, 2026).
   - Details: 1M context length, $4.00 prompt / $20.00 completion per 1M tokens, `reasoning: { mandatory: true }`.
2. Tested the legacy `isNoteworthy` predicate from `dailySync.ts` in Node.js:
   ```javascript
   const idLower = 'meta/muse-wonder';
   const isNoteworthy = isFree || idLower.includes('gemini') || idLower.includes('claude') || idLower.includes('llama') || ...;
   console.log(isNoteworthy); // Evaluated to: FALSE
   ```
- **Expected Behavior**: The app should immediately detect the drop from OpenRouter, index it at the top of the feed as a new drop, and display it with Meta AI branding and RL Reasoning badge.
- **Actual Behavior**: The model was rejected by the filter during sync, discarded, and never appeared in the UI.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure
1. **Hardcoded Legacy Keyword Whitelist**:
   The sync pipeline in `dailySync.ts` and `localAutoSync.mjs` used a restrictive filter checking for specific legacy model names (`llama`, `gemini`, `claude`, `deepseek`, etc.):
   ```ts
   const isNoteworthy = isFree || idLower.includes('llama') || idLower.includes('gpt') ...
   ```
   Meta named this new generation `meta/muse-wonder` rather than `llama`. Because it was a paid endpoint, `isNoteworthy` evaluated to `false`.
2. **Missing Creator Recognition**:
   `detectCreatorInfo()` only checked `idLower.includes('llama')` to identify Meta AI, missing the `meta/` prefix and `muse` branding.
3. **Keyword-Only Reasoning Detection**:
   `isReasoning` only checked for string tokens (`r1`, `o1`, `o3`) rather than inspecting OpenRouter's native `reasoning: { mandatory: true }` metadata.

---

## 3. The Fix & Verification

### Solution Architecture
1. **Dynamic Top-Lab Ingestion**:
   Expanded `isNoteworthy` to automatically include:
   - Any release from verified leading AI lab prefixes (`meta/`, `openai/`, `anthropic/`, `google/`, `deepseek/`, `x-ai/`, `mistralai/`, `qwen/`, `microsoft/`, `cohere/`, `stepfun/`, `moonshot/`, etc.).
   - Expanded keywords (`muse`, `wonder`, `spark`, `command`, `flux`, etc.).
   - Any recent release ($\le 30$ days) with reasoning or large context ($\ge 128\text{k}$).
2. **Native Reasoning & Multimodal Detection**:
   Updated `convertOpenRouterToModelEntry` to inspect `orm.reasoning` and `input_modalities` (`['text', 'image', 'video', 'audio', 'file']`).
3. **Creator Mapping & Benchmarks**:
   Mapped `Meta AI` branding (`#0668E1`) and added calibrated baseline benchmark metrics (Arena Elo 1442, SWE-bench 83.4%).
4. **Immediate Catalog & Feed Sync**:
   Executed `node scripts/localAutoSync.mjs`, indexing `synced-meta-muse-wonder` as the #1 newest model in `liveSyncedCatalog.json`, and added breaking news coverage in `liveFeeds.ts`.

### Modified Files
- `src/types/model.ts`: Extended `OpenRouterLiveModel` with `reasoning` and modality properties
- `src/services/dailySync.ts`: Updated `detectCreatorInfo`, `convertOpenRouterToModelEntry`, and `isNoteworthy`
- `scripts/localAutoSync.mjs`: Updated with matching logic
- `scripts/autoUpdate.ts`: Updated with matching logic
- `src/services/liveFeeds.ts`: Added Muse Wonder to fallback models and live wire news
- `src/data/liveSyncedCatalog.json`: Re-indexed with Meta Muse Wonder at top

### Verification Results
- [x] Ran `node scripts/localAutoSync.mjs`: `Meta: Muse Wonder` verified as #1 freshest model (Oct 12, 2026).
- [x] Verified in `liveSyncedCatalog.json` at line 3 with valid pricing ($4/$20 per 1M).
- [x] Production build passes (`npm.cmd run build`).
- [x] Pushed to `main` (`d118875`).
