# shadcn agentic ecosystem, AI Elements, and UI SDK — primary-source verification

**Date:** 2026-12-12
**Scope:** Investigation of "shadcn sdk for agentic" and surrounding shadcn/Vercel agentic tooling across four areas: (1) shadcn MCP server, CLI v4, and Agent Skills; (2) AI Elements (both legacy `vercel/ai-elements` and `shadcn/ui` AI Elements) plus `@shadcn/react` and `@shadcn/helpers`; (3) whether anything literally named "shadcn sdk" exists vs. `vercel-labs/ui` (**UI SDK**); and (4) compatibility and fit for **FrontierRadar** (`ai-model-bulletin`).
**Method:** Every package name, version, release date, dependency, CLI flag, and architectural claim was verified directly against primary sources: npm registry metadata (`registry.npmjs.org`), GitHub repository APIs and raw files (`shadcn-ui/ui`, `vercel/ai-elements`, `vercel-labs/ui`, `shadcn-ui/chatbot-template`), live HTTP checks on official documentation URLs (`ui.shadcn.com`, `elements.ai-sdk.dev`, `ai-sdk.dev/elements`, `ui-sdk.dev`), and this repository's local files (`package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `src/index.css`, `src/styles/utilities.css`, `scripts/checkBundleBudget.mjs`).

---

## Headline findings

1. **There is no product literally named `"shadcn sdk"`.** Searching for `"shadcn sdk for agentic"` conflates four distinct, first-party tools released across 2025–2026 by **shadcn** and **Vercel**:
   - **`shadcn` CLI v4 + MCP Server + `shadcn` Skill** (`shadcn@4.24.1`) — developer/coding-agent tooling to discover, inspect, and install registry components.
   - **AI Elements in `shadcn/ui`** (released `2026-10-14`) — 21 copy-into-project React/Tailwind patterns for agentic UIs, replacing Vercel's standalone `vercel/ai-elements` (`ai-elements@1.9.1`, marked deprecated at the end of November 2026).
   - **`@shadcn/helpers`** (`0.3.0`, released `2026-07-14`) & **`@shadcn/react`** (`0.3.1`, released `2026-06-26`) — deterministic mock streaming helpers for `ai` SDK / TanStack AI (`createChat`) and headless React chat primitives (`message-scroller`, `questionnaire`).
   - **UI SDK (`vercel-labs/ui`)** (`@ui-sdk/core` & `@ui-sdk/react` `0.1.0-beta.25`, created `2026-11-12`, authored by `shadcn`) — the actual SDK: *"A library of behaviors for agents to build and drive the next generation of user interfaces"*, including a runtime `createAgent()` bridge, WebMCP registration (`document.modelContext.registerTool`), and an emerging `--base ui-sdk` target in `shadcn` CLI (`packages/shadcn/src/commands/init.ts`).
