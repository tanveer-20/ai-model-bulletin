# Benchmark Sources & Automated Ingestion Architecture for FrontierRadar CI (Option B)

**Date:** 2026-12-12  
**Status:** Research complete (all live endpoints, schemas, and datasets verified on 2026-12-11 / 2026-12-12)  
**Target Pipeline:** Scheduled CI (`scripts/autoUpdate.ts` / `.github/workflows/auto-update.yml`) -> Supabase (`external_benchmarks`) -> Committed Snapshot (`src/data/liveSyncedCatalog.json`)

---

## Executive Summary

An audit of seven public benchmark sources against FrontierRadar's domain model (`src/domain/types.ts`, `src/domain/ingest/benchmarks.ts`, [ADR 0002](../adr/0002-unpublished-numbers-are-unknown.md), and [ADR 0006](../adr/0006-who-writes-the-catalogue.md)) reveals two foundational realities:

1. **Three zero-secret, zero-Cloudflare primary sources cover FrontierRadar's active benchmarks with daily/weekly freshness in December 2026:**
   - **Epoch AI Benchmarking Hub** (`https://epoch.ai/data/benchmark_data.zip`, CC-BY-4.0, updated **2026-12-11**) provides `gpqa_diamond.csv` (355 rows through 2026-12-08) and `swe_bench_verified.csv` (35 rows through 2026-06-16) with explicit scorer/harness provenance.
   - **LMArena Official Hugging Face Dataset** (`lmarena-ai/leaderboard-dataset`, CC-BY-4.0, updated **2026-12-11**) bypasses the Cloudflare block on `lmarena.ai`/`arena.ai` and exposes Bradley-Terry Text Arena (`text_style_control`, `2026-11-22`), WebDev Arena (`webdev`, `2026-12-10`), and Agent Arena (`agent`, `2026-12-10`) via unauthenticated Parquet or Hugging Face Datasets Server JSON (`datasets-server.huggingface.co`).
   - **SWE-bench Official GitHub JSON** (`SWE-bench/swe-bench.github.io/master/data/leaderboards.json`, updated through **2026-02-26**, plus `SWE-bench/experiments` up to **2026-09-01**) covers 2025–early 2026 `SWE-bench Verified` runs cleanly without Cloudflare.
