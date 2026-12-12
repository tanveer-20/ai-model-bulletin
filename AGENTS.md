# AI Assistant Engineering Rules

This repository enforces a strict **Documentation-First Development Workflow**. All features and bug fixes must follow these mandatory requirements.

---

## 1. Documentation Requirements

Before and during any code modifications, create a dedicated Markdown (`.md`) record in the `docs/` folder:

### For Bug Fixes (`docs/bugfixes/YYYY-MM-DD-<slug>.md`):
1. **Bug Verification**: Reproduce the bug, provide tangible evidence (terminal output, test evaluation, log snippet), and state expected vs. actual behavior.
2. **Root Cause Analysis ("Why It's Happening")**: Identify the underlying technical mechanism and trace the exact files and lines responsible.
3. **The Fix**: Explain the design of the solution, list all changed files, detail cache/localStorage self-healing, and verify with tests/builds.

### For Features (`docs/features/YYYY-MM-DD-<slug>.md`):
1. **Problem Statement**: User need, acceptance criteria, constraints, and non-goals.
2. **The Best Approach**: Architectural alternatives evaluated, why the selected approach is superior, and data model / UI specifications.
3. **Implementation Plan**: Discrete milestones, modified files, and verification steps.

Templates are available in:
- `docs/TEMPLATES/BUGFIX_TEMPLATE.md`
- `docs/TEMPLATES/FEATURE_TEMPLATE.md`

Detailed guidelines are in:
- `docs/GUIDELINES.md`

---

## 2. Verification Standards
- Always run `npm.cmd run build` and `npm.cmd run lint` before committing.
- Commit all documentation `.md` files alongside the corresponding code changes.

---

## Agent skills

- Issue tracker: see [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md)
- Triage labels: see [docs/agents/triage-labels.md](docs/agents/triage-labels.md)
- Domain docs: see [docs/agents/domain.md](docs/agents/domain.md)