2. **Legacy `elements.ai-sdk.dev` is deprecated in favor of `ui.shadcn.com/docs/ai-elements`.** `https://ai-sdk.dev/elements` returns HTTP `308` to `https://elements.ai-sdk.dev`, and `vercel/ai-elements`'s `README.md` carries an explicit deprecation banner stating the project will be deprecated at the end of November 2026 and replaced by AI Elements in `shadcn/ui`.
3. **Host canonicalization caveat:** The canonical documentation host is **`https://ui.shadcn.com`** (`200 OK` on `/docs/mcp`, `/docs/skills`, `/docs/ai-elements`, `/docs/helpers/ai-sdk`), whereas `https://shadcn.com/docs/mcp` returns HTTP `404`.
4. **FrontierRadar fit:** Standard `shadcn/ui` components and AI Elements patterns **require Tailwind CSS** (v4 recommended via `tailwindcss` + `@tailwindcss/vite`), `components.json`, and `@/*` path aliases — none of which exist in FrontierRadar's current Vite + React 19 + hand-authored CSS token architecture. By contrast, **`@shadcn/react`** and **`@ui-sdk/react` + `@ui-sdk/core`** are unstyled/headless, work with plain CSS / CSS Modules via `data-slot` and `data-*` state attributes, and already match FrontierRadar's React `19.2.8` / `@types/react` `19.2.17` versions (though UI SDK is still beta and FrontierRadar's 200 kB gzipped initial bundle budget constrains static runtime additions).

---

## Timeline & disambiguation of packages

| Name | Exact npm / repo | Version & dates (verified) | What it actually is | Primary source |
|---|---|---|---|---|
| **shadcn CLI & MCP Server** | npm: `shadcn`<br>repo: `shadcn-ui/ui` (`packages/shadcn`) | `4.0.0` (`2026-03-06`)<br>Latest: `4.24.1` (`2026-12-04`) | CLI (`init`, `add`, `search`, `view`, `docs`, `diff`, `info`) + built-in stdio MCP server (`shadcn mcp`) | [MCP Docs](https://ui.shadcn.com/docs/mcp) · [CLI v4 Changelog](https://ui.shadcn.com/docs/changelog/2026-03-cli-v4) |
| **shadcn Agent Skill** | `npx skills add shadcn/ui`<br>`shadcn-ui/ui/skills/shadcn` | Shipped with CLI v4 (`2026-03-06`); updated for `--base ui-sdk` | Instruction skill (`SKILL.md`) for coding agents; runs `shadcn info --json` and enforces composition/token rules | [Skills Docs](https://ui.shadcn.com/docs/skills) · [SKILL.md](https://github.com/shadcn-ui/ui/blob/main/skills/shadcn/SKILL.md) |
| **AI SDK Elements (legacy)** | npm: `ai-elements`<br>repo: `vercel/ai-elements` | Created `2025-07-28`<br>Latest: `1.9.1` (`2026-10-14`) | Standalone custom registry on `shadcn/ui` for Vercel AI SDK; **deprecated end of Nov 2026** | [vercel/ai-elements README](https://github.com/vercel/ai-elements/blob/main/README.md) · [elements.ai-sdk.dev](https://elements.ai-sdk.dev) |
| **shadcn/ui Chat Primitives & `@shadcn/react`** | npm: `@shadcn/react`<br>repo: `shadcn-ui/ui` (`packages/react`) | `0.3.1` (`MessageScroller`, `Questionnaire`) | Registry components (`message-scroller`, `message`, `bubble`, `attachment`, `marker`, `questionnaire`) + headless `@shadcn/react` package | [June 2026 Changelog](https://ui.shadcn.com/docs/changelog/2026-06-chat-components) · [packages/react/package.json](https://github.com/shadcn-ui/ui/blob/main/packages/react/package.json) |
| **`@shadcn/helpers`** | npm: `@shadcn/helpers`<br>repo: `shadcn-ui/ui` (`packages/helpers`) | Created `2026-07-14`<br>Latest: `0.3.0` (`2026-10-16`) | `createChat()` scripted mock-streaming transport + human-in-the-loop tool/approval continuations for AI SDK v7 and TanStack AI | [Helpers AI SDK Docs](https://ui.shadcn.com/docs/helpers/ai-sdk) · [July 2026 Changelog](https://ui.shadcn.com/docs/changelog/2026-07-helpers) · [Aug 2026 HITL](https://ui.shadcn.com/docs/changelog/2026-08-helpers-human-in-the-loop) |
| **AI Elements (shadcn/ui)** | Registry + docs on `ui.shadcn.com` (no npm package) | Released `2026-10-14` | `trace` + `code-block` components + **21 copy-paste agentic UI patterns** replacing `vercel/ai-elements` | [AI Elements Docs](https://ui.shadcn.com/docs/ai-elements) · [Oct 2026 Changelog](https://ui.shadcn.com/docs/changelog/2026-10-ai-elements) |
| **UI SDK** | npm: `@ui-sdk/core`, `@ui-sdk/react` (+ `vue`, `svelte`, `solid`, `web`, `angular`)<br>repo: `vercel-labs/ui` | Repo created `2026-10-26`<br>npm created `2026-11-12`<br>Latest: `0.1.0-beta.25` (`2026-12-10`) | Behavioral primitive SDK (`definePrimitive`, `createParts`) + runtime `createAgent()` bridge + WebMCP + agent skill (`--skill ui-sdk`) | [ui-sdk.dev](https://ui-sdk.dev) · [vercel-labs/ui README](https://github.com/vercel-labs/ui/blob/main/README.md) · [Built for Agents](https://github.com/vercel-labs/ui/blob/main/apps/docs/content/docs/agents/index.mdx) |

---

## 1. shadcn MCP server, CLI v4 & Agent Skills

### MCP Server (`npx shadcn@latest mcp`)

First introduced in April 2025, upgraded in CLI 3.0 (August 2025), and maintained inside `shadcn@4.24.1` (`@modelcontextprotocol/server` `^2.3.1`, `@shadcn/registry` `0.3.1`), the shadcn MCP server connects coding assistants directly to configured component registries via `components.json`.

- **Initialization:** `npx shadcn@latest mcp init --client <claude|cursor|vscode|codex|opencode>` (or manual config running `npx shadcn@latest mcp`; Codex requires manual edits to `~/.codex/config.toml`).
- **Multi-registry & auth:** Reads `registries` from `components.json` (e.g., `@acme: "https://registry.acme.com/{name}.json"`), supporting bearer tokens, API key headers, and `.env.local` variable substitution (`${REGISTRY_TOKEN}`).
- **Exact MCP tools registered** (verified in [`packages/shadcn/src/mcp/index.ts`](https://github.com/shadcn-ui/ui/blob/main/packages/shadcn/src/mcp/index.ts)):
  1. `get_project_registries` — reads configured registries from `components.json`.
  2. `list_items_in_registries` — paginated listing of items across configured registries with `types` filter.
  3. `search_items_in_registries` — fuzzy search across registries by query and item type.
  4. `view_items_in_registries` — inspects item details, type, and full file contents before installation.
  5. `get_item_examples_from_registries` — retrieves `*-demo` / example implementations and dependencies.
  6. `get_add_command_for_items` — generates the exact `npx shadcn@latest add ...` command.
  7. `get_audit_checklist` — post-generation verification checklist (imports, dependencies, lint, TypeScript, Playwright MCP).

Sources: [MCP Server Docs](https://ui.shadcn.com/docs/mcp), [CLI 3.0 + MCP Changelog](https://ui.shadcn.com/docs/changelog/2025-08-cli-3-mcp), [packages/shadcn/src/mcp/index.ts](https://github.com/shadcn-ui/ui/blob/main/packages/shadcn/src/mcp/index.ts).

### CLI v4 & `shadcn` Skill (`npx skills add shadcn/ui`)

Released `2026-03-06` (`shadcn@4.0.0`), CLI v4 explicitly targets coding agents alongside human developers:

- **Agent-inspection & safety flags:** `--dry-run` (simulate file writes), `--diff` (compare local files against registry updates), `--view` (inspect registry payload), `shadcn info --json` (dump framework, Tailwind version, CSS vars, base library, icon library, aliases, and installed components), and `shadcn docs <component>` (return docs, example, and API URLs).
- **Presets & templates:** `--preset <code>` / `shadcn apply` packs theme, colors, fonts, icons, and radius into a portable code; `init --template` supports Next.js, Vite, TanStack Start, React Router, Astro, and Laravel, plus `--monorepo`.
- **Agent Skill (`skills/shadcn/SKILL.md`):** Installed via `npx skills add shadcn/ui` (powered by [`vercel-labs/skills`](https://github.com/vercel-labs/skills), `skills@1.10.1` / `skills.sh`). Activates when `components.json` is present, runs `shadcn info --json` for project context, enforces semantic tokens (`bg-primary`, `text-muted-foreground`) and composition patterns (`FieldGroup`, `ToggleGroup`), and documents `--base ui-sdk` alongside `base` (Base UI), `radix`, and `aria` (React Aria).

Sources: [CLI v4 Changelog](https://ui.shadcn.com/docs/changelog/2026-03-cli-v4), [Skills Docs](https://ui.shadcn.com/docs/skills), [skills/shadcn/SKILL.md](https://github.com/shadcn-ui/ui/blob/main/skills/shadcn/SKILL.md).

---

## 2. AI Elements, Chat Components & `@shadcn/helpers`

### Deprecation of standalone `vercel/ai-elements` -> migration to `shadcn/ui` AI Elements

Vercel originally launched `ai-elements` (`2025-07-28`, latest `1.9.1` on `2026-10-14`, repo [`vercel/ai-elements`](https://github.com/vercel/ai-elements)) as an external custom registry (`https://elements.ai-sdk.dev/api/registry/registry.json`) wrapping `shadcn/ui` for Next.js + Vercel AI SDK apps.

Per the warning banner in [`vercel/ai-elements/README.md`](https://github.com/vercel/ai-elements/blob/main/README.md) and shadcn's [October 2026 Changelog](https://ui.shadcn.com/docs/changelog/2026-10-ai-elements):
- **Standalone `vercel/ai-elements` is being deprecated at the end of November 2026** and replaced by **AI Elements in `shadcn/ui`** (`https://ui.shadcn.com/docs/ai-elements`).
- Existing projects keep working because registry files were copied locally, and each new pattern doc includes a coding-agent migration prompt to rebuild wrappers (`conversation.tsx`, `reasoning.tsx`, etc.) onto native `shadcn/ui` primitives while preserving exports/props.

### How `shadcn/ui` AI Elements is structured (`2026-06` to `2026-10`)

Rather than a monolithic package, shadcn split agentic UI into three layers:

1. **Core registry primitives (`npx shadcn@latest add ...`)**:
   - **June 2026 (`2026-06-26`):** `message-scroller`, `message`, `bubble`, `attachment`, `marker`, plus `scroll-fade` and `shimmer` CSS utilities (shipped in `shadcn/tailwind.css`). `MessageScroller` delegates scroll anchoring, auto-follow during streaming, and prepend history preservation to the headless **`@shadcn/react`** package (`@shadcn/react/message-scroller`, `0.3.1`).
   - **August 2026:** `questionnaire` (`@shadcn/react/questionnaire`) for clarifying-question flows before an agent proceeds.
   - **October 2026 (`2026-10-14`):** `trace` (unified step list with `running`/`error`/`pending` states, shimmer, nested expandable steps, dialogs/sheets/popovers, compatible with AI SDK reasoning/tool/source parts) and `code-block` (headers, line numbers, wrapping, diffs, highlighted lines, compact tool-output size). All support Base UI, React Aria, and Radix across 8 styles.
2. **21 AI Elements patterns (`apps/v4/content/docs/ai-elements/base/`):**
   Copy-into-project compositions (no npm package), each also served as `.md` for coding agents (e.g., `https://ui.shadcn.com/docs/ai-elements/base/reasoning.md`):
   - `chain-of-thought`, `chat`, `checkpoint`, `confirmation`, `context`, `file-tree`, `inline-citation`, `message`, `model-selector`, `plan`, `prompt-input`, `queue`, `reasoning`, `sources`, `stack-trace`, `subagent`, `suggestion`, `task`, `terminal`, `test-results`, `tool`.
   - 16 lower-usage elements from `vercel/ai-elements` (`artifact`, `audio-player`, `canvas`/`node`/`edge` React Flow wrappers, `environment-variables`, `image`, `jsx-preview`, `mic-selector`/`voice-selector`, `open-in-chat`, `package-info`, `persona`, `sandbox`, `schema-display`, `snippet`, `speech-input`, `transcription`, `web-preview`) were intentionally not rebuilt and instead have documented `shadcn/ui` build recipes.
   - Official starter template: [`shadcn-ui/chatbot-template`](https://github.com/shadcn-ui/chatbot-template) (Next.js, AI SDK, `shadcn/ui`, `@shadcn/react`, `shadcn/typeset`, Vercel AI Gateway).
3. **`@shadcn/helpers` (`0.3.0`)**:
   - Open-sourced `2026-07-14` (`packages/helpers` in `shadcn-ui/ui`); peer dependencies on npm are `"ai": ">=7.0.0 <8"`, `"@tanstack/ai": ">=0.40.0 <0.41.0"`, and `"@tanstack/ai-client": ">=0.20.0 <0.21.0"`.
   - **`@shadcn/helpers/ai-sdk`** exports `createChat()` to script multi-turn conversations (`user`, `sleep`, `assistant` with `writer.stepStart()`, `writer.reasoning()`, `writer.tool()`, `writer.sourceUrl()`, `writer.text()`) and plug them into `useChat({ messages, transport })` with zero backend/API key.
   - Added **Human-in-the-Loop** support on `2026-08-12`: paused client-executed tools (`addToolOutput`) and approval-gated tools (`needsApproval: true`, `addToolApprovalResponse`, `tool-output-denied` on denial) with pure continuation callbacks.
   - **`@shadcn/helpers/tanstack-ai`** adapts the same scripted flow to TanStack AI's `useChat` connection streaming AG-UI events.

Sources: [AI Elements Docs](https://ui.shadcn.com/docs/ai-elements), [Oct 2026 Changelog](https://ui.shadcn.com/docs/changelog/2026-10-ai-elements), [June 2026 Chat Components](https://ui.shadcn.com/docs/changelog/2026-06-chat-components), [Helpers Docs](https://ui.shadcn.com/docs/helpers/ai-sdk), [`@shadcn/helpers/README.md`](https://github.com/shadcn-ui/ui/blob/main/packages/helpers/README.md).

---

## 3. UI SDK (`vercel-labs/ui`) — the new agent-first SDK

While nothing is named `"shadcn sdk"`, **`shadcn`** is actively developing **UI SDK** under Vercel Labs ([`vercel-labs/ui`](https://github.com/vercel-labs/ui), [`https://ui-sdk.dev`](https://ui-sdk.dev)). Commits in `vercel-labs/ui` are authored by `shadcn`, and the `shadcn` CLI already contains an early `ui-sdk` base (`packages/shadcn/src/commands/init.ts` lists `(base, radix, aria, ui-sdk)` and `apps/v4/registry/bases/ui-sdk` received active `fix(ui-sdk)` commits on `2026-12-07`, though `cli.mdx` does not yet document `ui-sdk`).

### Key capabilities (verified in repo docs & npm)

1. **Cross-framework behavioral primitives (`@ui-sdk/core` `0.1.0-beta.25`):**
   - Encapsulates focus recovery, roving focus, typeahead, keyboard navigation, selection, dismissal, popups, drag-and-drop, and ARIA attributes via `definePrimitive({ name, state, api, slots })`.
   - Framework adapters (`@ui-sdk/react`, `@ui-sdk/vue`, `@ui-sdk/svelte`, `@ui-sdk/solid`, `@ui-sdk/web`, `@ui-sdk/angular`) expose `createParts()` and per-component entrypoints (e.g., `@ui-sdk/react/button`, `@ui-sdk/react/dialog`).
2. **Agent-first authoring + testing:**
   - Dedicated agent skill (`npx skills@latest add vercel-labs/ui --skill ui-sdk`, also bundled inside `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md`), version-matched Markdown docs inside the package, and a testing kit so coding agents can synthesize custom accessible primitives.
3. **Runtime agent bridge + WebMCP (`@ui-sdk/react/agent`):**
   - `createAgent()` exposes `agent.snapshot()` (components, semantic labels, current state, available actions), `agent.query()`, and `agent.act({ steps })` so an AI agent operates UI controls directly through component APIs (triggering normal change callbacks with `source: "agent"`, gated by an `allow` permission callback and `data-agent-confirm` markers) instead of pixel/DOM-clicking via browser automation.
   - `registerTools(agent, { allow })` registers `snapshot`, `query`, and `act` onto the browser's `document.modelContext.registerTool` (**WebMCP**) API with MCP tool annotations (`readOnlyHint`, `untrustedContentHint`, `consequentialHint`).
   - Vercel's self-reported React benchmark (`benchmarks/agent` in `vercel-labs/ui`) compares UI SDK's agent bridge against browser-tool control on Base UI / Ark UI: 2 vs. 17–19 tool calls, 21.8k vs. 291.1k–330.3k tokens, 13 s vs. 56–58 s.
4. **Styling independence:**
   - Unstyled by default with `data-slot` and state attributes (`data-open`, `data-pressed`, `data-disabled`, `data-side`). Explicitly supports **plain CSS, CSS Modules, Tailwind CSS, or an optional `@ui-sdk/core/web.css` baseline** (`apps/docs/content/docs/react/styling-and-animation.mdx`).

Sources: [`vercel-labs/ui` README](https://github.com/vercel-labs/ui/blob/main/README.md), [Built for Agents](https://github.com/vercel-labs/ui/blob/main/apps/docs/content/docs/agents/index.mdx), [WebMCP Docs](https://github.com/vercel-labs/ui/blob/main/apps/docs/content/docs/agents/connect-an-agent/webmcp.mdx), [React Installation](https://github.com/vercel-labs/ui/blob/main/apps/docs/content/docs/react/installation.mdx), [Styling and Animation](https://github.com/vercel-labs/ui/blob/main/apps/docs/content/docs/react/styling-and-animation.mdx).

---

## 4. Compatibility & fit for FrontierRadar (`ai-model-bulletin`)

### Current FrontierRadar baseline (verified in repo)

- **Framework & tooling (`package.json`):** `react` `^19.2.8`, `react-dom` `^19.2.8`, `@types/react` `^19.2.17`, `vite` `^8.2.0`, `@vitejs/plugin-react` `^6.0.4`, `typescript` `~6.0.2`.
- **Styling (`src/index.css`, `src/styles/utilities.css`, component `.css` files):** Hand-crafted CSS custom properties (`--bg-primary`, `--text-primary`, `[data-theme='light']`, `--radius-*`, `--shadow-*`) plus scoped `.u-*` helper classes (`body .u-flex`, `body .u-gap-2`, etc.). **No Tailwind CSS** is installed.
- **Project structure (`vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`):** No `components.json`, no `@/*` path alias in TypeScript or Vite config.
- **Performance constraint (`scripts/checkBundleBudget.mjs`):** Hard **200 kB gzipped** budget on the initial payload (`dist/.vite/manifest.json` entry chunk + static imports).

### Fit matrix

| Tool / Package | Works without Tailwind? | React 19 + Vite 8 fit | FrontierRadar verdict |
|---|---|---|---|
| **`shadcn` CLI + MCP + `shadcn` Skill** | **No** (expects `components.json`, Tailwind v4/v3, `@/*` alias; Vite guide specifies `tailwindcss` + `@tailwindcss/vite`) | Vite template supported (`npx shadcn@latest init -t vite`), but requires adding Tailwind CSS | **Low fit today.** Only adopt if FrontierRadar decides to adopt Tailwind CSS + `components.json`. |
| **`shadcn/ui` AI Elements (`trace`, `code-block`, 21 patterns)** | **No** (all component registry files use Tailwind utility classes, `cn()`, and `shadcn/tailwind.css` utilities like `shimmer`/`scroll-fade`) | Copy-into-project code works in Vite, but requires Tailwind v4 + Base UI/Radix + `ai` SDK (`useChat`) for full patterns | **Not needed today / high styling friction.** FrontierRadar has no chat/agent execution surface yet; adding Tailwind just for these would split the existing CSS system unless migrating holistically. |
| **`@shadcn/helpers` (`0.3.0`)** | **Yes** (pure TS utility, no CSS) | Peer deps require `ai` (`>=7 <8`) or `@tanstack/ai` (`>=0.40 <0.41`) | **Not applicable yet.** Useful only if building offline/deterministic AI SDK chat demos or tests. |
| **`@shadcn/react` (`0.3.1`)** | **Yes** (headless/unstyled) | Peer dep `react >= 19` (matches `19.2.8`); Vite compatible | **Conditional fit.** Clean if FrontierRadar ever adds a streaming chat/thread (`message-scroller`) or interactive questionnaire (`questionnaire`) while keeping custom CSS. |
| **UI SDK (`@ui-sdk/core` + `@ui-sdk/react`, `0.1.0-beta.25`)** | **Yes** (explicitly supports CSS Modules & plain CSS via `data-slot` and `data-*` attributes) | Peer deps `react >= 19` and `@types/react >= 19.2.10` (both satisfied: `19.2.8` & `19.2.17`); Vite CSP/CSS docs included | **Most aligned conceptually, but premature today.** Wait for `0.1.0-beta` stabilization; only adopt if FrontierRadar wants agent-drivable UI (`createAgent` / WebMCP) or headless primitives without adding Tailwind, and verify any static import against the 200 kB gzip initial bundle budget. |

### Caveats

- **Pre-release status:** `@ui-sdk/core` and `@ui-sdk/react` are in beta (`0.1.0-beta.25` as of `2026-12-10`), and `shadcn` CLI's `--base ui-sdk` integration is actively receiving bug fixes (`2026-12-07`) and is not yet listed in `cli.mdx`.
- **No live backend/AI SDK in repo:** FrontierRadar currently ships static/Supabase-backed model data and comparison views (`src/data/`, `src/components/`) with zero `ai` or `@tanstack/ai` dependency, so agentic chat/trace UIs would only apply to future interactive assistant features.