2. **Legacy 2024–2025 benchmarks and Artificial Analysis free endpoints have shifted significantly:**
   - **Artificial Analysis** retired `/api/v2/data/*` on **November 4, 2026** (`410 Gone`). Its current free endpoint (`/api/v2/language/models/free`, 100 req/day) returns **only composite indices** (`artificial_analysis_intelligence_index`, Capability Indexes) and `performance_v3.mean_output_tokens_per_second` (`performance.median_output_tokens_per_second` returns `null` starting Dec 10, 2026). Individual benchmarks (`gpqa_diamond`, `hle`, `terminalbench_v4_1`) require a **Pro** subscription, and `math_500`, `mmlu_pro`, and `swe_bench` are absent from the V2 API schema altogether.
   - **OpenRouter's `/api/v1/models/{author}/{slug}/endpoints`** returns `throughput_last_30m: null` and `latency_last_30m: null` for unauthenticated callers (verified across 20+ models); populating them requires an authenticated `OPENROUTER_API_KEY`.
   - **`math500`, `mmluPro`, and `humanEval`** have no active, automated 2026 leaderboard feed (Open LLM Leaderboard v2 stopped updating in March 2025; Epoch AI's `math_level_5.csv` stopped in Oct 2025). Per [ADR 0002](../adr/0002-unpublished-numbers-are-unknown.md), these cells should remain `null` (rendered as `—`) rather than backfilled with synthetic values or conflated with different benchmarks (e.g., LiveBench or MATH Level 5).

---

## 1. Primary-Source Investigation Findings

### 1.1 Artificial Analysis Data API (V2)

* **Primary Sources:**
  * [AI Model Data API](https://artificialanalysis.ai/data-api)
  * [Artificial Analysis API Docs](https://artificialanalysis.ai/data-api/docs)
  * [Artificial Analysis API Reference](https://artificialanalysis.ai/data-api/docs/reference)
  * [V2 Migration Guide](https://artificialanalysis.ai/data-api/migrate-v2-data)
* **Endpoint Retirement (Verified Live):** Querying the legacy `GET https://artificialanalysis.ai/api/v2/data/llms/models` returns **`HTTP 410 Gone`**:
  > `"The legacy /api/v2/data/* endpoints were retired on Wed, 04 Nov 2026 23:59:59 GMT. Migrate to the documented V2 API: https://artificialanalysis.ai/data-api/migrate-v2-data"`
* **Current Endpoints & Authentication:**
  * Header: `x-api-key: <KEY>` (required; unauthenticated `GET https://artificialanalysis.ai/api/v2/language/models` returns `401 {"error":"API key is required"}`).
  * **Free tier endpoint:** `GET https://artificialanalysis.ai/api/v2/language/models/free` (paginated, `page_size` up to 200).
  * **Pro / Commercial endpoints:** `GET https://artificialanalysis.ai/api/v2/language/models` and `GET https://artificialanalysis.ai/api/v2/language/models/{id_or_slug}` (returns `403` on Free keys).
* **Rate Limits & Headers:**
  * Fixed 24-hour window starting from first request, shared across all keys in the organization: **Free = 100 requests / 24h**, **Pro = 500 requests / 24h**, **Commercial = custom**.
  * Headers returned: `X-AA-Tier`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, and `Retry-After` on `429`.
* **Exact Schema & Fields Returned (from `/data-api/docs/reference` OpenAPI spec):**
  * **Model identity:** `id` (UUID), `name`, `slug` (e.g., `"glm-5-3"`), `release_date`, `model_creator` (`id`, `name`, `color`).
  * **Free tier `evaluations`:** `artificial_analysis_intelligence_index` (v5), `artificial_analysis_coding_index` (**deprecated; `"Always null: Artificial Analysis no longer publishes a Coding Index."`**), `artificial_analysis_agentic_index`, and six industry Capability Indexes (`finance_and_accounting`, `strategy_and_ops`, `legal`, `healthcare_and_medical`, `engineering`, `economics`).
  * **Pro-only `evaluations` (omitted on Free tier):** `gpqa_diamond` (`"GPQA Diamond score. Pro tier only. Omitted on Free tier."`), `coding_agent_index`, `hle`, `hle_diamond`, `critpt`, `ifbench`, `scicode`, `terminalbench_v4_1`, `frontiercode_v2_0`, `aa_briefcase_elo`, `automationbench_aa`, `aa_omniscience_index`, `healthbench_pro`, `cwe_bench`, `mmmu_pro`, etc.
  * **Absent from V2 schema:** `math_500`, `mmlu_pro`, and `swe_bench` do **not** appear in the V2 `/data-api/docs/reference` schema.
  * **Throughput / Speed:** Legacy `performance.median_output_tokens_per_second` **returns `null` from December 10, 2026** (per OpenAPI parameter description). The active speed metric—**included in the Free tier**—is `performance_v3.mean_output_tokens_per_second` (alongside `mean_time_to_first_token_seconds` and `mean_time_to_first_answer_token_seconds`).
* **Licensing & Attribution:** Attribution is required across all tiers (a visible byline or link to `https://artificialanalysis.ai/`). However, the docs explicitly state: *"For redistribution rights or bespoke contract terms, contact the team"* (`Terms-of-Use.pdf`, `ProDataPlatformTerms.pdf`). Committing bulk AA outputs into a public GitHub repository (`src/data/liveSyncedCatalog.json`) may require explicit redistribution clearance, whereas displaying attributed `tokensPerSecond` via `performance_v3.mean_output_tokens_per_second` should be reviewed against their Terms of Use before committing to git.

---

### 1.2 SWE-bench Official Leaderboard & SWE-bench Pro

* **Primary Sources:**
  * Official Leaderboard Data Repo: [`SWE-bench/swe-bench.github.io`](https://github.com/SWE-bench/swe-bench.github.io)
  * Direct Raw JSON (Verified 200 OK, 4.09 MB): `https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json`
  * Raw Experiment Archive: [`SWE-bench/experiments`](https://github.com/SWE-bench/experiments) (`evaluation/verified/`, `evaluation/lite/`, `evaluation/multilingual/`, `evaluation/multimodal/`, `evaluation/test/`)
  * Website: `https://www.swebench.com/` (200 OK, 2.39 MB, no Cloudflare block)
  * SWE-bench Pro (Scale AI): [`scaleapi/SWE-bench_Pro-os`](https://github.com/scaleapi/SWE-bench_Pro-os), [`ScaleAI/SWE-bench_Pro`](https://huggingface.co/datasets/ScaleAI/SWE-bench_Pro), [`https://scale.com/leaderboard/swe_bench_pro_public`](https://scale.com/leaderboard/swe_bench_pro_public)
* **Freshness & Coverage (Verified Live):**
  * `leaderboards.json` contains 5 splits: `Verified` (180 rows, latest date **`2026-02-26`**), `Multilingual` (13 rows, latest `2026-02-20`), `Test` (24 rows, latest `2025-12-19`), `Multimodal` (22 rows, latest `2025-11-17`), and `Lite` (84 rows, latest `2025-09-11`).
  * Recent `Verified` entries in `leaderboards.json` are `mini-SWE-agent` (Bash Only) runs: e.g., `Gemini 3 Pro` (`69.6`, `2026-02-26`), `GPT 5.2 Codex` (`72.8`, `2026-02-19`), `MiniMax M2.5 (high)` (`75.8`, `2026-02-17`), `Claude 4.6 Opus` (`75.6`, `2026-02-17`), `Kimi K2.5 (high)` (`70.8`, `2026-02-17`).
  * `SWE-bench/experiments/evaluation/verified` has 182 folders, with only **one** post-Feb-2026 run: `20260901_mini-v2.4.2_gemini-3-5-flash/metadata.yaml` (`resolved: 71.8`, `Gemini 3.5 Flash`, `reasoning_effort: medium`, `agent: mini-SWE-agent`). There are **no** entries for mid/late-2026 flagships (`GPT-5.6`, `GPT-6.x`, `Claude Fable 5`, `Gemini 4`, `DeepSeek V4`).
  * **SWE-bench Pro** is maintained separately by Scale AI (`ScaleAI/SWE-bench_Pro` v2, 642 tasks; `hard` 51 tasks). `https://scale.com/leaderboard/swe_bench_pro_public` renders HTML/Next.js RSC (`gpt-5.4 (xHigh)`, `claude-opus-4-6`, `gemini-3.1-pro`) with **no documented public JSON/CSV API**—scraping Next.js RSC payloads is fragile and unsuitable as a primary CI feed.

---

### 1.3 Epoch AI Benchmarking Hub

* **Primary Sources:**
  * Data Portal & Docs: [`https://epoch.ai/benchmarks/use-this-data`](https://epoch.ai/benchmarks/use-this-data) (HTTP 200)
  * Direct ZIP Download: **`https://epoch.ai/data/benchmark_data.zip`** (HTTP 200, zero auth, zero Cloudflare)
  * Python Client (Airtable-backed): [`epoch-research/epochai-python`](https://github.com/epoch-research/epochai-python/)
* **Freshness & Licensing (Verified Live):**
  * `benchmark_data.zip` was updated **2026-12-11** (verified against live download).
  * **License:** **CC-BY 4.0** (`README.md` inside ZIP). Free to use, distribute, and reproduce with attribution to Epoch AI and original external sources where applicable.
* **Relevant CSV Files Inside `benchmark_data.zip`:**
  * `gpqa_diamond.csv` — **355 rows**, fresh through **2026-12-08** (`muse-ember-1.1_max`, `Qwen4-35B-A3B_xhigh`, `Ergo`, `glm-5.4_max`, `gemini-4-neon_xhigh`, `gpt-6.2-astra_max`, `claude-fable-5-2_max`). Columns: `Model version`, `mean_score` (0–1 float), `Best score (across scorers)` (0–1 float), `Release date`, `Organization`, `stderr`, `Log viewer` (`https://logs.epoch.ai/inspect-viewer/...`), `id`.
  * `swe_bench_verified.csv` — **35 rows**, through **2026-06-16** (`glm-5.2_max` 0.787, `gemini-3.5-flash_high` 0.793, `qwen3.7-max` 0.773, `deepseek-v4-pro_max` 0.776, `gpt-5.5-pre-release_xhigh` 0.806). Same Inspect-logged schema as `gpqa_diamond.csv`.
  * `math_level_5.csv` — **108 rows**, stops at **2025-10-15** (`claude-haiku-4-5-20251001_32K`, `gpt-5-nano-2025-08-07_medium`). **Important:** This is Hendrycks **MATH Level 5**, not OpenAI's **MATH-500** subset.
  * `webdev_arena_external.csv` — **141 rows**, through **2026-10-13**. **Important:** This is **WebDev / Code Arena Elo**, not general Text/Chatbot Arena Elo.
  * `live_bench_external.csv` (64 rows, stops `2025-11-13`), `mmlu_external.csv` (249 rows, stops `2024-12-26`), plus newer active evals (`frontiermath.csv`, `terminalbench_external.csv`, `hle_external.csv`, `scicode_external.csv`, `gdpval_external.csv`).
  * `model_metadata.csv` (**1,321 rows**, up through **`2026-12-11`**, e.g. `gpt-6.3-astra_medium`) maps `model_version` -> `model_group`, `display_name`, `organization`, `date`, `accessibility`.
  * **Gaps:** `benchmark_metadata.csv` lists `SWE-bench Pro` with an empty `source_file` (excluded from the ZIP), and **neither `MMLU-Pro` nor `HumanEval` exists** anywhere in `benchmark_data.zip`.

---

### 1.4 LiveBench

* **Primary Sources:**
  * Website: `https://livebench.ai/` ("LiveBench 2.0", HTTP 200)
  * Frontend / Published Tables Repo: [`LiveBench/livebench.github.io`](https://github.com/LiveBench/livebench.github.io)
  * Harness & Changelog: [`LiveBench/LiveBench`](https://github.com/LiveBench/LiveBench) (`changelog.md`)
  * Hugging Face v1 Datasets: [`huggingface.co/livebench`](https://huggingface.co/livebench) (`livebench/coding`, `livebench/math`, etc., last modified `2025-04-07`)
* **Freshness & Structure (Verified Live):**
  * Per `LiveBench/LiveBench/changelog.md`, **LiveBench 2.0** launched on **2026-12-01** as an agentic Linux-sandbox benchmark (`data analysis`, `reasoning`, `coding`, `browser`, `design`, `research`, `long agentic`), freezing LiveBench v1 at tag `v1-final`.
  * `LiveBench/livebench.github.io` (`main` branch `public/`) exposes direct raw CSV/JSON files up to **`2026-06-25`** (`table_2026_06_25.csv` and `categories_2026_06_25.json`, HTTP 200, Apache-2.0). The `livebench.ai` SPA bundle embeds `./data/${release}/table.csv` client-side, while `gh-pages` only holds v1 tables up to `table_2026_01_08.csv`.
* **Schema Fit:** LiveBench's columns (`AMPS_Hard`, `integrals_with_game`, `math_comp`, `olympiad`, `code_completion`, `code_generation`, `python`, `javascript`, `typescript`, etc.) are LiveBench's proprietary contamination-resistant task suites. **None of them map to `sweBench`, `math500`, `gpqaDiamond`, `mmluPro`, or `humanEval`.** Mapping LiveBench math/coding averages onto `math500` or `humanEval` would violate [ADR 0002](../adr/0002-unpublished-numbers-are-unknown.md).

---

### 1.5 Chatbot Arena / LMArena

* **Primary Sources:**
  * Web Leaderboards: `https://lmarena.ai/leaderboard` and `https://arena.ai/leaderboard`
  * Legacy HF Space: [`lmarena-ai/arena-leaderboard`](https://huggingface.co/spaces/lmarena-ai/arena-leaderboard)
  * **Official Hugging Face Dataset:** [`lmarena-ai/leaderboard-dataset`](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset)
* **Cloudflare Status & Official Programmatic Mirror (Verified Live):**
  * Both `https://lmarena.ai/leaderboard` and `https://arena.ai/leaderboard` still return **`HTTP 403 Forbidden`** behind Cloudflare, making direct HTML/API scraping unusable in CI.
  * The legacy Space `lmarena-ai/arena-leaderboard` contains CSVs only up to `leaderboard_table_20250804.csv` (stale since Aug 2025).
  * **Crucial Discovery:** LMArena now publishes an official, non-gated, **CC-BY-4.0** Hugging Face dataset: **`lmarena-ai/leaderboard-dataset`**, actively updated (**`lastModified: 2026-12-11T04:07:18.000Z`**)!
    * **Subsets:** `text_style_control` (default Text Arena), `text` (non-style-controlled), `webdev` (Code Arena), `vision_style_control`, `search_style_control`, `document_style_control`, `agent` (Agent Arena).
    * **Splits & Freshness:** `latest` and `full`. Verified via `https://datasets-server.huggingface.co/rows?dataset=lmarena-ai/leaderboard-dataset&config=text_style_control&split=latest&offset=0&length=100`: `text_style_control` has `leaderboard_publish_date = 2026-11-22` (e.g., `Gemini 4 Carbon (High)` = `1526.54`, `Claude Opus 5.5 (High)` = `1507.03`), while `webdev` and `agent` are updated to **`2026-12-10`**.
    * **Zero-Secret CI Access:** Can be queried directly via the Hugging Face Datasets Server JSON API (`https://datasets-server.huggingface.co/rows?...` or `/parquet?dataset=lmarena-ai/leaderboard-dataset`) or by downloading `text_style_control/latest-00000-of-00001.parquet` (738 KB) directly from Hugging Face with **zero API key and zero Cloudflare**.
    * **Exact Schema:** `model_name`, `organization`, `license`, `rating` (Bradley-Terry Arena Score), `rating_lower`, `rating_upper`, `variance`, `vote_count`, `rank`, `category` (e.g., `overall`, `coding`, `math`), `leaderboard_publish_date`.

---

### 1.6 OpenRouter API (`/api/v1/models` & `/endpoints`)

* **Primary Sources:**
  * Models List: `GET https://openrouter.ai/api/v1/models` (verified live: HTTP 200, 466 models)
  * Per-Model Endpoints: `GET https://openrouter.ai/api/v1/models/{author}/{slug}/endpoints`
  * Docs: [OpenRouter List Endpoints](https://openrouter.ai/docs/api/api-reference/endpoints/list-endpoints)
* **What `/api/v1/models` Exposes (Verified Live):**
  * **No benchmark or eval metadata** (`gpqa`, `sweBench`, etc.) and **no speed/latency metrics**.
  * Crucial **matching identifiers** already in the payload (not yet used by `src/domain/ingest/openrouter.ts`):
    * `canonical_slug` (e.g., `"openai/gpt-6.3-astra-20261211"`, `"deepseek/deepseek-v4.1-flash-20261017"`): strips variant tags (`:free`, `:batch`, `:tee`) and pins the dated release.
    * `hugging_face_id` (populated on **184 of 466** models—100% of `is_open_weight: true` models, e.g., `"deepseek-ai/DeepSeek-V4.1-Flash"`).
    * `links.details`: relative path to the `/endpoints` route.
* **What `/endpoints` Exposes for Live Throughput & Latency (Verified Live):**
  * Each provider endpoint object includes `uptime_last_30m` (number, e.g., `100` — **populated unauthenticated**), `latency_last_30m`, and `throughput_last_30m`.
  * **Authentication Gate (Verified Live):** Unauthenticated requests across 20+ popular OpenRouter models (`anthropic/claude-sonnet-4.6`, `deepseek/deepseek-v3.2`, `openai/gpt-6.3-astra`, `qwen/qwen4-35b-a3b`, etc.) returned **`latency_last_30m: null` and `throughput_last_30m: null`** on every endpoint. OpenRouter's official documentation confirms an authenticated Bearer token (`Authorization: Bearer $OPENROUTER_API_KEY`) is required to receive `latency_last_30m` (TTFT seconds) and `throughput_last_30m` (tokens/sec) percentile objects (`{ p50, p75, p90, p99 }`).
  * **Caveat:** Even when authenticated, `throughput_last_30m` reflects *live aggregated OpenRouter routing traffic* across heterogeneous quantizations/providers (`fp4`, `fp8`, `unknown`) rather than a controlled benchmark. If used for `tokensPerSecond`, its `method` must be `'measured'` (or labeled `'OpenRouter p50 (30m)'` per provider/median) and never confused with Artificial Analysis single-prompt measurements.

---

### 1.7 Hugging Face Open LLM Leaderboard

* **Primary Sources:**
  * Dataset: [`open-llm-leaderboard/contents`](https://huggingface.co/datasets/open-llm-leaderboard/contents)
  * HF Datasets Server: `https://datasets-server.huggingface.co/rows?dataset=open-llm-leaderboard/contents&config=default&split=train&offset=0&length=100`
* **Status & Freshness (Verified Live):**
  * Open LLM Leaderboard v1 was archived in June 2024; v2 (`open-llm-leaderboard/contents`, 4,576 rows) has **`lastModified: 2025-03-20T12:17:27.000Z`** and is no longer accepting new 2025–2026 submissions.
  * **Fields Available (for historical pre-March-2025 open-weight models only):** `fullname` (exact HF repo ID, e.g., `meta-llama/Llama-3.3-70B-Instruct` — joins 1:1 against OpenRouter's `hugging_face_id`), `MMLU-PRO`, `GPQA`, `MATH Lvl 5`, `IFEval`, `BBH`, `MUSR`, `Upload To Hub Date`.
  * **Verdict:** Zero value for 2026 frontier/open-weight drops; optionally usable only as a one-time historical backfill for 2024–early 2025 open-weight models on `MMLU-PRO`.

---

## 2. Grounding in FrontierRadar: Schema Mapping & Variant Separation

### 2.1 Coverage Matrix Against `BENCHMARK_KEYS`

From `src/domain/types.ts`:
```ts
export const BENCHMARK_KEYS = [
  'sweBench',
  'math500',
  'gpqaDiamond',
  'mmluPro',
  'humanEval',
  'chatbotArenaElo',
  'tokensPerSecond',
] as const;
```

| `BenchmarkKey` | Best Primary CI Source(s) | Variant / Scope Reality in Dec 2026 | Mapping Verdict |
|---|---|---|---|
| `gpqaDiamond` | **Epoch AI** (`gpqa_diamond.csv`) | Active through **2026-12-08** (355 rows). AA Pro also has `gpqa_diamond` (omitted on AA Free). | **Direct 1:1** (`mean_score * 100`, label `"GPQA Diamond"`) |
| `sweBench` | **Epoch AI** (`swe_bench_verified.csv`) + **SWE-bench GitHub** (`leaderboards.json` + `experiments`) | Only **SWE-bench Verified** is machine-readable (through Jun/Sep 2026). **SWE-bench Pro** (Scale AI) has no clean JSON API. | **Direct 1:1 for Verified only** (`label: "SWE-bench Verified"`). Keep `SWE-bench Pro` separate via `label` (already enforced by `src/domain/compare/rows.ts`). |
| `chatbotArenaElo` | **LMArena HF Dataset** (`lmarena-ai/leaderboard-dataset`, `text_style_control`) | Active through **2026-11-22** (`text_style_control`, `overall` category). **Do NOT mix** `webdev` (Code Arena) or `agent` into this key. | **Direct 1:1** (`rating`, label `"Chatbot Arena Elo (Style Control)"`) |
| `tokensPerSecond` | **Artificial Analysis Free API** (`performance_v3.mean_output_tokens_per_second`) OR **Authenticated OpenRouter** (`/endpoints` `throughput_last_30m.p50`) | AA Free gives `performance_v3.mean_output_tokens_per_second` (requires attribution; check redistribution terms). OpenRouter requires `OPENROUTER_API_KEY`. | **Supported with secret + clear label** (`"AA Mean Output Speed"` or `"OpenRouter p50 Throughput"`) |
| `math500` | *None active in 2026* (Epoch `math_level_5.csv` stopped `2025-10-15`; AA V2 dropped `math_500`) | **Do NOT map** `MATH Level 5`, `FrontierMath`, or `LiveBench Math` onto `math500`. | **Leave `null` (`—`)** for 2026 models per ADR 0002. |
| `mmluPro` | *None active in 2026* (HF `open-llm-leaderboard/contents` stopped `2025-03-20`; AA V2 dropped `mmlu_pro`) | Historical 2024–early 2025 open-weight models only. | **Leave `null` (`—`)** for 2026 models per ADR 0002. |
| `humanEval` | *None active in 2026* | Saturated/retired; no public 2026 leaderboard tracks it. | **Leave `null` (`—`)** for 2026 models per ADR 0002. |

### 2.2 Why Variant Separation & Per-Cell Provenance Are Broken Today

Currently, `src/domain/ingest/benchmarks.ts` maps every row in `external_benchmarks` with static constants:
- `LABELS.sweBench` is hardcoded to `'SWE-bench Verified'` (lines 18–26), even though `src/domain/compare/rows.ts` (lines 176–201) explicitly separates `SWE-bench Verified` and `SWE-bench Pro` by checking `model.benchmarks.sweBench?.label`.
- `source` is hardcoded to `'external-benchmarks'`, `sourceId` to `row.model_id`, `observedAt` to sync timestamp `now.toISOString()`, and `method` to `'reported'`.
- Meanwhile, `supabase-external-benchmarks.sql` (lines 48–289) currently seeds **240+ rows with synthetic/unverified numbers** (e.g., `openai/gpt-5.6-sol` has `sweBench: 23.1, gpqaDiamond: 47.2`), violating [ADR 0002](../adr/0002-unpublished-numbers-are-unknown.md).

If CI ingests from multiple sources (`Epoch AI`, `LMArena`, `SWE-bench`, `Artificial Analysis` / `OpenRouter`), **per-column or per-observation provenance** is required so the UI shows *where each number came from, its exact variant label, and when the benchmark was actually run* (not just when CI ran).

---

## 3. Deterministic Model Matching (`OpenRouter model_id` -> External Sources)

OpenRouter `model_id`s (466 live models) take forms such as:
- Standard: `openai/gpt-6.3-astra`, `z-ai/glm-5.4`, `anthropic/claude-fable-5.2`
- Suffixed variants: `meta/muse-ember-1.1:free`, `openai/gpt-6.3-astra:batch`, `qwen/qwen4-35b-a3b:tee` (112 models have `:` suffixes)
- Floating aliases: `~deepseek/deepseek-pro-latest` (26 models start with `~`)

External sources use incompatible naming schemes:
- **Epoch AI (`Model version`):** appends reasoning effort / budget suffixes (`_max`, `_xhigh`, `_high`, `_medium`, `_32K`), uses hyphens instead of dots (`claude-fable-5-2_max` vs `anthropic/claude-fable-5.2`), omits vendor prefixes (`Ergo` vs `amazon/ergo-1.0`), and mixes case (`Qwen4-35B-A3B_xhigh`).
- **LMArena (`model_name`):** display names with parenthetical effort tiers (`Gemini 4 Carbon (High)`, `Claude Fable 5.1 (Max)`).
- **SWE-bench (`name` / `tags.model`):** display names (`Claude 4.6 Opus`) or folder slugs (`gemini-3-5-flash`).
- **Artificial Analysis (`slug`):** kebab-case without vendor prefix (`glm-5-3`), often collapsing effort tiers.

### Why Fuzzy Matching Alone Is Dangerous
1. **Reasoning effort collisions:** Epoch AI and LMArena score `gpt-6.2-astra_max`, `gpt-6.2-astra_xhigh`, `gpt-6.2-astra_medium`, and `claude-fable-5-2-fallback_max` as distinct rows with different scores. Naive fuzzy matching can bind a `low`/`default` OpenRouter endpoint to a `_max` score or vice versa.
2. **Variant & tier collisions:** `:free` endpoints may differ from paid endpoints, and `~*-latest` floating aliases should **never** receive frozen historical scores (their underlying target moves).

### Recommended Deterministic 4-Step Resolution Pipeline

1. **Pre-filter / Base-Model Normalization on OpenRouter:**
   - Skip `~` floating aliases (or never attach point-in-time benchmarks to `~*-latest` pointers).
   - Strip routing suffixes (`:free`, `:batch`, `:tee`, `:extended`, `:thinking`) to get the base `vendor/slug`, while tracking `isThinkingVariant` separately if applicable.
   - Retain `canonical_slug` (strips suffixes & appends release date) and `hugging_face_id` (exact match key for 184/466 open-weight models).
2. **Explicit Canonical Alias Table (`benchmark_model_aliases` in repo JSON/TS or Supabase):**
   - Map `openrouter_base_id` <-> `{ epoch_model_group, lmarena_model_name, swebench_id, aa_slug }`, pinned to a deterministic **default effort policy** (e.g., match default/untagged OpenRouter model to the vendor's standard/high default config, or explicit effort tag when present, and record the exact effort tier in the observation `label`, e.g. `"GPQA Diamond (xhigh)"`).
3. **Deterministic Structural Join Keys (Fallback only when normalized `(creatorId, slug, releaseDate)` matches uniquely):**
   - Normalize `(creatorId, alphanumeric_model_stem)` using FrontierRadar's existing `creatorForSourceId` registry (`src/domain/creators.ts`), requiring exact version numbers (`5.2` == `5-2`, never `5` == `5.2`) and release-date proximity (`±14 days` against `model_metadata.csv` / `created`).
   - If a candidate has multiple effort rows (`_medium`, `_high`, `_max`) and no explicit rule exists, **do not guess**—log it to a CI summary report for alias review.
4. **Never Fuzzy-Match Across Major/Minor Versions:** Any Levenshtein/fuzzy auto-accept is prohibited by [ADR 0002](../adr/0002-unpublished-numbers-are-unknown.md).

---

## 4. Recommended Multi-Source Architecture for Option B

### 4.1 Source Tiers (Zero-Secret Core + Optional Keyed Speed)

| Tier | Source | Secret Needed? | Metrics Populated | Attribution / License |
|---|---|---|---|---|
| **Tier 1A (Primary Academic)** | Epoch AI `benchmark_data.zip` (`gpqa_diamond.csv`, `swe_bench_verified.csv`, `model_metadata.csv`) | **No** | `gpqaDiamond`, `sweBench` (`SWE-bench Verified`) | **CC-BY 4.0** (cite Epoch AI + Inspect viewer/source link) |
| **Tier 1B (Primary Arena)** | LMArena `lmarena-ai/leaderboard-dataset` (`text_style_control`, `split=latest`, `category=overall`) | **No** | `chatbotArenaElo` (`Chatbot Arena Elo`) | **CC-BY 4.0** (cite LMArena) |
| **Tier 1C (Historical SWE)** | `SWE-bench/swe-bench.github.io` `leaderboards.json` (`Verified`) + `SWE-bench/experiments` | **No** | `sweBench` (`SWE-bench Verified` for 2024–Feb 2026 models absent from Epoch) | MIT / Apache-2.0 (cite SWE-bench + folder URL) |
| **Tier 2A (Optional Speed)** | OpenRouter `/api/v1/models/{author}/{slug}/endpoints` | Optional `OPENROUTER_API_KEY` | `tokensPerSecond` (`throughput_last_30m.p50`, labeled `"OpenRouter p50 (30m)"`, `method: 'measured'`) | OpenRouter API terms (note: volatile 30m window; cache/smooth or skip if unauthenticated) |
| **Tier 2B (Optional Speed/Index)** | Artificial Analysis `/api/v2/language/models/free` | Optional `ARTIFICIAL_ANALYSIS_API_KEY` | `tokensPerSecond` (`performance_v3.mean_output_tokens_per_second`, labeled `"AA Mean Output Speed"`) | Attribution required; **verify redistribution terms before committing to `liveSyncedCatalog.json`** |

**Sources Explicitly Excluded from `BENCHMARK_KEYS` Mapping:**
- **LiveBench (`table_2026_06_25.csv`)**: Incompatible benchmark suite; only ingest if FrontierRadar adds a dedicated `liveBench` key later.
- **HF `open-llm-leaderboard/contents`**: Frozen since `2025-03-20`; optional one-time backfill only for pre-2025 open-weight models via `hugging_face_id`.
- **Scale AI `scale.com/leaderboard/swe_bench_pro_public`**: No public JSON/CSV endpoint; keep `SWE-bench Pro` vendor-reported values in `curatedProvenance.ts` until Scale AI publishes a machine-readable feed.

### 4.2 Required Schema Upgrades (`external_benchmarks` & `src/domain/ingest/benchmarks.ts`)

1. **Purge synthetic seed data:** Replace the fabricated numbers in `supabase-external-benchmarks.sql` with a clean schema + CI-populated upsert.
2. **Add per-metric provenance (recommended normalized table or JSONB column):**
   Keep `external_benchmarks` backward-compatible for `dailySync.ts` or add a `provenance` JSONB column (map of `BenchmarkKey -> { source, sourceId, sourceUrl, observedAt, method, label }`):
   ```sql
   ALTER TABLE public.external_benchmarks
     ADD COLUMN IF NOT EXISTS provenance jsonb NOT NULL DEFAULT '{}'::jsonb,
     ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
   ```
   Update `observationsFromRow()` in `src/domain/ingest/benchmarks.ts` to read `row.provenance?.[key]` when present—preserving the true `source` (e.g., `'Epoch AI'`, `'LMArena'`, `'SWE-bench'`), `sourceId` (canonical external URL/ID like `https://logs.epoch.ai/inspect-viewer/...`), `observedAt` (benchmark publish/release date rather than sync timestamp), `method` (`'reported'` vs `'measured'`), and `label` (including effort tier when relevant, e.g., `"GPQA Diamond (xhigh)"` or `"SWE-bench Verified"`).
3. **Note on `SourceId` type (`src/domain/types.ts`):** `Observation.source` is typed as `SourceId` (`'openrouter' | 'huggingface' | 'curated' | 'external-benchmarks' | 'bundled-snapshot'`). Either expand `SourceId` (e.g., `'epoch-ai' | 'lmarena' | 'swe-bench' | 'artificial-analysis'`) or keep `source: 'external-benchmarks'` and carry the human publisher in `sourceName` / `Measurement.source` (mapped in `src/domain/catalog/legacy.ts`).

### 4.3 CI Workflow Changes (`scripts/` & `.github/workflows/auto-update.yml`)

1. **Add a pre-sync benchmark ingestion step** (e.g., `scripts/syncBenchmarks.ts`) called before `scripts/autoUpdate.ts` in `.github/workflows/auto-update.yml`:
   - Downloads `epoch.ai/data/benchmark_data.zip` (Node `fetch` + `jszip`/`adm-zip` + `csv-parse`), queries `datasets-server.huggingface.co` (or Parquet) for `lmarena-ai/leaderboard-dataset` (`text_style_control`, `split=latest`, `category=overall`), and fetches `SWE-bench/swe-bench.github.io/master/data/leaderboards.json`.
   - Resolves against live OpenRouter `/api/v1/models` using the deterministic 4-step pipeline and upserts matched rows + `provenance` JSONB into Supabase `external_benchmarks`.
   - Emits a concise unmatched-model report in CI logs so new canonical aliases can be added cleanly.
2. **Commit `src/data/liveSyncedCatalog.json` back to the repository:**
   - Currently, `scripts/autoUpdate.ts` (line 107) writes `src/data/liveSyncedCatalog.json` on the runner, **but `.github/workflows/auto-update.yml` never commits or pushes the updated file**. Without a `git diff --quiet || (git commit ... && git push)` step (with `permissions: contents: write`), `liveSyncedCatalog.json` stays stale in git and the offline fallback ([ADR 0006](../adr/0006-who-writes-the-catalogue.md)) never receives CI benchmark updates.
3. **Remove unused secret or guard optional Tier 2:**
   - `.github/workflows/auto-update.yml` currently passes `OPENAI_API_KEY` even though `scripts/autoUpdate.ts` does not read it. Replace/supplement with optional `OPENROUTER_API_KEY` (for `throughput_last_30m`) or `ARTIFICIAL_ANALYSIS_API_KEY` only if AA redistribution terms are cleared.

---

## 5. Summary of Unverified or Blocked Endpoints

| Target | Status | Cause / Detail |
|---|---|---|
| `https://lmarena.ai/leaderboard` & `https://arena.ai/leaderboard` | **Blocked (`403 Forbidden`)** | Cloudflare bot challenge; replaced cleanly by official HF dataset `lmarena-ai/leaderboard-dataset`. |
| `https://artificialanalysis.ai/api/v2/data/*` | **Retired (`410 Gone`)** | Sunset `2026-11-04`; replaced by `/api/v2/language/models/free` and `/api/v2/language/models`. |
| `https://artificialanalysis.ai/api/v2/language/models*` live payload | **Auth-gated (`401`)** | Requires API key; schema and Free vs. Pro field availability verified directly from `/data-api/docs/reference` OpenAPI spec. |
| `https://scale.com/leaderboard/swe_bench_pro_public` | **No JSON/CSV API** | Next.js RSC web page; not a stable programmatic feed for CI. |
| `https://openrouter.ai/api/v1/models/{author}/{slug}/endpoints` speed stats | **Auth-gated (`null` unauthenticated)** | `latency_last_30m` and `throughput_last_30m` verified `null` without Bearer token; requires `OPENROUTER_API_KEY`. |
| `https://livebench.ai/data/...` | **404 on guessed paths / SPA bundle** | LiveBench 2.0 (`2026-12-01`) loads `./data/${release}/table.csv`; `LiveBench/livebench.github.io` `main/public/` serves `table_2026_06_25.csv` directly. |
