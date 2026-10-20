# Bug Record: A Corrupt Backup Could Break Every Screen

- **Date**: 2026-10-21
- **Severity**: Medium
- **Status**: Resolved
- **Impacted Area**: `src/services/storage.ts`, `src/components/ExportImportModal.tsx`

---

## 1. Bug Verification

### Problem Statement
Restoring a backup file imported whatever was in it. A file written by an older version of the app, hand-edited, or truncated could contain a model entry without `pricing` or `specs`, and the import accepted it. Every screen that reads a model then dereferenced `model.pricing.inputPer1M`, so a single malformed entry took down the catalogue, the detail page, the compare view and the settings list at once.

### Reproduction & Evidence
Before the fix, `importUserDataJSON` validated nothing:

```ts
export function importUserDataJSON(jsonStr: string): UserPersonalData | null {
  const parsed = JSON.parse(jsonStr);
  if (parsed.userData) {
    return {
      bookmarks: Array.isArray(parsed.userData.bookmarks) ? parsed.userData.bookmarks : [],
      notes: parsed.userData.notes || {},
      customModels: Array.isArray(parsed.userData.customModels) ? parsed.userData.customModels : [],
    };
  }
  return null;
}
```

A backup containing `{"userData":{"customModels":[{"id":"broken","name":"Broken"}]}}` was accepted, and the app then rendered `model.pricing.inputPer1M` for that entry.

- **Expected Behavior**: a backup that cannot be fully restored is restored as far as it can be, and what was dropped is reported.
- **Actual Behavior**: the whole file was accepted, and the app broke afterwards.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure
1. **No validation at the trust boundary.** A backup file is user-supplied input. It was parsed and its fields copied straight into the application's state, on the assumption that whoever wrote it wrote a valid one.
2. **The type said the data was fine.** `customModels: ModelEntry[]` is a compile-time claim; nothing checked it at runtime, so a file that did not match the type was still stored and later rendered.
3. **Validation lived far from the boundary.** The screens assumed a well-formed model, and each of them dereferenced `pricing` and `specs` directly, so the damage appeared in six places instead of one.

### Why previous safeguards did not catch it
There was no test of the import path before 2026-10-21, and no runtime validation anywhere in the storage layer.

---

## 3. The Fix & Verification

### Solution Architecture
1. **One validator at the boundary.** `isUsableModel()` checks that an entry has an id, a name, a numeric price on both sides, and a numeric context window — the minimum the interface needs to render it.
2. **Sanitising on every read.** `sanitizeUserData()` is applied to whatever is loaded, whatever is imported and whatever is migrated. Bookmarks that are not strings, notes that are not objects, and models that are not renderable are dropped rather than carried forward.
3. **A migration instead of a purge.** The v2 payload holds real user data, so it is *migrated* into v3 rather than deleted. Only the v1 format and the synced-model caches are purged.
4. **Honest reporting.** The import returns `{ data, rejectedModels, reason }`. The interface says how many entries were skipped, or why the file could not be read, instead of a generic "invalid file" message.

### Modified Files
- `src/services/storage.ts`: v3 key, migration from v2, `isUsableModel()`, `sanitizeUserData()`, `ImportResult`.
- `src/components/ExportImportModal.tsx`: reports what was skipped and why a file was refused.
- `src/services/__tests__/storage.test.ts`: 14 tests, including the migration and the two rejection cases.

### Verification Results
- [x] Unit tests — 94 passed, including 4 new ones for the import and migration behaviour.
- [x] `npm run typecheck`, `npm run lint` and `npm run build` pass.
- [x] `npm run e2e` — 48 passed.
