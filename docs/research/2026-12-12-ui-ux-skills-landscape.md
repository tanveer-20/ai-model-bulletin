# UI/UX AI Coding-Agent Skills & Companion MCP/Plugin Landscape

**Date:** 2026-12-12
**Scope:** Evaluation of open-source UI/UX coding-agent skills, registries, and companion MCP servers/plugins currently on the market, benchmarked against what is already installed in FrontierRadar (`.agents/skills/`) and grounded in FrontierRadar's technical stack and gates.
**Method:** Every claim below is traced to primary sources — official GitHub repositories, vendor documentation, the Agent Marketplace catalog, and direct inspection of this repository's configuration (`package.json`, `scripts/checkBundleBudget.mjs`, `src/index.css`, `docs/features/*`, `.agents/skills/`, `.codex/hooks.json`, and `skills-lock.json`). Where a source did not expose exact numeric metrics (such as live `skills.sh` install counts) in this session's lookups, no figures are extrapolated.

---

## Headline recommendation

1. **Keep and finish activating `pbakaus/impeccable` — it is already the strongest full-lifecycle UI/UX skill on the market, and FrontierRadar already has v4.5.2 installed in `.agents/skills/impeccable/`.** However, its persistent context layer is not yet initialized: `PRODUCT.md` and `DESIGN.md` do not exist at the repo root, and `.impeccable/config.json` has not been created, even though `.codex/hooks.json` already wires the post-edit and stop design hooks. Running `$impeccable init` and `$impeccable document` (which emits a Google Stitch–compatible `DESIGN.md`) gives FrontierRadar durable visual governance with zero new dependencies.
2. **Add two lightweight, zero-runtime-bloat skills from `vercel-labs/agent-skills` (MIT):**
   - `web-design-guidelines` — fast, terse `file:line` accessibility, focus, form, and interaction audits that complement Impeccable's UX critique and FrontierRadar's `@axe-core/playwright` CI gate.
   - `vercel-composition-patterns` — explicit React 19 composition rules (compound components, avoiding boolean prop proliferation, `use()` over `useContext`, dropping `forwardRef`) tailored to React 19 without imposing Next.js idioms. (By contrast, skip or selectively filter `vercel-react-best-practices` if Next.js SSR rules create noise in a Vite SPA, though its bundle-size and re-render sections remain relevant.)
