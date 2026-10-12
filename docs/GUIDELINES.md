# Engineering Documentation & Development Protocol

This document establishes the mandatory protocol for all future development on this project, whether building a new feature or fixing a bug.

Every change must be documented before and during implementation, and stored as a Markdown (`.md`) file in the `docs/` directory.

---

## 1. Directory Structure

```text
docs/
├── GUIDELINES.md                                # This standard operating procedure
├── TEMPLATES/
│   ├── FEATURE_TEMPLATE.md                      # Template for new features
│   └── BUGFIX_TEMPLATE.md                       # Template for bug fixes
├── bugfixes/
│   └── YYYY-MM-DD-<slug>.md                     # Bug fix documentation records
└── features/
    └── YYYY-MM-DD-<slug>.md                     # Feature design & implementation records
```

---

## 2. Bug Fix Protocol

When a bug is reported or discovered, the following 3-step investigation must be conducted and documented in `docs/bugfixes/YYYY-MM-DD-<slug>.md`:

### Step 1: Bug Verification
- Reproduce the issue with tangible evidence (logs, failing test, console evaluation, or screenshot).
- Clarify expected vs. actual behavior.
- Document the exact conditions, inputs, and components affected.

### Step 2: Root Cause Analysis ("Why It's Happening")
- Trace the code path responsible for the defect.
- Identify the fundamental mechanism (e.g., IEEE-754 floating-point error, overly strict regex/keyword whitelist, unhandled edge case, state desynchronization).
- Explain why previous safeguards failed to catch it.

### Step 3: The Fix & Verification
- Propose the optimal, future-proof fix (not a quick temporary patch).
- Detail all modified files, functions, and architecture decisions.
- Verify the fix against the reproduction test cases and run automated builds/lints.
- Confirm self-healing for existing cached client state (e.g. localStorage migrations).

---

## 3. Feature Development Protocol

When building a new capability, the following 3-step design process must be conducted and documented in `docs/features/YYYY-MM-DD-<slug>.md`:

### Step 1: Problem Statement
- What user problem or capability gap does this solve?
- What are the user stories and acceptance criteria?
- What are the edge cases, constraints, and non-goals?

### Step 2: The Best Approach
- Evaluate architecture options (trade-offs between performance, maintainability, simplicity, and scalability).
- Define API contracts, data models, and component boundaries.
- Specify design tokens, UI layouts, and user interaction states (loading, empty, error, success).

### Step 3: Implementation & Validation
- Break down the implementation into discrete milestones.
- Write or update tests / validation steps.
- Implement the changes cleanly following repo standards.
- Run typecheck, linter, and build verification.

---

## 4. Git & Deployment Policy

- Every documented record must be committed alongside the code changes.
- Commit messages should reference the record (e.g., `fix: ...` or `feat: ...`).
- Build and lint checks must pass before pushing to `main`.
