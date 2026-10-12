# Bug Record: [Short Title of the Issue]

- **Date**: YYYY-MM-DD
- **Severity**: Critical | High | Medium | Low
- **Status**: Resolved
- **Impacted Area**: [Components, Services, Data Catalogs, CSS, etc.]

---

## 1. Bug Verification

### Problem Statement
[Describe the bug as reported by the user or discovered in the app.]

### Reproduction & Evidence
[Provide concrete evidence: console output, code snippet evaluation, reproduction steps, or network response.]

```bash
# Reproduction command or node test snippet
```

- **Expected Behavior**: [What should have happened]
- **Actual Behavior**: [What actually happened]

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure
[Explain the exact code flaw, data inconsistency, or architectural bug.]

### Code Trace
[Point to the exact files and line numbers responsible.]
- `file:///path/to/file#L10-L25`

### Why Safeguards Missed It
[Explain why this slipped through previous testing or filters.]

---

## 3. The Fix & Verification

### Solution Architecture
[Detail the fix strategy, helper functions, and architectural improvements made.]

### Modified Files & Key Changes
- `[file1](file:///...)`: [Summary of changes]
- `[file2](file:///...)`: [Summary of changes]

### Self-Healing & Migration
[Explain how cached data (e.g. localStorage) or existing catalogs are sanitized.]

### Verification Results
- [x] Reproduction test passes with expected output
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Verified in live application / catalog