3. **Add `GoogleChrome/modern-web-guidance` (Apache-2.0) and `emilkowalski/skills` (MIT) selectively for CSS/motion craft:** FrontierRadar intentionally uses hand-authored CSS custom properties (`src/index.css`, `src/styles/utilities.css`) rather than Tailwind CSS or a component library. Modern Web Guidance steers agents toward native web platform features (Popover API, CSS Anchor Positioning, Container Queries, View Transitions) that keep JS bundle weight low under the **200 kB gzipped** initial budget (`scripts/checkBundleBudget.mjs`), while `emilkowalski/skills` sharpens micro-interaction easing and respects `prefers-reduced-motion`.
4. **Skip component-registry MCPs (`shadcn`, `magicui`, `21st-dev/magic-mcp`) and `ibelick/skills` (`baseline-ui`) unless migrating to Tailwind:** All of them assume Tailwind CSS and/or `components.json` registries, which conflicts with FrontierRadar's documented non-Tailwind utility architecture (`docs/features/2026-10-21-utility-layer.md`).
5. **Treat visual-reference and runtime MCPs (`Figma`, `Mobbin`, `Google Stitch`, `Chrome DevTools MCP`) as optional workflow companions:**
   - Use **Chrome DevTools Plugin / `chrome-devtools-mcp`** (or Antigravity's built-in browser tools alongside the existing Playwright visual + axe suite) for live DOM/computed-style/Core Web Vitals checks.
   - Add **Mobbin** (`antigravity-plugins-partners/plugin/mobbin`, requires paid Pro/Team/Enterprise) only if doing major greenfield surface redesigns needing shipped-app pattern references; add **Figma** (`antigravity-plugins-partners/plugin/figma`) only if maintaining Figma design files.

---

## Repository Baseline: What Is Already Installed

Before adding external tools, an inventory of `ai-model-bulletin` shows:

| Item | Current State in Repo | Notes |
|---|---|---|
| `pbakaus/impeccable` | **Installed** at `.agents/skills/impeccable/` (`SKILL.md` metadata `version: 4.5.2`; binary `scripts/VERSION` `0.1.14`) | Wired into `.codex/hooks.json` (`PostToolUse` on `Edit\|Write\|apply_patch` and `Stop` deep pass). `src/index.css` already carries the header `FrontierRadar Design System • Impeccable Craft Standard`. **Gap:** `PRODUCT.md`, `DESIGN.md`, and `.impeccable/config.json` do not exist yet, and `impeccable` is not recorded in `skills-lock.json`. |
| Other `.agents/skills/*` | **38 skills** tracked in `skills-lock.json` (`mattpocock/skills`) | Engineering & product workflow skills (`tdd`, `code-review`, `codebase-design`, `prototype`, `diagnosing-bugs`, `research`, `grilling`, etc.). None of these are UI/UX visual design skills. |
| Frontend stack (`package.json`) | Vite `^8.2.0`, React `^19.2.8`, `lucide-react` `^1.31.0`, `react-tweet` `^3.3.1`, `@supabase/supabase-js` `^2.109.0` | **No Tailwind CSS**, **no `components.json`**, **no UI component framework**. Styling uses CSS custom properties (`src/index.css`), component/app CSS (`src/App.css`, `CompareMatrix.css`), and a token-backed `.u-*` utility layer (`src/styles/utilities.css`). |
| Quality & bundle gates | `npm run build`, `npm run bundle:budget` (200 kB gzipped initial closure), `npm run lint` (`oxlint`), `npm run test` (`vitest`), `npm run e2e` (`@playwright/test`), `npm run a11y` (`@axe-core/playwright`) | E2E runs desktop (`1440×900`) and mobile (`390×844`) across dark and light themes; visual snapshots enforce `maxDiffPixels: 0` (`docs/features/2026-10-22-ui-final-sweep.md`). |

---

## Comparison Matrix

| Tool / Skill | Kind | Primary Scope | Stack Assumptions | License & Cost | FrontierRadar Fit |
|---|---|---|---|---|---|
| **`pbakaus/impeccable`** | Skill + CLI + Hooks + Live Browser Mode | Full lifecycle: `init`, `shape`, `document` (`DESIGN.md`), `critique`, `audit`, `polish`, `distill`, `harden`, `live`/`generate` | Framework-agnostic (web + native); detects `.tsx`/`.css` | **Apache-2.0** (Free) | **Already installed (v4.5.2)**; core backbone — just needs `init` + `document` |
| **`anthropics/skills` (`frontend-design`)** | Skill (`SKILL.md`) | Anti-slop aesthetic direction, compact design-token plan, layout & typography craft | Framework-agnostic | **Apache-2.0** (Free) | **Redundant with Impeccable** (Impeccable supersedes its scope with hooks, commands, and `DESIGN.md`) |
| **`vercel-labs/agent-skills` (`web-design-guidelines`)** | Skill (`SKILL.md` + live rule fetch) | Code-level UX, focus, keyboard, ARIA, form, and interaction audit (`file:line`) | Web / HTML / React | **MIT** (Free) | **Strong complement** — fast pre-commit / review pass before `npm run a11y` |
| **`vercel-labs/agent-skills` (`vercel-composition-patterns`)** | Skill (`SKILL.md`) | React 19 component architecture, compound components, context interfaces, avoiding boolean props | React 18/19 | **MIT** (Free) | **Strong fit** — directly matches React `^19.2.8` in `package.json` |
| **`vercel-labs/agent-skills` (`vercel-react-best-practices`)** | Skill (`SKILL.md`) | React & Next.js perf: waterfalls, bundle size, SSR, re-renders | React + heavily Next.js oriented | **MIT** (Free) | **Partial fit** — bundle & re-render rules apply; SSR/Next.js sections are noise in Vite SPA |
| **`nextlevelbuilder/ui-ux-pro-max-skill`** | Skill + Python BM25 DB + CLI | Searchable style/palette/font-pairing database (`MASTER.md` generator) | Multi-stack (Tailwind/React/Flutter/etc.); requires Python for `search.py` | **MIT** (Free) | **Low fit** — oriented around greenfield style generation rather than preserving an established token system |
| **`GoogleChrome/modern-web-guidance`** | Skill + CLI (`legacy-scan`) | Native web platform APIs (Popover, Anchor Positioning, View Transitions, Container Queries) + Baseline support | Vanilla Web Platform / CSS / HTML | **Apache-2.0** (Free) | **High fit** — helps replace JS weight with zero-kB native CSS/HTML features |
| **`emilkowalski/skills`** | Skill (`SKILL.md`) | Micro-interaction design, easing curves, transition timing, surface polish | Web UI / CSS / React | **MIT** (Free) | **Good fit** — complements FrontierRadar's `--transition-*` tokens and `prefers-reduced-motion` |
| **`ibelick/skills` (`baseline-ui`, etc.)** | Skill (`SKILL.md`) | Tailwind CSS rules, Radix/Base UI primitives, motion perf, `extract-taste` | Tailwind CSS + headless primitives | **MIT** (Free) | **Poor fit** — Tailwind-centric; FrontierRadar rejected Tailwind (`2026-10-21-utility-layer.md`) |
| **`shadcn` Skill + MCP (`shadcn-ui/ui`)** | Skill + MCP Server | Search/install shadcn registry components (`components.json`) & semantic Tailwind tokens | Tailwind CSS + `components.json` | **MIT** (Free) | **Not applicable** unless FrontierRadar adopts Tailwind + shadcn |
| **`Magic UI` MCP (`@magicuidesign/mcp`)** | MCP Server | Animated React/Tailwind marketing/landing components | Tailwind CSS + Framer Motion / React | **MIT** (OSS) / Paid Pro | **Not applicable** — Tailwind + motion deps threaten 200 kB bundle budget |
| **`21st.dev` Magic MCP (`@21st-dev/magic`)** | MCP Server | AI-generated UI component registry & snippets | React + Tailwind CSS | **ISC** (with hosted API limits/tiers) | **Not applicable** — encourages copy-paste Tailwind blocks over local design tokens |
| **`Mobbin` Plugin + MCP (`mobbin/skills`)** | Antigravity Plugin + Remote MCP + Skills | Search 600,000+ real shipped app screens, flows, and sections (`redesign-screen`) | Framework-agnostic (adapts to project design system) | **MIT** (`mobbin/skills`); **Paid Mobbin Pro (\$10/mo annual) / Team / Enterprise** required for MCP | **Optional** — valuable only for major UX redesigns where real-app precedents are needed |
| **`Figma` Plugin + MCP** | Antigravity Plugin + Remote/Desktop MCP | Read Figma frames/variables/Code Connect; write UI back to Figma canvas | Framework-agnostic | Proprietary service; Starter/View limited to **6–20 calls/mo**; Full/Dev seat needed for Tier-1 limits & write/Code Connect | **Not needed unless** FrontierRadar adopts a Figma source of truth |
| **`Google Stitch` (`google-labs-code/stitch-skills`)** | MCP Server + Skills (`DESIGN.md` spec) | Prompt/image-to-UI generation, multi-page `stitch-loop`, `DESIGN.md` bidirectional sync | React / Vite / HTML / shadcn | **Apache-2.0** (`stitch-skills`) | **Schema synergy only** — Impeccable's `document` command already writes Stitch-compatible `DESIGN.md` |
| **`ChromeDevTools/chrome-devtools-mcp`** | MCP Server + Skills | Live Chrome inspection, DOM/CSS telemetry, Lighthouse a11y/perf/SEO, Core Web Vitals | Any web app | **Apache-2.0** (Free) | **Good runtime companion** (alongside existing Playwright + axe-core CI suite) |
| **`microsoft/playwright-mcp`** | MCP Server | Accessibility-tree browser automation & verification | Any web app | **Apache-2.0** (Free) | **Overlap** — FrontierRadar already has `@playwright/test` + Antigravity browser tools |
| **`dequelabs/axe-mcp-server-public`** | MCP Server | Live `axe-core` WCAG scanning and remediation inside agent loop | Any web app | **Proprietary** (requires Deque Axe DevTools subscription/API key) | **Unnecessary** — repo already runs `@axe-core/playwright` locally (`npm run a11y`) for free |

---

## Primary-Source Deep Dives

### 1. Design Craft, Critique & Governance Skills

#### `pbakaus/impeccable` (Already Installed)
- **Primary sources:** [GitHub (`pbakaus/impeccable`)](https://github.com/pbakaus/impeccable), [impeccable.style](https://impeccable.style/), and local checkout at [`.agents/skills/impeccable/SKILL.md`](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/.agents/skills/impeccable/SKILL.md)
- **License:** Apache-2.0
- **Install command:** `npx impeccable install` (interactive CLI) or `npx skills add pbakaus/impeccable`
- **Scope:** End-to-end UX/UI lifecycle across 20+ specialized commands (`init`, `shape`, `document`, `extract`, `critique`, `audit`, `polish`, `bolder`, `quieter`, `distill`, `harden`, `onboard`, `animate`, `colorize`, `typeset`, `layout`, `delight`, `overdrive`, `clarify`, `adapt`, `optimize`, `live`, `generate`), plus a compiled native detector binary (`impeccable.exe`) wired into agent hooks and a hot-swapping browser variant overlay (`live` / `generate`).
- **Strengths:**
  - Deepest operational workflow of any UI skill: separates *modes* (`Operate`, `Persuade`, `Read`, `Experience`), persists strategic and visual truth in `PRODUCT.md` and Stitch-compatible `DESIGN.md`, and enforces a deterministic anti-slop floor (`reference/craft-floor.md`) via `PostToolUse` and `Stop` hooks.
  - `critique` enforces dual-subagent isolation (design review + detector/browser evidence) to prevent anchoring bias (`reference/critique.md`).
  - `audit` scores 5 technical dimensions (Accessibility, Performance, Theming, Responsive, Anti-patterns) from 0–4 without mutating code.
- **Limitations:**
  - Large skill footprint (many reference files and a native helper binary); requires `init` / `document` so it does not prompt for missing `PRODUCT.md` / `DESIGN.md` context on new surfaces.
  - Live variant mode (`live`) requires a running HMR dev server and local non-sandboxed localhost access.

#### `anthropics/skills` — `frontend-design`
- **Primary sources:** [GitHub (`anthropics/skills/skills/frontend-design`)](https://github.com/anthropics/skills/tree/main/skills/frontend-design)
- **License:** Apache-2.0
- **Install command:** `npx skills add https://github.com/anthropics/skills --skill frontend-design` (or `/plugin marketplace add anthropics/skills` in Claude Code)
- **Scope:** Single `SKILL.md` instructing the agent to act as a boutique design-studio lead: clarify target audience and primary job, select a distinct aesthetic direction, draft a compact 4–6 color token + typography + wireframe plan, check against AI clichés, and self-verify responsiveness, focus states, and `reduced-motion`.
- **Strengths:** Lightweight, zero-dependency, battle-tested baseline on `skills.sh` for greenfield builds where you want strong aesthetic POV with minimal context overhead.
- **Limitations:** Pure prompt instructions — no persistent `PRODUCT.md`/`DESIGN.md` project memory, no automated post-edit detector hook, no scored heuristic audit, and no live browser variant mode. Mostly superseded in projects already running `pbakaus/impeccable`.

#### `nextlevelbuilder/ui-ux-pro-max-skill`
- **Primary sources:** [GitHub (`nextlevelbuilder/ui-ux-pro-max-skill`)](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
- **License:** MIT
- **Install command:** `npm install -g ui-ux-pro-max-cli` followed by `uipro init --ai <client>`
- **Scope:** Bundles a local searchable knowledge base (UI styles, industry palettes, Google Font pairings, chart types, GSAP presets, UX/a11y rules, multi-stack guides) queried via a bundled Python BM25 script (`search.py`) to generate a `MASTER.md` design system before coding.
- **Strengths:** Helpful when starting an unfamiliar vertical from scratch (e.g., picking chart types, palettes, or font pairings for a brand-new SaaS/landing concept).
- **Limitations:** Adds Python + CLI overhead (`search.py`); optimized for generating new aesthetic directions (`MASTER.md`) rather than auditing or refining an existing custom CSS codebase with strict token discipline.

#### `emilkowalski/skills` & `ibelick/skills` (Design Engineering & Motion)
- **Primary sources:** [GitHub (`emilkowalski/skills`)](https://github.com/emilkowalski/skills), [GitHub (`ibelick/skills`)](https://github.com/ibelick/skills), [skills.sh (`baseline-ui`)](https://skills.sh)
- **License:** MIT (both repositories)
- **Install commands:**
  - `npx skills@latest add emilkowalski/skills`
  - `npx skills add ibelick/skills`
- **Scope:**
  - `emilkowalski/skills` focuses on UI craft and fluid motion (`emil-design-eng` / `animate`): selecting appropriate `ease-out` curves, durations, GPU-friendly properties, and subtle translucent borders/shadows.
  - `ibelick/skills` (`baseline-ui`, `fixing-motion-performance`, `extract-taste`) enforces Tailwind CSS conventions, accessible headless primitives (Radix / React Aria / Base UI), `tabular-nums`, `text-balance`, `h-dvh`, and motion-jank fixes.
- **Strengths:** High signal-to-noise ratio from practicing design engineers; very small context footprint.
- **Limitations:** `ibelick/skills` (`baseline-ui`) assumes Tailwind CSS and Radix/Base UI utility classes; `emilkowalski/skills` is focused narrowly on motion and visual micro-detail rather than full IA or accessibility audits.

---

### 2. Framework, Accessibility & Web-Platform Engineering Skills

#### `vercel-labs/agent-skills` & `skills.sh`
- **Primary sources:** [GitHub (`vercel-labs/agent-skills`)](https://github.com/vercel-labs/agent-skills), [GitHub (`vercel-labs/web-interface-guidelines/blob/main/command.md`)](https://github.com/vercel-labs/web-interface-guidelines/blob/main/command.md), [skills.sh](https://skills.sh/)
- **License:** MIT
- **Install commands:**
  - `npx skills add vercel-labs/agent-skills --skill web-design-guidelines`
  - `npx skills add vercel-labs/agent-skills --skill vercel-composition-patterns`
  - `npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices`
- **Scope:**
  - `web-design-guidelines`: Fetches Vercel's live `command.md` ruleset at audit time and reports terse `file:line` findings on semantics, ARIA, focus visibility, form labels/errors, anti-patterns (e.g., `transition: all`), and interactions.
  - `vercel-composition-patterns`: Architecture rules for scalable React 18/19 components — compound components, explicit variant components instead of boolean-prop explosion, lifted provider state with `{ state, actions, meta }` context interfaces, `children` over render props, and React 19 `use()` / ref-as-prop patterns.
  - `vercel-react-best-practices`: Prioritized performance checklist (Critical: async waterfalls, bundle size; High: server-side perf; Medium/Low: client fetching, re-renders, DOM/JS micro-optimizations).
- **Strengths:** Zero-bloat Markdown rulesets; `web-design-guidelines` produces fast, grep-friendly `file:line` audit output ideal for PR/code review; `vercel-composition-patterns` directly reflects React 19 idioms.
- **Limitations:** `web-design-guidelines` pulls `command.md` dynamically (requires network access at review time unless cached locally); `vercel-react-best-practices` leans heavily toward Next.js App Router/RSC patterns that do not apply to a client-only Vite SPA.

#### `GoogleChrome/modern-web-guidance`
- **Primary sources:** [GitHub (`GoogleChrome/modern-web-guidance`)](https://github.com/GoogleChrome/modern-web-guidance)
- **License:** Apache-2.0
- **Install command:** `npx modern-web-guidance@latest install` or `npx skills add GoogleChrome/modern-web-guidance` (also `npx modern-web-guidance@latest legacy-scan` for scanning existing code)
- **Scope:** Curated web-platform skills and Baseline browser-compatibility guidance covering modern native APIs (Popover API, `<dialog>` top-layer animations, CSS Anchor Positioning, View Transitions, Container Queries, scroll-driven animations).
- **Strengths:** Directly counteracts LLM bias toward legacy JS polyfills and heavy third-party UI packages; helps keep bundle size small by substituting native HTML/CSS capabilities.
- **Limitations:** Covers platform APIs and modern CSS/HTML mechanics rather than product UX, copywriting, or React state architecture.

---

### 3. Component Registry MCPs (Tailwind / React Ecosystem)

#### `shadcn` Official Skill & MCP (`shadcn-ui/ui`)
- **Primary sources:** [Official MCP Docs (`ui.shadcn.com/docs/mcp`)](https://ui.shadcn.com/docs/mcp), [GitHub (`shadcn-ui/ui`)](https://github.com/shadcn-ui/ui)
- **License:** MIT
- **Install commands:**
  - Skill: `npx skills add shadcn/ui`
  - MCP: `npx shadcn@latest mcp init --client <claude|cursor|vscode|codex|opencode>`
- **Scope:** Detects `components.json`, reads project config (`npx shadcn@latest info --json`), searches official and custom/third-party registries, and installs source-owned Radix/Base UI + Tailwind components using semantic tokens (`bg-primary`, `text-muted-foreground`).
- **Strengths:** Best-in-class grounding if your stack is Tailwind + shadcn/ui — prevents hallucinated props and outdated imports.
- **Limitations:** Tightly coupled to `components.json` and Tailwind CSS.

#### `Magic UI` MCP (`@magicuidesign/mcp`) & `21st.dev` Magic MCP (`@21st-dev/magic`)
- **Primary sources:** [Magic UI MCP Docs](https://magicui.design/docs/mcp), [GitHub (`21st-dev/magic-mcp`)](https://github.com/21st-dev/magic-mcp)
- **License:** Magic UI OSS is MIT (Pro blocks are commercial); `21st-dev/magic-mcp` is ISC (hosted service tiers apply).
- **Install commands:**
  - Magic UI: `pnpm dlx @magicuidesign/cli@latest install <client>` (or `npx -y @magicuidesign/mcp@latest`)
  - 21st.dev: `@21st-dev/magic` via MCP config (`mcpServers`)
- **Scope:** Registry lookup and generation of animated Tailwind/React marketing components (bento grids, marquees, hero effects).
- **Limitations:** Focused on flashy marketing/SaaS landing aesthetics, Tailwind CSS, and animation library dependencies (`framer-motion`/`motion`), which work against lean data-dense product UIs and strict bundle budgets.

---

### 4. Design-Reference, Design-Tool & Runtime Inspection MCPs / Plugins

#### `Mobbin` Plugin + MCP (`mobbin/skills`)
- **Primary sources:** [Mobbin MCP Docs (`mobbin.com`)](https://mobbin.com), [GitHub (`mobbin/skills`)](https://github.com/mobbin/skills), Antigravity Marketplace (`antigravity-plugins-partners/plugin/mobbin`)
- **License & Pricing:** `mobbin/skills` repo is **MIT**; the remote MCP server (`https://api.mobbin.com/mcp`, Streamable HTTP + OAuth, 60 req/min) requires a **paid Mobbin Pro (\$10/mo billed annually or \$15/mo quarterly), Team (\$16/seat/mo annual), or Enterprise plan**. Free Mobbin accounts do not include MCP access.
- **Install command:** Antigravity Marketplace (`antigravity-plugins-partners/plugin/mobbin`), or `claude plugin marketplace add mobbin/skills` + `claude plugin install mobbin@mobbin`, or configure remote MCP `https://api.mobbin.com/mcp`.
- **Scope:** Read-only search (`search_screens`, `search_flows`, `search_sections`) over 600,000+ real shipped mobile and web screens, paired with skills (`best-practices`, `search`, `redesign-screen`) that instruct the agent to translate real-world layout patterns into your project's own design system.
- **Strengths:** Solves the "blank canvas / generic layout" problem with real production precedents rather than synthetic templates.
- **Limitations:** Paid subscription required; returns visual/structural inspiration rather than code-level accessibility or performance verification.

#### `Figma` Plugin + MCP
- **Primary sources:** [Figma MCP Server Docs (`developers.figma.com/docs/figma-mcp-server/`)](https://developers.figma.com/docs/figma-mcp-server/), Antigravity Marketplace (`antigravity-plugins-partners/plugin/figma`)
- **License & Plan Limits:** Proprietary SaaS. Remote server (`https://mcp.figma.com/mcp`) and Desktop Dev Mode server (`http://127.0.0.1:3845/mcp`). Starter/View/Collab seats are read-only and heavily rate-limited (documented cap of **6–20 tool calls/month**); Pro/Org/Enterprise Dev or Full seats get Tier-1 REST limits, **Full seat** is required to write back to non-draft Figma canvases, and **Org/Enterprise** is generally required for Code Connect mappings.
- **Install command:** Antigravity Marketplace (`antigravity-plugins-partners/plugin/figma`), `claude plugin install figma@claude-plugins-official`, or HTTP MCP `https://mcp.figma.com/mcp`.
- **Strengths:** Authoritative structured design-context extraction (`get_design_context`, variables, auto-layout, Code Connect) and bidirectional code-to-canvas sync when a team designs in Figma first.
- **Limitations:** Adds no value if the project iterates directly in code without Figma files; strict seat/rate limits on free tiers.

#### `Google Stitch` (`google-labs-code/stitch-skills` & `DESIGN.md`)
- **Primary sources:** [Google Stitch MCP Docs (`stitch.withgoogle.com/docs/mcp/setup`)](https://stitch.withgoogle.com/docs/mcp/setup), [GitHub (`google-labs-code/stitch-skills`)](https://github.com/google-labs-code/stitch-skills)
- **License:** `stitch-skills` is **Apache-2.0**; Stitch is a Google Labs service.
- **Install command:** `npx skills add google-labs-code/stitch-skills` + Stitch MCP configuration.
- **Scope:** Prompt/image-to-screen generation (`stitch-design`), code export (`stitch-build`), multi-page generation loops (`stitch-loop`), and the open `DESIGN.md` format for bidirectional design-token sync.
- **Strengths:** Useful for rapid visual prototyping in Stitch and keeping tokens aligned via `DESIGN.md`.
- **Limitations:** FrontierRadar already achieves `DESIGN.md` compatibility through Impeccable's `$impeccable document` command without needing Stitch as an external generator.

#### Runtime Inspection & Accessibility MCPs (`chrome-devtools-mcp`, `playwright-mcp`, `axe-mcp-server-public`)
- **Primary sources:** [GitHub (`ChromeDevTools/chrome-devtools-mcp`)](https://github.com/ChromeDevTools/chrome-devtools-mcp), [GitHub (`microsoft/playwright-mcp`)](https://github.com/microsoft/playwright-mcp), [GitHub (`dequelabs/axe-mcp-server-public`)](https://github.com/dequelabs/axe-mcp-server-public), Antigravity Marketplace (`antigravity-plugins-official/plugin/chrome-devtools-plugin`)
- **Licenses:** `chrome-devtools-mcp` (**Apache-2.0**), `playwright-mcp` (**Apache-2.0**), `axe-mcp-server-public` (**Proprietary**; requires Deque Axe DevTools subscription/API key).
- **Install commands:**
  - `npx chrome-devtools-mcp@latest` (or Antigravity Marketplace `chrome-devtools-plugin`)
  - `npx @playwright/mcp@latest`
- **Strengths & Limitations:** `chrome-devtools-mcp` adds live CDP telemetry, Core Web Vitals traces, console/network inspection, and Lighthouse runs. `playwright-mcp` interacts deterministically via accessibility trees. `dequelabs/axe-mcp-server-public` is redundant and commercial compared to FrontierRadar's existing free `@axe-core/playwright` suite (`npm run a11y`).

---

## Fit for FrontierRadar & Recommended Action Plan

FrontierRadar's UI architecture has three defining constraints observed in `package.json` and `docs/features/`:
1. **Tokenized CSS + custom `.u-*` utility layer, no Tailwind** (`src/index.css`, `src/styles/utilities.css`, `docs/features/2026-10-21-utility-layer.md`).
2. **Hard 200 kB gzipped initial payload budget** (`scripts/checkBundleBudget.mjs`).
3. **Zero-pixel visual regression + dual-theme `axe-core` accessibility gate** (`tests/e2e/a11y.spec.ts`, `tests/e2e/visual.spec.ts`).

Based on those constraints, the recommended setup is a **lean 4-skill core** (no bloated component registries, no redundant paid a11y servers):

1. **Initialize the already-installed `impeccable` context (highest ROI, zero install):**
   - Run `$impeccable init` and `$impeccable document` to create `PRODUCT.md` and `DESIGN.md` from `src/index.css` / `src/styles/utilities.css` / `docs/features/2026-10-22-ui-final-sweep.md`, locking in FrontierRadar's semantic-color discipline and neutral-grey dark/light tokens.
   - Verify `.codex/hooks.json` works cleanly with `.impeccable/config.json` so detector feedback does not drift on future edits.
2. **Install `vercel-labs/agent-skills` (`web-design-guidelines` + `vercel-composition-patterns`):**
   ```bash
   npx skills add vercel-labs/agent-skills --skill web-design-guidelines --skill vercel-composition-patterns
   ```
   - Gives React 19 component-architecture guidance and fast `file:line` UX/a11y code audits before running `npm run a11y` and `npm run e2e`.
3. **Install `GoogleChrome/modern-web-guidance` (and optionally `emilkowalski/skills`):**
   ```bash
   npx skills add GoogleChrome/modern-web-guidance
   npx skills add emilkowalski/skills
   ```
   - Keeps new interactive surfaces (popovers, dialogs, responsive tables, transitions) lightweight using native CSS/HTML features rather than adding runtime dependencies that risk the 200 kB initial bundle budget.
4. **Add `chrome-devtools-plugin` (only when live Lighthouse/CWV profiling is needed):**
   - Available in the Antigravity Marketplace (`antigravity-plugins-official/plugin/chrome-devtools-plugin`) for Core Web Vitals and Lighthouse traces beyond what Playwright smoke/a11y/visual specs already cover.
5. **Defer `Mobbin`, `Figma`, `shadcn`, `Magic UI`, and `ui-ux-pro-max`:**
   - Do not install `shadcn`, `Magic UI`, `21st.dev`, or `ibelick/skills` unless the repo explicitly adopts Tailwind CSS.
   - Only add `Mobbin` (`antigravity-plugins-partners/plugin/mobbin`) if doing a greenfield UX overhaul with an active Mobbin Pro/Team seat, or `Figma` (`antigravity-plugins-partners/plugin/figma`) if introducing Figma design specs.
