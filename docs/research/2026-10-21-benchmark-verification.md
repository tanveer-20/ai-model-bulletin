# FrontierRadar catalogue — benchmark & spec verification

**Date:** 2026-10-21
**Scope:** 25 catalogue rows (13 with 2026 release dates, 9 older, plus 3 rows added in the second pass) × 13 claimable fields = **318 individual claims**.
**Method:** Every cell below was checked against a first-party source — vendor announcement posts, official API documentation, model cards, system cards, official pricing pages, the official SWE-bench leaderboard data, and (for Anthropic) the machine-readable text of the Fable 5 / Mythos 5 and Mythos Preview System Card PDFs. Third-party aggregators (Artificial Analysis, benchlm.ai, llm-stats, OpenRouter) were used only to *locate* numbers and are labelled as such wherever cited.

## Headline findings

| verdict | count | share |
|---|---|---|
| **verified** | 22 | 7% |
| **corrected** | 102 | 32% |
| **unverifiable** | 194 | 61% |

*Verified* means a primary source states the same number. *Corrected* means a primary source states a different number (or the model does not exist). *Unverifiable* means no primary source states it — this is dominated by four columns that no 2026 vendor publishes for these models: **Chatbot Arena Elo** (the leaderboard could not be read: `lmarena.ai` and `arena.ai` are behind a Cloudflare challenge from this environment, and no vendor announcement states an overall Chatbot Arena Elo), **HumanEval** (no vendor publishes it for any of these models), **MMLU-Pro** (Anthropic, xAI, Meta, Google and Alibaba have all stopped publishing it for their 2026 flagships), and **tokens/second** (first-party throughput is stated for exactly two models: Grok 4.5 at 80 TPS and GPT-5.6 Sol "up to 750 tok/s" on Cerebras).

### The five biggest problems

1. **The "SWE-bench" column mixes incompatible variants.** The catalogue's 2026 numbers (88.6, 89.2, 84.8, 85.4, 86.2, 86.5 …) are not on the official SWE-bench Verified leaderboard — that leaderboard's most recent entries are from Feb 2026 and contain no GPT-5.6, Fable 5, Grok 4.6, Muse Spark, Qwen3.8-Max, Kimi K3 or Gemini 3.7 Flash entry at all. What the vendors *do* publish is **SWE-bench Pro** (OpenAI 64.6 % for Sol, Anthropic 80 % for Fable 5, xAI 64.7 % for Grok 4.5) and **SWE-bench Verified** (Anthropic 95 % for Fable 5). The catalogue's Sol figure of 88.6 is exactly Claude **Opus 4.8**'s SWE-bench *Verified* number in Anthropic's table — a different model's number on a different benchmark.
2. **Seven catalogue rows name models that do not exist**: `deepseek-r2` (DeepSeek's 2026 line is V4 Pro / V4 Flash / V4.1 Flash), `claude-fable-4-5` and `claude-fable-5-haiku` (Anthropic's Fable line begins at Fable 5; the Haiku line is 4.5 / 5.5), `meta-muse-gen-1` (Meta's Muse line is Muse Spark / 1.1 / 1.2 / 1.3 / Spark Open / Wonder / Glimmer / Image), `mistral-3-large` (Mistral released Large 3 in Dec 2025 and Large 4 in Oct 2026 — nothing on 2026-07-24), and — found in the second pass — `claude-fable-5-sonnet` (Anthropic has no "Fable 5 Sonnet"; Fable/Mythos and Sonnet are separate product lines), `gemini-3-7-pro` (Google shipped no Gemini 3.7 Pro; the Pro tier is Gemini 3.1 Pro Preview / Gemini 4 Argon) and `claude-mythos-recalled` (the real model is **Claude Mythos Preview**, released 2026-04-07 as a gated research preview — not a model that was released and then recalled).
3. **Four entire benchmark columns have no primary source at all** — 194 of the 318 claims (61 %) are unverifiable, and they are concentrated in **Chatbot Arena Elo** (25/25 rows), **HumanEval** (25/25), **MATH-500** (25/25), **MMLU-Pro** (22/25) and **tokens/second** (22/25). No 2025- or 2026-era vendor in this catalogue still publishes those metrics; they have all moved to GPQA Diamond, FrontierMath / USAMO, HLE, Terminal-Bench and the Artificial Analysis indices. Publishing these four columns as fact means the catalogue is asserting numbers no vendor ever published.
4. **Prices are wrong on nearly every 2026 row**, and the catalogue appears to have missed two dated OpenAI price changes (Luna −80 % and Terra −20 % on 2026-07-30; Sol −20 %+/−33 % on 2026-08-21). Claude Fable 5 is listed at $3/$15 in the catalogue but is actually **$10/$50**.
5. **Free-tier flags are mostly wrong.** GPT-5.6 **Sol** and **Luna** are *not* free (Free/Go tiers get **Terra** only); Claude Fable 5 was pulled out of subscription plans on 2026-06-23 and now requires usage credits; Kimi K3's API requires a minimum $1 top-up.

### Method notes and caveats

- **Chatbot Arena** — `lmarena.ai/leaderboard` and `arena.ai/leaderboard` both return HTTP 403 with a Cloudflare "Just a moment…" interstitial; the site's own homepage is reachable but carries no Elo table. The `lmarena-ai/arena-leaderboard` Hugging Face Space only ships 2023-era pickles. No first-party vendor page states an overall Chatbot Arena Elo for any model in this catalogue, so **all 25 `elo` claims are unverifiable**. Do not confuse the Elo figures that *are* published: **GDPval-AA v2 Elo** (Anthropic/OpenAI tables) and **Code Arena / WebDev Arena Elo** (Google's model card) are different metrics on different scales.
- **Artificial Analysis** measures throughput itself; that is a third-party measurement, not a vendor statement. AA figures are quoted below explicitly labelled.
- **`sweBench` correction target** — where the catalogue's own prose claimed "SWE-bench Verified", I give the vendor's **SWE-bench Pro** number and flag the variant mismatch in the caveat column, because that is the only SWE-bench variant most vendors publish for 2026 models. Where a vendor *does* publish Verified (Anthropic), I use it.
- **Coverage** — all 13 rows with 2026 release dates were checked in full against primary sources. All 9 older rows were also checked; the older rows are covered more briefly below, but every one of their 12–13 fields was still checked. The three rows added in the second pass (`claude-fable-5-sonnet`, `gemini-3-7-pro`, `claude-mythos-recalled`) were checked field-by-field against primary sources and are documented in *Three rows missed by the first pass* below. **No row was skipped.**

---

## 2026-release models

### gpt-5-6-sol — GPT-5.6 Sol (OpenAI)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-07-28 | 2026-07-09 | limited preview 2026-06-26; GA 2026-07-09 | https://openai.com/index/gpt-5-6/ | 2026-07-09 | **corrected** |
| context | 1,000,000 | 1,050,000 | max input 922,000 | https://developers.openai.com/api/docs/models/gpt-5.6-sol | 2026-10-21 | **corrected** |
| max output | 128,000 | 128,000 | — | same | — | verified |
| $/1M in | 2.50 | 4.00 | 8.00 if prompt >272K. Launch was $5; cut >20 % on 2026-08-21 (promo through 2026-11-21) | https://developers.openai.com/api/docs/pricing | 2026-08-21 | **corrected** |
| $/1M out | 10.00 | 20.00 | 30.00 if prompt >272K | same | 2026-08-21 | **corrected** |
| MMLU-Pro | 94.8 | — | OpenAI publishes GPQA Diamond, FrontierMath and the AA Intelligence Index for Sol, but not MMLU-Pro | https://openai.com/index/gpt-5-6/ | 2026-07-09 | **unverifiable** |
| GPQA Diamond | 89.4 | 94.6 % | GPQA Diamond, Academic table | https://openai.com/index/gpt-5-6/ | 2026-07-09 | **corrected** |
| SWE-bench | 88.6 | 64.6 | **SWE-bench Pro**, not Verified. No Verified figure published for Sol; Anthropic's table lists Opus 4.8 = 88.6 *Verified* — that is the number the catalogue appears to have borrowed | https://openai.com/index/gpt-5-6/ | 2026-07-09 | **corrected** |
| MATH-500 | 99.1 | — | not published | — | — | **unverifiable** |
| Arena Elo | 1465 | — | Chatbot Arena not retrievable; no vendor statement | https://lmarena.ai/leaderboard | 2026-10-21 | **unverifiable** |
| HumanEval | 99.2 | — | not published | — | — | **unverifiable** |
| tok/s | 400 | "up to 750" | Cerebras deployment, July 2026, initially limited to select customers — **not** a blanket API figure; 400 has no source | https://openai.com/index/previewing-gpt-5-6-sol/ | 2026-06-26 | **corrected** |
| free tier | yes | no | Free/Go ChatGPT tiers get **Terra**; Sol requires Plus+ | https://openai.com/index/gpt-5-6/ | 2026-07-09 | **corrected** |

> Surprise: the catalogue's "Ultrafast Cerebras" framing is *real* — OpenAI did ship Sol on Cerebras — but at **up to 750 tok/s**, and only for selected customers in July 2026, not "400+ tok/s" as a general property.

**Other published Sol figures (context, not claimed):** SWE-Bench Pro 64.6 %, DeepSWE v1.1 72.7 %, Terminal-Bench 2.1 88.8 %, DeepSWE/Terminal-Bench at ultra 91.9 %, AA Coding Agent Index 80, AA Intelligence Index 58.9, BrowseComp 90.4/92.2, Agents' Last Exam 52.7 %.

### claude-fable-5 — Claude Fable 5 (Anthropic)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-06-30 | 2026-06-09 | announced 06-09; access suspended 06-12 (export-control directive); redeployed 07-01 | https://www.anthropic.com/news/claude-fable-5-mythos-5 | 2026-06-09 | **corrected** |
| context | 500,000 | 1,000,000 | — | https://platform.claude.com/docs/en/models/fable-5/overview | 2026-10-21 | **corrected** |
| max output | 128,000 | 128,000 | — | same | — | verified |
| $/1M in | 3.00 | 10.00 | $12.50 5-min cache write, $20 1-h, $1 cache read | same | 2026-10-21 | **corrected** |
| $/1M out | 15.00 | 50.00 | Batch = 50 % off | same | 2026-10-21 | **corrected** |
| MMLU-Pro | 94.2 | — | Anthropic publishes **GMMLU** (93.2 % for Mythos 5), not MMLU-Pro, for Fable 5 | Anthropic Fable 5 System Card §8.19 | 2026-06-09 | **unverifiable** |
| GPQA Diamond | 88.5 | 94.1 | GPQA Diamond | https://openai.com/index/gpt-5-6/ (Academic table; competitor figures sourced from published system cards) | 2026-07-09 | **corrected** |
| SWE-bench | 89.2 | 95 | **SWE-bench Verified**, average of 5 trials, thinking blocks included. SWE-bench **Pro** = 80 | Anthropic Fable 5 System Card §8.2 | 2026-06-09 | **corrected** |
| MATH-500 | 98.4 | — | not published | — | — | **unverifiable** |
| Arena Elo | 1468 | — | — | — | — | **unverifiable** |
| HumanEval | 99.4 | — | — | — | — | **unverifiable** |
| tok/s | 110 | — | — | — | — | **unverifiable** |
| free tier | yes | no | included on Pro/Max/Team/Enterprise plans only through 2026-06-22; removed 2026-06-23, requires usage credits | https://www.anthropic.com/news/claude-fable-5-mythos-5 | 2026-06-09 | **corrected** |

> Surprise: Anthropic's own table (System Card Table 8.1.A) shows **Claude Opus 4.8 = 88.6** on SWE-bench Verified — the same number the catalogue attributes to GPT-5.6 Sol. Also note Fable 5's scores are *lower* than Mythos 5's because Fable falls back to Opus 4.8 on safety-triggered queries.

### grok-4-6 — Grok 4.6 (xAI)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-08-10 | 2026-08-12 | — | https://x.ai/news/grok-4-6 | 2026-08-12 | **corrected** |
| context | 256,000 | 500,000 | — | https://docs.x.ai/developers/models/grok-4.6 | 2026-10-21 | **corrected** |
| max output | 65,536 | — | not stated on the model page | https://docs.x.ai/developers/models/grok-4.6 | 2026-10-21 | **unverifiable** |
| $/1M in | 2.50 | 2.00 | 4.00 once the prompt reaches 200K | same | 2026-10-21 | **corrected** |
| $/1M out | 12.00 | 6.00 | 12.00 at ≥200K prompt (long-context tier) | same | 2026-10-21 | **corrected** |
| MMLU-Pro | 93.8 | — | — | https://x.ai/news/grok-4-6 | 2026-08-12 | **unverifiable** |
| GPQA Diamond | 87.2 | — | xAI's own eval table has no GPQA | same | 2026-08-12 | **unverifiable** |
| SWE-bench | 84.8 | — | xAI publishes APEX-SWE 56.4 %, Terminal-Bench 3.0 26 %, DeepSWE v1.1 65.9 % — no SWE-bench | same | 2026-08-12 | **unverifiable** |
| MATH-500 | 98.7 | — | — | — | — | **unverifiable** |
| Arena Elo | 1462 | — | — | — | — | **unverifiable** |
| HumanEval | 98.1 | — | — | — | — | **unverifiable** |
| tok/s | 130 | — | — | — | — | **unverifiable** |

> Surprise: Grok 4.6 has already been superseded by **Grok 4.7** (2026-09-21), and the catalogue's $12 output price is actually xAI's *long-context* tier, not the base rate.

### meta-muse-spark — Meta Muse Spark (Meta)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-08-14 | 2026-08-05 | No Muse release on 2026-08-14. Spark GA 2026-04-08; **1.1** 2026-07-09; **1.2** 2026-08-05; **1.3** 2026-09-02; Spark Open 2026-10-15 | https://ai.meta.com/research/ | 2026-08-05 | **corrected** |
| context | 500,000 | 1,000,000 | — | https://developer.meta.com/ai/models/muse-spark-1-2/ | 2026-10-21 | **corrected** |
| max output | 65,536 | — | not published | same | 2026-10-21 | **unverifiable** |
| $/1M in | 0.15 | 1.25 | $0.10 for the `-contributor` tier (data used to improve Meta's products) | same | 2026-10-21 | **corrected** |
| $/1M out | 0.60 | 4.25 | $0.20 contributor tier | same | 2026-10-21 | **corrected** |
| MMLU-Pro | 94.2 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 85.1 | — | — | — | — | **unverifiable** |
| SWE-bench | 84.1 | — | Meta publishes DeepSWE 54.9 % and Terminal-bench 2.1 82.9 % for 1.2 — no SWE-bench | https://deepmind.google/models/model-cards/gemini-3-7-flash/ (Meta-submitted comparison table) | 2026-08-13 | **unverifiable** |
| MATH-500 | 94.7 | — | — | — | — | **unverifiable** |
| Arena Elo | 1452 | — | Code Arena (WebDev) Elo 1535 for Muse Spark 1.2 — **different metric** | same | 2026-08-13 | **unverifiable** |
| HumanEval | 95.8 | — | — | — | — | **unverifiable** |
| tok/s | 125 | — | AA measures 114.5 tok/s for Muse Spark 1.3 (max) — **third-party measurement** | https://artificialanalysis.ai/leaderboards/models | 2026-10-21 | **unverifiable** |
| free tier | yes | partly | Meta AI app is free; the **Meta Model API is paid** ($1.25/$4.25, or $0.10/$0.20 contributor tier) | https://developer.meta.com/ai/models/muse-spark-1-2/ | 2026-10-21 | **corrected** |

> Surprise: Google DeepMind's Gemini 3.7 Flash model card independently confirms Meta's own price row ($1.25 in / $4.25 out for Muse Spark 1.2) — a rare cross-vendor confirmation.

### mistral-3-large — "Mistral 3 Large" (Mistral AI)

**No such release exists.** Mistral's 2026 model releases: Small 4 (2026-03-17), Medium 3.5 (2026-05-22), OCR 4 (2026-06-23), Leanstral 1.5 (2026-07-02), Robostral Navigate (2026-07-08), Shieldstral (2026-08-04), Large 4 (2026-10-06), Voxtral 3 (2026-10-20). Nothing on 2026-07-24.

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-07-24 | 2025-12-02 | No release on that date. Nearest real model: **Mistral Large 3** (2025-12-02) | https://mistral.ai/news/mistral-3/ · https://docs.mistral.ai/getting-started/models/models_overview/ | 2026-10-21 | **corrected** |
| context | 256,000 | 256k | for Mistral Large 3 | https://docs.mistral.ai/models/mistral-large-3-25-12 | 2025-12-02 | **corrected** |
| max output | 16,384 | — | not stated | https://docs.mistral.ai/models/mistral-large-3-25-12 | — | **unverifiable** |
| $/1M in | 0.90 | 0.50 | Mistral Large 3 | same | 2025-12-02 | **corrected** |
| $/1M out | 2.70 | 1.50 | Mistral Large 3 | same | 2025-12-02 | **corrected** |
| MMLU-Pro | 92.5 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 82.1 | — | — | — | — | **unverifiable** |
| SWE-bench | 81.2 | — | — | — | — | **unverifiable** |
| MATH-500 | 93.4 | — | — | — | — | **unverifiable** |
| Arena Elo | 1445 | — | — | — | — | **unverifiable** |
| HumanEval | 92.8 | — | — | — | — | **unverifiable** |
| tok/s | 90 | — | — | — | — | **unverifiable** |

> Surprise: the catalogue's "Mistral 3 Large / 2026-07-24" looks like a date slip from **Mistral Large 2** (2025-07-24) onto the wrong model.

### apple-intelligence-foundation-2 — "Apple Foundation 2" (Apple)

**No model by that name exists.** Apple announced the "next generation of Apple Foundation Models" (on-device + Private Cloud Compute) at WWDC26. Apple publishes no per-token API price and none of the benchmark columns this catalogue claims.

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-06-10 | 2026-06-08 | WWDC26 newsroom. (Apple's own ML-research page with a similar headline is dated 2024-06-10 — the first-generation models) | https://www.apple.com/newsroom/2026/06/apple-intelligence-brings-powerful-ai-capabilities-into-everyday-experiences/ | 2026-06-08 | **corrected** |
| context | 32,000 | — | no context-window figure published | https://developer.apple.com/apple-intelligence/ | 2026-10-21 | **unverifiable** |
| max output | 4,096 | — | not published | same | 2026-10-21 | **unverifiable** |
| $/1M in | 0 | no metered per-token price | on-device + Private Cloud Compute; App Store Small Business Program (<2M installs) gets PCC access at no cloud API cost | https://developer.apple.com/apple-intelligence/ | 2026-10-21 | verified |
| $/1M out | 0 | no metered per-token price | same | same | 2026-10-21 | verified |
| MMLU-Pro | 81.5 | — | Apple publishes human-preference, IFEval and writing evals — not MMLU-Pro | https://machinelearning.apple.com/research/introducing-apple-foundation-models | 2024-06-10 | **unverifiable** |
| GPQA Diamond | 65.4 | — | — | same | — | **unverifiable** |
| SWE-bench | 45.1 | — | — | — | — | **unverifiable** |
| MATH-500 | 72.8 | — | — | — | — | **unverifiable** |
| Arena Elo | 1380 | — | — | — | — | **unverifiable** |
| HumanEval | 68.2 | — | — | — | — | **unverifiable** |
| tok/s | 85 | — | Apple's only published generation rate is **~30 tok/s on iPhone 15 Pro** for the *2024* on-device model | https://machinelearning.apple.com/research/introducing-apple-foundation-models | 2024-06-10 | **unverifiable** |
| free tier | yes | yes | runs on-device; no API charge | https://developer.apple.com/apple-intelligence/ | 2026-10-21 | verified |

> Surprise: the whole benchmark block for this row is invented. Apple's published evaluation methodology is human-preference based — there is no Apple MMLU-Pro/GPQA/SWE-bench number to quote.

### qwen-3-8-max — Qwen 3.8 Max (Alibaba Cloud)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-08-08 | 2026-08-03 | weights released the following week | https://www.alibabacloud.com/blog/alibaba-unveils-qwen3-8-max-its-largest-and-most-capable-flagship-model-to-date_603420 | 2026-08-03 | **corrected** |
| context | 256,000 | 1,000,000 | "up to 1 million tokens"; Model Studio metadata gives 983,616 (the 2^20-scaled API limit — *third-party* figure from Artificial Analysis) | https://www.alibabacloud.com/blog/alibaba-unveils-qwen3-8-max-its-largest-and-most-capable-flagship-model-to-date_603420 | 2026-08-03 | **corrected** |
| max output | 32,768 | — | not stated on the pages read | https://www.alibabacloud.com/help/en/model-studio/models | 2026-10-19 | **unverifiable** |
| $/1M in | 0.45 | 2.00 | $1.65 Global list price; $2.00 International (Singapore) and US | https://www.alibabacloud.com/help/en/model-studio/model-pricing | 2026-10-19 | **corrected** |
| $/1M out | 1.50 | 6.00 | $4.951 Global list price | same | 2026-10-19 | **corrected** |
| MMLU-Pro | 92.5 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 84.8 | — | — | — | — | **unverifiable** |
| SWE-bench | 85.4 | — | — | — | — | **unverifiable** |
| MATH-500 | 97.6 | — | — | — | — | **unverifiable** |
| Arena Elo | 1452 | — | Alibaba states "fifth in Text Arena" and "second in Vision Arena" but publishes **no Elo number** | https://www.alibabacloud.com/blog/alibaba-unveils-qwen3-8-max-its-largest-and-most-capable-flagship-model-to-date_603420 | 2026-08-03 | **unverifiable** |
| HumanEval | 97.5 | — | — | — | — | **unverifiable** |
| tok/s | 100 | — | AA measures 40.4 tok/s for Qwen3.8 Max (0902) — **third-party measurement** | https://artificialanalysis.ai/leaderboards/models | 2026-10-21 | **unverifiable** |
| free tier | yes | yes (limited) | 1-million-token free quota, **Singapore region only**, 90 days from activation/release | https://www.alibabacloud.com/help/en/model-studio/model-pricing | 2026-10-19 | verified |

> Surprise: Alibaba's Model Studio pricing table lists `qwen3.8-max` **and** `qwen3.8-max-0902` separately, and the catalogue's "Qwen 3.8 Max" pricing matches neither.

### kimi-k3 — Kimi K3 (Moonshot AI)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-07-15 | 2026-07-16 | weights promised by 2026-07-27 | https://www.kimi.ai/blog/kimi-k3 · https://www.kimi.ai/blog/ | 2026-07-16 | **corrected** |
| context | 1,000,000 | 1,000,000 | — | https://www.kimi.ai/blog/kimi-k3 | 2026-07-16 | verified |
| max output | 65,536 | 131,072 | `max_completion_tokens` defaults to 131,072 and can be raised to 1,048,576 | https://platform.kimi.ai/docs/guide/kimi-k3-quickstart | 2026-10-21 | **corrected** |
| $/1M in | 0.50 | 3.00 | cache-miss input; cache-hit input $0.30 | https://www.kimi.ai/blog/kimi-k3 | 2026-07-16 | **corrected** |
| $/1M out | 2.00 | 15.00 | — | same | 2026-07-16 | **corrected** |
| MMLU-Pro | 94.2 | — | Moonshot's K3 benchmark table is an image; no machine-readable MMLU-Pro. AA measures 80.5 for K3 (max) — **third-party** | https://artificialanalysis.ai/leaderboards/models | 2026-10-21 | **unverifiable** |
| GPQA Diamond | 86.5 | — | AA measures 93.5 for K3 (max) — **third-party** | same | 2026-10-21 | **unverifiable** |
| SWE-bench | 86.2 | — | Kimi cites **DeepSWE v1.1 = 67.3** (mini-SWE-agent harness) — a different benchmark | https://www.kimi.ai/blog/kimi-k3 | 2026-07-16 | **unverifiable** |
| MATH-500 | 98.1 | — | — | — | — | **unverifiable** |
| Arena Elo | 1455 | — | — | — | — | **unverifiable** |
| HumanEval | 98.6 | — | — | — | — | **unverifiable** |
| tok/s | 90 | — | AA measures 41.2 tok/s for Kimi K3 (max) — **third-party measurement** | https://artificialanalysis.ai/leaderboards/models | 2026-10-21 | **unverifiable** |
| free tier | yes | partly | kimi.ai web chat is free; the **API requires a minimum $1 top-up** before K3 unlocks | https://platform.kimi.ai/docs/guide/kimi-k3-quickstart | 2026-10-21 | **corrected** |

> Surprise: the catalogue's "$0.50 / $2.00" is roughly Moonshot's *cache-hit* input price ($0.30) crossed with a wrong output price — the real list price is $3.00 / $15.00, which is 7× the catalogue's output number.

### gemini-3-7-flash — Gemini 3.7 Flash (Google)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-08-15 | 2026-08-13 | **deprecated**; retirement 2027-01-28; API requests auto-route to `gemini-3.8-flash` | https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-3-7-flash/ · https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/model-versions | 2026-08-13 | **corrected** |
| context | 2,000,000 | 1,048,576 | input token limit | https://ai.google.dev/gemini-api/docs/models/gemini-3.7-flash | 2026-10-12 | **corrected** |
| max output | 65,536 | 65,536 | — | same | — | verified |
| $/1M in | 0.15 | 0.75 | introductory price through 2026-12-31; **$1.50 from 2027-01-01** | https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-3-7-flash/ | 2026-08-13 | **corrected** |
| $/1M out | 0.60 | 3.75 | $7.50 from 2027-01-01 | same | 2026-08-13 | **corrected** |
| MMLU-Pro | 93.6 | — | model card publishes no MMLU-Pro | https://deepmind.google/models/model-cards/gemini-3-7-flash/ | 2026-08-13 | **unverifiable** |
| GPQA Diamond | 87.8 | — | not published | same | 2026-08-13 | **unverifiable** |
| SWE-bench | 86.5 | — | card publishes DeepSWE v1.1 65.3 %, Terminal-bench 2.1 85.8 % — no SWE-bench | same | 2026-08-13 | **unverifiable** |
| MATH-500 | 98.8 | — | — | — | — | **unverifiable** |
| Arena Elo | 1458 | — | card reports **Code Arena (WebDev) Elo 1588** — a different leaderboard from Chatbot Arena | same | 2026-08-13 | **unverifiable** |
| HumanEval | 98.4 | — | — | — | — | **unverifiable** |
| tok/s | 180 | — | — | — | — | **unverifiable** |
| free tier | yes | yes | Gemini API has a Free Tier (rate-limited) | https://ai.google.dev/gemini-api/docs/pricing | 2026-10-21 | verified |

> Surprise: this model was already deprecated and superseded by **Gemini 3.8 Flash** (2026-09-02) before the catalogue's own release date.

### deepseek-r2 — "DeepSeek R2" (DeepSeek)

**No such model exists.** DeepSeek's 2026 API line is V4 Pro / V4 Flash (2026-04-24), V4-Flash public beta (2026-07-31), V4-Pro GA (2026-08-13), V4-Flash-Vision-Exp (2026-08-21), V4.1 Flash (2026-09-10) and V4.1-Flash-1017 (2026-10-17). There has been no "R" model since DeepSeek-R1 (2025-01-20).

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-06-25 | no such release | nearest real model: **DeepSeek V4 Pro** (API 2026-04-24, GA 2026-08-13) | https://api-docs.deepseek.com/updates/ | 2026-10-21 | **corrected** |
| context | 262,144 | — | for a nonexistent model. V4 Pro is listed at 1,000,000 by Artificial Analysis (**third-party**) | https://api-docs.deepseek.com/updates/ | 2026-10-21 | **unverifiable** |
| max output | 65,536 | — | — | — | — | **unverifiable** |
| $/1M in | 0.40 | — | V4 pricing moved to peak/off-peak from 2026-08-16; the table did not render to text | https://api-docs.deepseek.com/quick_start/pricing | 2026-10-21 | **unverifiable** |
| $/1M out | 1.60 | — | same | same | 2026-10-21 | **unverifiable** |
| MMLU-Pro | 93.8 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 87.6 | — | V4.1 Flash publishes GPQA Diamond 90.9 — a **different model** | https://api-docs.deepseek.com/updates/ | 2026-09-10 | **unverifiable** |
| SWE-bench | 87.4 | — | — | — | — | **unverifiable** |
| MATH-500 | 99.0 | — | — | — | — | **unverifiable** |
| Arena Elo | 1456 | — | — | — | — | **unverifiable** |
| HumanEval | 98.8 | — | — | — | — | **unverifiable** |
| tok/s | 85 | — | — | — | — | **unverifiable** |
| free tier | yes | — | chat.deepseek.com is free, but no "R2" API exists | https://api-docs.deepseek.com/ | 2026-10-21 | **unverifiable** |

> Surprise: the catalogue's "DeepSeek R2" date (2026-06-25) sits right next to DeepSeek's 2026-07-24 retirement of the `deepseek-chat` / `deepseek-reasoner` aliases — the R-series was already retired, not extended.

### gpt-5-6-terra — GPT-5.6 Terra (OpenAI)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-07-28 | 2026-07-09 | same day as Sol and Luna | https://openai.com/index/gpt-5-6/ | 2026-07-09 | **corrected** |
| context | 500,000 | 1,050,000 | max input 922,000 | https://developers.openai.com/api/docs/models/gpt-5.6-terra | 2026-10-21 | **corrected** |
| max output | 16,384 | 128,000 | — | same | 2026-10-21 | **corrected** |
| $/1M in | 0.50 | 2.00 | 4.00 if prompt >272K. Launch $2.50 → **−20 % on 2026-07-30** | https://openai.com/index/advancing-the-price-performance-frontier-with-gpt-5-6/ | 2026-07-30 | **corrected** |
| $/1M out | 1.50 | 12.00 | 18.00 if prompt >272K | same | 2026-07-30 | **corrected** |
| MMLU-Pro | 90.1 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 82.3 | 92.9 | GPQA Diamond | https://openai.com/index/gpt-5-6/ | 2026-07-09 | **corrected** |
| SWE-bench | 75.4 | 63.4 | **SWE-bench Pro** | same | 2026-07-09 | **corrected** |
| MATH-500 | 94.1 | — | — | — | — | **unverifiable** |
| Arena Elo | 1420 | — | — | — | — | **unverifiable** |
| HumanEval | 94.1 | — | — | — | — | **unverifiable** |
| tok/s | 150 | — | AA measures 127.8 tok/s for Terra (max) — **third-party measurement** | https://artificialanalysis.ai/leaderboards/models | 2026-10-21 | **unverifiable** |

> Surprise: the catalogue's Terra price ($0.50/$1.50) is *cheaper than the real model by 4×*. The real Terra at $2/$12 is exactly what Google DeepMind's Gemini 3.7 Flash model card lists.

### gpt-5-6-luna — GPT-5.6 Luna (OpenAI)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-07-28 | 2026-07-09 | — | https://openai.com/index/gpt-5-6/ | 2026-07-09 | **corrected** |
| context | 256,000 | 1,050,000 | max input 922,000 | https://developers.openai.com/api/docs/models/gpt-5.6-luna | 2026-10-21 | **corrected** |
| max output | 8,192 | 128,000 | — | same | 2026-10-21 | **corrected** |
| $/1M in | 0.10 | 0.20 | 0.40 if prompt >272K. Launch $1 → **−80 % on 2026-07-30** | https://openai.com/index/advancing-the-price-performance-frontier-with-gpt-5-6/ | 2026-07-30 | **corrected** |
| $/1M out | 0.30 | 1.20 | 1.80 if prompt >272K | same | 2026-07-30 | **corrected** |
| MMLU-Pro | 85.1 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 70.1 | 92.3 | GPQA Diamond | https://openai.com/index/gpt-5-6/ | 2026-07-09 | **corrected** |
| SWE-bench | 60.1 | 62.7 | **SWE-bench Pro** | same | 2026-07-09 | **corrected** |
| MATH-500 | 88.1 | — | — | — | — | **unverifiable** |
| Arena Elo | 1390 | — | — | — | — | **unverifiable** |
| HumanEval | 89.1 | — | — | — | — | **unverifiable** |
| tok/s | 300 | — | — | — | — | **unverifiable** |
| free tier | yes | no | Free/Go tiers get **Terra**; Luna needs Plus+ | https://openai.com/index/gpt-5-6/ | 2026-07-09 | **corrected** |

> Surprise: Luna's catalogue GPQA of 70.1 is below DeepSeek-R1's 71.5 from 2025, which is implausible for a model OpenAI positions as "outperforms Fable 5 at ~1/16 the cost".

### claude-fable-5-haiku — "Claude Fable 5 Haiku" (Anthropic)

**No such model exists.** Anthropic's Fable line is Fable 5 (2026-06-09) and Fable 5.1 (2026-09-01); the Haiku line is Haiku 4.5 (2025-10-01) and Haiku 5.5 (from $0.10/$0.50, 1M context, 128K output).

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-06-30 | no such model | closest real models: `claude-haiku-5-5` (AA releaseDate 2026-10-07) and `claude-fable-5-1` (2026-09-01) | https://platform.claude.com/docs/en/about-claude/models/overview · https://platform.claude.com/docs/en/about-claude/model-deprecations | 2026-10-21 | **corrected** |
| context | 100,000 | — | for a nonexistent model; Haiku 5.5 = 1,000,000 | same | 2026-10-21 | **unverifiable** |
| max output | 8,192 | — | Haiku 5.5 = 128,000 | same | 2026-10-21 | **unverifiable** |
| $/1M in | 0.15 | — | Haiku 5.5 = from $0.10 | same | 2026-10-21 | **unverifiable** |
| $/1M out | 0.50 | — | Haiku 5.5 = from $0.50 | same | 2026-10-21 | **unverifiable** |
| MMLU-Pro | 84.1 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 68.1 | — | — | — | — | **unverifiable** |
| SWE-bench | 65.2 | — | — | — | — | **unverifiable** |
| MATH-500 | 85.1 | — | — | — | — | **unverifiable** |
| Arena Elo | 1385 | — | — | — | — | **unverifiable** |
| HumanEval | 88.1 | — | — | — | — | **unverifiable** |
| tok/s | 280 | — | AA measures 236.0 tok/s for Haiku 5.5 (max) — **third-party measurement** | https://artificialanalysis.ai/leaderboards/models | 2026-10-21 | **unverifiable** |
| free tier | yes | — | Haiku 5.5 is a paid API model | https://platform.claude.com/docs/en/about-claude/models/overview | 2026-10-21 | **unverifiable** |

> Surprise: Anthropic never shipped a "Haiku" in the Fable/Mythos tier — Haiku remains a separate, much cheaper line.

---

## 2025-release models (checked more briefly, all fields still checked)

### gpt-5-5-terra — "GPT-5.5 Terra" (OpenAI)

There is no "GPT-5.5 Terra": *Terra* is a GPT-5.6 tier. The real **GPT-5.5** launched **2026-04-23**, not 2025-11-15.

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2025-11-15 | 2026-04-23 | — | https://openai.com/index/introducing-gpt-5-5/ | 2026-04-23 | **corrected** |
| context | 500,000 | 1,000,000 | "with a 1M context window"; 400K in Codex | https://openai.com/index/introducing-gpt-5-5/ | 2026-04-23 | **corrected** |
| max output | 32,768 | — | not stated on the announcement; pricing page shows a "<272K context" tier | https://developers.openai.com/api/docs/pricing | 2026-10-21 | **unverifiable** |
| $/1M in | 2.00 | 5.00 | $10.00 for prompts >272K | same | 2026-10-21 | **corrected** |
| $/1M out | 8.00 | 30.00 | $45.00 for prompts >272K | same | 2026-10-21 | **corrected** |
| MMLU-Pro | 92.4 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 84.1 | 93.6 | GPQA Diamond | https://openai.com/index/introducing-gpt-5-5/ | 2026-04-23 | **corrected** |
| SWE-bench | 80.1 | 58.6 | **SWE-bench Pro (Public)**; Terminal-Bench 2.0 = 82.7 | same | 2026-04-23 | **corrected** |
| MATH-500 | 96.5 | — | — | — | — | **unverifiable** |
| Arena Elo | 1405 | — | — | — | — | **unverifiable** |
| HumanEval | 94.2 | — | — | — | — | **unverifiable** |
| tok/s | 100 | — | — | — | — | **unverifiable** |

> Surprise: the catalogue places GPT-5.5 in 2025 and calls it "Terra"; it is actually an April-2026 model priced at $5/$30.

### claude-fable-4-5 — "Claude Fable 4.5" (Anthropic)

**No such model exists.** Anthropic's 4.5-generation models are `claude-opus-4-5-20251101` and `claude-haiku-4-5-20251001`; the Fable tier begins at Fable 5.

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2025-10-22 | no such model | closest: Opus 4.5 (2025-11-01) / Haiku 4.5 (2025-10-01) | https://platform.claude.com/docs/en/about-claude/model-deprecations | 2026-10-21 | **corrected** |
| context → tok/s (11 claims) | 200,000 / 16,384 / 3.00 / 15.00 / 91.2 / 83.5 / 81.1 / 95.1 / 1410 / 95.4 / 90 | — | no such model, so no field can be sourced | same | 2026-10-21 | **unverifiable** (11) |

### grok-4-5 — Grok 4.5 (xAI)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2025-12-05 | 2026-07-16 | xAI's announcement is dated Jul 16, 2026; Artificial Analysis lists 2026-07-08 (**third-party**) | https://x.ai/news/grok-4-5 | 2026-07-16 | **corrected** |
| context | 128,000 | 500,000 | — | https://docs.x.ai/developers/models | 2026-10-21 | **corrected** |
| max output | 16,384 | — | not stated | same | 2026-10-21 | **unverifiable** |
| $/1M in | 2.00 | 2.00 | $4.00 at ≥200K prompt | same | 2026-10-21 | verified |
| $/1M out | 10.00 | 6.00 | $12.00 at ≥200K prompt | same | 2026-10-21 | **corrected** |
| MMLU-Pro | 90.8 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 82.1 | — | — | — | — | **unverifiable** |
| SWE-bench | 79.2 | 64.7 | **SWE-bench Pro**; DeepSWE 1.1 = 53 %, Terminal-Bench 2.1 = 83.3 %, SWE Marathon = 29.0 % | https://x.ai/news/grok-4-5 | 2026-07-16 | **corrected** |
| MATH-500 | 95.8 | — | — | — | — | **unverifiable** |
| Arena Elo | 1402 | — | — | — | — | **unverifiable** |
| HumanEval | 94.8 | — | — | — | — | **unverifiable** |
| tok/s | 110 | 80 | "served at fast-model speeds of **80 TPS**" — first-party | https://x.ai/news/grok-4-5 | 2026-07-16 | **corrected** |

> Surprise: Grok 4.5 is the only row in the catalogue with a **first-party** throughput number, and the catalogue overstates it by 37 %.

### meta-muse-gen-1 — "Meta Muse Gen 1" (Meta)

**No such model exists.** Meta's Muse family: Muse 3B / 11B (Feb 2025), Muse Spark (2026-04-08), Spark 1.1 (2026-07-09), 1.2 (2026-08-05), 1.3 (2026-09-02), Muse Spark Open (2026-10-15), Muse Wonder / Wonder Full, Muse Glimmer, Muse Image, Muse Voice Transcribe. No "Gen 1" and no 2025-09-18 release.

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2025-09-18 | no such model | — | https://ai.meta.com/research/ | 2026-10-21 | **corrected** |
| context → tok/s (12 claims) | 256,000 / 16,384 / 0.15 / 0.60 / 89.2 / 80.1 / 71.3 / 90.1 / 1395 / 91.2 / 100 / yes | — | no such model, so no field can be sourced | same | 2026-10-21 | **unverifiable** (12) |

### qwen-3-5-max — Qwen 3.5 Max (Alibaba Cloud)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2025-11-20 | 2026-02 | Qwen3.5 family announced Feb 2026 ("Qwen3.5: Towards Native Multimodal Agents"). The exact **Qwen3.5-Max** GA date is not machine-readable (qwen.ai renders client-side); Model Studio's price table lists no `qwen3.5-max` model ID at all | https://qwen.ai/blog?id=qwen3.5 | 2026-02-17 | **corrected** (approximate) |
| context | 128,000 | — | Model Studio lists 1M for qwen3.5-plus/flash, not for a Max variant | https://www.alibabacloud.com/help/en/model-studio/model-pricing | 2026-10-19 | **unverifiable** |
| max output | 16,384 | — | not published | same | 2026-10-19 | **unverifiable** |
| $/1M in | 0.30 | — | no `qwen3.5-max` row on the price table | same | 2026-10-19 | **unverifiable** |
| $/1M out | 1.00 | — | same | same | 2026-10-19 | **unverifiable** |
| MMLU-Pro | 90.5 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 81.2 | — | — | — | — | **unverifiable** |
| SWE-bench | 73.0 | — | — | — | — | **unverifiable** |
| MATH-500 | 93.4 | — | — | — | — | **unverifiable** |
| Arena Elo | 1400 | — | Qwen3.5-Max-Preview was deployed on Arena but no Elo figure is published | https://qwen.ai/blog?id=qwen3.5-max-preview | 2026-02-17 | **unverifiable** |
| HumanEval | 92.5 | — | — | — | — | **unverifiable** |
| tok/s | 85 | — | — | — | — | **unverifiable** |
| free tier | yes | — | Model Studio free quotas are region-limited (Singapore); no `qwen3.5-max` row to confirm | https://www.alibabacloud.com/help/en/model-studio/model-pricing | 2026-10-19 | **unverifiable** |

### kimi-k2-7 — "Kimi K2.7" (Moonshot AI)

The real model is **Kimi K2.7 Code**, released **2026-06-12**; there is no general "Kimi K2.7" in Moonshot's research blog (which lists K2 2025-07-11, K2 Thinking 2025-11-06, K2.5 2026-01-27, K2.6 2026-04-20, K3 2026-07-16).

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2025-10-10 | 2026-06-12 | Kimi K2.7 **Code** (image asset paths on the Moonshot page are dated 2026-06-12/13; MS Foundry public preview from 2026-07-01) | https://www.kimi.ai/resources/kimi-k2-7-code | 2026-06-12 | **corrected** |
| context | 1,000,000 | 262,144 | 256K context | same | 2026-06-12 | **corrected** |
| max output | 16,384 | — | not stated | same | 2026-06-12 | **unverifiable** |
| $/1M in | 0.40 | 0.95 | cache-miss input $0.95 (cache hit $0.19) | same | 2026-06-12 | **corrected** |
| $/1M out | 1.50 | 4.00 | — | same | 2026-06-12 | **corrected** |
| MMLU-Pro | 89.4 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 80.5 | — | — | — | — | **unverifiable** |
| SWE-bench | 71.2 | — | K2.7 Code publishes Kimi Code Bench v2 62.0, Program Bench 53.6, MLS Bench Lite 35.1, MCP Atlas 76.0, MCP Mark Verified 81.1 — no SWE-bench | https://www.kimi.ai/resources/kimi-k2-7-code | 2026-06-12 | **unverifiable** |
| MATH-500 | 92.1 | — | — | — | — | **unverifiable** |
| Arena Elo | 1390 | — | — | — | — | **unverifiable** |
| HumanEval | 91.8 | — | — | — | — | **unverifiable** |
| tok/s | 80 | — | — | — | — | **unverifiable** |
| free tier | yes | partly | kimi.ai web chat is free; the API is paid; Kimi Code plans start at $15/month | https://www.kimi.ai/membership/pricing | 2026-10-21 | **corrected** |

### gemini-3-5-flash — Gemini 3.5 Flash (Google)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2025-08-12 | 2026-05-19 | launched at Google I/O 26 | https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/model-versions | 2026-05-19 | **corrected** |
| context | 1,000,000 | 1,048,576 | catalogue value is the rounded marketing figure | https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash | 2026-10-21 | **corrected** |
| max output | 8,192 | 65,536 | — | same | 2026-10-21 | **corrected** |
| $/1M in | 0.10 | 2.00 | last published list price; Gemini 3.5 Flash is deprecated and has been removed from the live pricing table | https://ai.google.dev/gemini-api/docs/pricing | 2026-10-21 | **corrected** |
| $/1M out | 0.40 | 12.00 | same | same | 2026-10-21 | **corrected** |
| MMLU-Pro | 87.5 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 75.2 | — | — | — | — | **unverifiable** |
| SWE-bench | 68.2 | — | — | — | — | **unverifiable** |
| MATH-500 | 91.4 | — | — | — | — | **unverifiable** |
| Arena Elo | 1385 | — | — | — | — | **unverifiable** |
| HumanEval | 90.1 | — | — | — | — | **unverifiable** |
| tok/s | 160 | — | — | — | — | **unverifiable** |
| free tier | yes | yes | Gemini API Free Tier: "Free of charge" for 3.5 Flash / 3.5 Flash-Lite | https://ai.google.dev/gemini-api/docs/pricing | 2026-10-21 | verified |

### deepseek-r1 — DeepSeek R1 (DeepSeek)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2025-01-20 | 2025-01-20 | `deepseek-reasoner` → DeepSeek-R1 | https://api-docs.deepseek.com/updates/ · https://github.com/deepseek-ai/DeepSeek-R1 | 2025-01-20 | verified |
| context | 128,000 | 128K | — | https://github.com/deepseek-ai/DeepSeek-R1 | 2025-01-20 | verified |
| max output | 8,192 | 32,768 | the model's evaluation max generation length; the retired API endpoint's `max_tokens` limit is not stated in current docs | same | 2025-01-20 | **corrected** |
| $/1M in | 0.55 | no longer sold | the `deepseek-reasoner` endpoint was retired; the API now serves V4.1 Flash at the Flash price | https://api-docs.deepseek.com/quick_start/pricing | 2026-10-21 | **corrected** |
| $/1M out | 2.19 | no longer sold | same | same | 2026-10-21 | **corrected** |
| MMLU-Pro | 89.2 | 84.0 | MMLU-Pro (EM) | https://github.com/deepseek-ai/DeepSeek-R1 | 2025-01-20 | **corrected** |
| GPQA Diamond | 71.5 | 71.5 | GPQA-Diamond (Pass@1) | same | 2025-01-20 | verified |
| SWE-bench | 49.2 | 49.2 | **SWE Verified (Resolved)** | same | 2025-01-20 | verified |
| MATH-500 | 97.3 | 97.3 | MATH-500 (Pass@1) | same | 2025-01-20 | verified |
| Arena Elo | 1390 | — | — | — | — | **unverifiable** |
| HumanEval | 92.0 | — | not in DeepSeek's R1 evaluation table | https://github.com/deepseek-ai/DeepSeek-R1 | 2025-01-20 | **unverifiable** |
| tok/s | 60 | — | — | — | — | **unverifiable** |
| free tier | yes | yes | chat.deepseek.com is free; the API is paid and the R1 endpoint is retired | https://api-docs.deepseek.com/ | 2026-10-21 | verified |

> Surprise: this is the **best-corroborated row in the catalogue** — GPQA 71.5, SWE-bench Verified 49.2 and MATH-500 97.3 are all exactly DeepSeek's published numbers. Only MMLU-Pro, max output and the (now dead) price are wrong.

### mistral-2-large — Mistral Large 2 (Mistral AI)

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2025-07-24 | 2025-07-24 | `mistral-large-2407`. Caution: Mistral's own news page renders the year as 2024 | https://mistral.ai/news/mistral-large-2407/ | 2025-07-24 | verified |
| context | 128,000 | 128k | — | same | 2025-07-24 | verified |
| max output | 8,192 | — | not stated | https://docs.mistral.ai/getting-started/models/models_overview/ | 2026-10-21 | **unverifiable** |
| $/1M in | 2.00 | 2.00 at launch | model **retired** (deprecated 2025-07-31 per the docs lifecycle table); no current price | https://docs.mistral.ai/getting-started/models/models_overview/ | 2026-10-21 | **corrected** (stop claiming) |
| $/1M out | 6.00 | 6.00 at launch | same | same | 2026-10-21 | **corrected** (stop claiming) |
| MMLU-Pro | 84.0 | — | — | — | — | **unverifiable** |
| GPQA Diamond | 70.1 | — | — | — | — | **unverifiable** |
| SWE-bench | 61.1 | — | — | — | — | **unverifiable** |
| MATH-500 | 82.4 | — | — | — | — | **unverifiable** |
| Arena Elo | 1370 | — | — | — | — | **unverifiable** |
| HumanEval | 88.5 | — | — | — | — | **unverifiable** |
| tok/s | 75 | — | — | — | — | **unverifiable** |

---

## Three rows missed by the first pass

These three rows were added to the catalogue after the first verification round. All 39 claims were checked against primary sources in the same way as the first 22 rows: **verified 3, corrected 13, unverifiable 23**.

### claude-fable-5-sonnet — "Claude Fable 5 Sonnet" (Anthropic)

**Anthropic has no product under this name.** "Fable 5 Sonnet" combines two separate Anthropic product lines: the **Fable / Mythos** tier (frontier, $10 / $50 per MTok) and the **Sonnet** tier (fast, mid-cost). Anthropic's full model price list contains Fable 5.1, Fable 5, Mythos 5.1, Mythos 5, Opus 5.5 / 5 / 4.8 / 4.7 / 4.6 / 4.5 / 4.1 / 4, Sonnet 5.5 / 5 / 4.6 / 4.5 / 4, Haiku 5.5 / 4.5 / 3.5 — and no "Fable 5 Sonnet". The model that actually occupies the "mid-tier Anthropic" slot today is **Claude Sonnet 5.5** (released 2026-09-28, `claude-sonnet-5-5`, 1M context, 128K max output, $2 / $10).

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-06-30 | no such model | Anthropic's Fable/Mythos tier and Sonnet tier are distinct; the real mid-tier model is **Claude Sonnet 5.5**, released 2026-09-28 | https://platform.claude.com/docs/en/about-claude/pricing · https://platform.claude.com/docs/en/models/sonnet-5-5/overview | 2026-10-21 | **corrected** (model not found) |
| context | 200,000 | — | for a model that does not exist; Sonnet 5.5 = 1,000,000 (200k is the *old* 4.5-generation window) | same | 2026-10-21 | **unverifiable** |
| max output | 16,384 | — | Sonnet 5.5 = 128K (300K via the Batch API beta header) | https://platform.claude.com/docs/en/models/sonnet-5-5/overview | 2026-10-21 | **unverifiable** |
| $/1M in | 1.50 | — | $1.50/M input matches **no** current Anthropic model; Sonnet 5.5 = $2.00 | https://platform.claude.com/docs/en/about-claude/pricing | 2026-10-21 | **unverifiable** |
| $/1M out | 6.00 | — | Sonnet 5.5 = $10.00 (the $3/$15 Sonnet 4.5/4.6 rate is the closest to the catalogue's figure, and it is two generations old) | same | 2026-10-21 | **unverifiable** |
| MMLU-Pro | 89.5 | — | Anthropic publishes no MMLU-Pro for Sonnet 5.5 | https://www.anthropic.com/claude-sonnet-5-5 | 2026-09-28 | **unverifiable** |
| GPQA Diamond | 81.1 | — | not published | same | 2026-09-28 | **unverifiable** |
| SWE-bench | 81.5 | — | no SWE-bench figure for Sonnet 5.5; Anthropic publishes Terminal-Bench 4.0 70.6 %, FrontierCode 1.1 Main 46.2 %, CursorBench 4.0 55.5 % — different benchmarks | same | 2026-09-28 | **unverifiable** |
| MATH-500 | 92.1 | — | not published | same | 2026-09-28 | **unverifiable** |
| Arena Elo | 1435 | — | Chatbot Arena not retrievable | https://lmarena.ai/leaderboard | 2026-10-21 | **unverifiable** |
| HumanEval | 96.1 | — | not published | — | — | **unverifiable** |
| tok/s | 130 | — | Anthropic publishes only "generates outputs 30 %+ faster than Sonnet 5" — a relative, not absolute, figure | https://www.anthropic.com/claude-sonnet-5-5 | 2026-09-28 | **unverifiable** |
| free tier | no | no | every Claude API model is paid; new users get a one-off credit grant, not a free tier | https://platform.claude.com/docs/en/about-claude/pricing | 2026-10-21 | verified |

> Surprise: the catalogue's "$1.50 / $6.00" price point is *anthropomorphised* — Anthropic's actual ladder is $0.10–$0.50 (Haiku 5.5), $2 / $10 (Sonnet 5.5), $4 / $20 (Opus 5.5), $10 / $50 (Fable 5 / Mythos 5). There has never been a $1.50 / $6.00 Claude model.

**Prose in this row that the sources contradict**

| catalogue prose | what the source says |
|---|---|
| headline: "mid-tier powerhouse, balancing the architectural genius of Mythos with affordable API limits" | no such model; Fable/Mythos ($10/$50) and Sonnet ($2/$10) are separate tiers, not a blend |
| "The direct upgrade to the legendary 3.7 Sonnet" | Claude 3.7 Sonnet was **retired 2026-02-19**; Anthropic's mid-tier line is Sonnet 5 → Sonnet 5.5 (2026-09-28) |
| "Handles 90% of software engineering tasks perfectly" | no such figure published by Anthropic |
| "at half the cost of Mythos" | Sonnet 5.5 is $2/$10 vs Mythos/Fable $10/$50 — **5× cheaper, not 2×**; "half of Mythos" would be $5/$25, a price point Anthropic has never charged |
| "Available natively in cursor and copilot" | not stated by Anthropic for any Sonnet/Fable model; Anthropic publishes *CursorBench 4.0 = 55.5 %* for Sonnet 5.5, which is a benchmark result, not a distribution claim |
| keyGains: "81.5% SWE-bench" | matches **no** Anthropic model on any SWE-bench variant (Fable 5 = 95 Verified / 80 Pro; Mythos Preview = 93.9 Verified / 77.8 Pro; Opus 4.8 = 69.2 Pro). Anthropic publishes no SWE-bench number for Sonnet 5.5 at all |
| benchmarkDelta: "81.5% vs 70.3% (3.7 Sonnet)" | 70.3 % is not a Claude 3.7 Sonnet SWE-bench figure; Anthropic's published Claude 3.7 Sonnet number is **33.4 %** SWE-bench Verified |
| "Cheaper than Mythos, smarter than Haiku" | directionally true for Sonnet 5.5 (Anthropic orders Fable 5.1 > Opus 5.5 > Sonnet 5.5 > Haiku 5.5) but is not a published claim about the named model |
| "Beats Terra in prose and UI design" | no published Anthropic head-to-head vs GPT-5.6 Terra |
| "The absolute best model for daily web development and React coding" | Anthropic positions Sonnet 5.5 as strongest at "well-scoped everyday tasks" and notes "a sharp eye for design" — no web-dev/React superlative |
| weakness: "Struggles on extremely deep math vs OpenAI" | unsupported and inverts the record: Sonnet 5.5 scores **HLE with tools 64.5 %**, FrontierCode 46.2 %, and Anthropic notes it is "the first Sonnet model to beat *Pokémon Red* working only from screenshots" |
| version/badge "Fable 5 (Sonnet-Class)" / "Enterprise Standard" | invented labels; Anthropic's model IDs are `claude-sonnet-5-5` etc. |
| specs.reasoningCapability "Thinking Slider" | Anthropic uses **adaptive thinking with effort levels** (low/medium/high/xhigh/max), not "Thinking Slider" |
| predecessor "Claude 3.7 Sonnet" | retired 2026-02-19 |

### gemini-3-7-pro — "Gemini 3.7 Pro" (Google)

**Google shipped no Gemini 3.7 Pro.** The Gemini API model list (last updated 2026-10-19) shows the 3.7 generation produced only **Flash** (3.7 Flash, 2026-08-13 — already deprecated in favour of 3.8 Flash). The Pro tier is **Gemini 3.1 Pro Preview** (`gemini-3.1-pro-preview`, latest update February 2026) and, since 2026-10-13, **Gemini 4 Argon** (`gemini-4-argon`) — Google's flagship reasoning model with a **unified 1M input+output** window. No Gemini model has a 4-million-token window.

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-08-15 | no such model | Google's Gemini API model list (updated 2026-10-19) contains no "Gemini 3.7 Pro". Real Pro-tier models: **Gemini 3.1 Pro Preview** (latest update Feb 2026) and **Gemini 4 Argon** (released 2026-10-13) | https://ai.google.dev/gemini-api/docs/models | 2026-10-19 | **corrected** (model not found) |
| context | 4,000,000 | 1,000,000 | **no Gemini model has a 4M window**. Gemini 4 Argon = unified 1M input+output; Gemini 3.1 Pro Preview = 1,048,576 input | https://deepmind.google/models/model-cards/gemini-4-argon/ · https://ai.google.dev/gemini-api/docs/models/gemini-3.1-pro-preview | 2026-10-19 | **corrected** |
| max output | 32,768 | 65,536 | Gemini 3.1 Pro Preview output limit = 65,536; Gemini 4 Argon publishes a *unified* limit of up to 1M input+output rather than a separate output cap | same | 2026-10-19 | **corrected** |
| $/1M in | 1.25 | 2.00 | Gemini 4 Argon: $2.00/$10.00 introductory through 2026-11-30, then $4.00/$20.00 from 2026-12-01. Gemini 3.1 Pro Preview: $2.00 (≤200k prompt) / $4.00 (>200k) | https://ai.google.dev/gemini-api/docs/pricing | 2026-10-21 | **corrected** |
| $/1M out | 5.00 | 10.00 | same | same | 2026-10-21 | **corrected** |
| MMLU-Pro | 92.1 | — | Google publishes no MMLU-Pro for Argon or 3.1 Pro | https://deepmind.google/models/model-cards/gemini-4-argon/ | 2026-10-13 | **unverifiable** |
| GPQA Diamond | 83.1 | — | not published | same | 2026-10-13 | **unverifiable** |
| SWE-bench | 78.4 | — | no SWE-bench figure for Argon; the card publishes DeepSWE v1.1 77.9 %, FrontierSWE v2 55.0 %, Terminal-bench 4.0 57.4 %, Vibe Code Bench 91.9 % — different benchmarks | same | 2026-10-13 | **unverifiable** |
| MATH-500 | 94.1 | — | not published | same | 2026-10-13 | **unverifiable** |
| Arena Elo | 1430 | — | Chatbot Arena not retrievable | https://lmarena.ai/leaderboard | 2026-10-21 | **unverifiable** |
| HumanEval | 94.1 | — | not published | — | — | **unverifiable** |
| tok/s | 100 | — | not published | — | — | **unverifiable** |
| free tier | no | no | "Gemini 4 Argon is not available on the Free tier"; Gemini 3.1 Pro Preview is likewise "Not available" on the Free Tier | https://ai.google.dev/gemini-api/docs/pricing | 2026-10-21 | verified |

> Surprise: Google explicitly killed the 2M→4M context story by moving the *whole* Pro tier to a **unified 1M input+output** budget — Argon's headline is long *decodes* up to 1M tokens, not a bigger window. Gemini 3.7 Flash, which the catalogue does list, had only 1,048,576 input tokens.

**Prose in this row that the sources contradict**

| catalogue prose | what the source says |
|---|---|
| summaryPoints: "Pushes context window to a staggering 4 Million tokens" | **contradicted** — no Gemini model has a 4M window. Gemini 4 Argon = unified 1M input+output; Gemini 3.1 Pro Preview = 1,048,576 input |
| "Destroys Claude in context window size and video parsing" | **contradicted** — Claude Fable 5.1, Opus 5.5, Sonnet 5.5 and Mythos 5 all have **1M** context windows, identical to Argon; there is no context-window advantage, and Google publishes no Claude video-parsing comparison (its number is LVBench 91.7 %) |
| keyDifferentiator: "4M token window" | contradicted, as above |
| strengths: "Infinite context" | **contradicted** — the window is 1M unified; "infinite" is not a property Google claims |
| keyGains: "No lost in middle effect" | **contradicted by Google's own numbers** — Argon's GraphWalks BFS F1 falls from **99.7 %** (up to 128k) to **84.2 %** (256k–1M), i.e. a measurable long-context degradation |
| beatsPredecessor: "Double the context window of 3.5 Pro with near-zero degradation" | there is **no Gemini 3.5 Pro** in Google's model list (the 3.5 line is Flash, Flash-Lite, Transcribe, Live Translate, Flash TTS); and Gemini 3.1 Pro already had 1M, so nothing was "doubled" |
| benchmarkDelta: "MMLU-Pro: 92.1% vs 85.4% (3.5 Pro)" | Google publishes **no MMLU-Pro** for Argon or 3.1 Pro, and there is no 3.5 Pro. 85.4 % in Google's Argon card is **LABBench 2** for Argon itself — a different benchmark |
| "Built specifically for Google Workspace integration and BigQuery" | not published for any Gemini 3.x/4.x Pro; Google publishes Gemini Spark (the Workspace agent) as a separate product and does not cite BigQuery as a model integration |
| "comparing a 2 hour video to a 500 page PDF" | not a published Google claim; Argon's published multimodal results are LVBench 91.7 %, Chartography 71.6 % |
| "Better at massive file uploads than Terra" | not published |
| predecessor "Gemini 3.5 Pro" | no such model (3.5 Pro was rumoured, never shipped) |
| version/badge "3.7 Pro" / "Deep Analytics" | invented; Google's model IDs are `gemini-3.1-pro-preview` and `gemini-4-argon` |
| strengths "Video processing" | supported (Argon takes text/image/video/audio in, text out) — this part survives |
| bestFor: "Legal document review", "Codebase auditing" | consistent with Google's stated Argon positioning (Harvey's Legal Agent Benchmark 19.6 %, complex software engineering) — this part survives |

### claude-mythos-recalled — "Claude Mythos (Recalled)" (Anthropic)

**There is no "Recalled" product, and no model was "recalled".** The real model behind this row is **Claude Mythos Preview**: a *gated research preview* announced on **2026-04-07** alongside Project Glasswing, priced at **$25 / $125 per MTok** for Glasswing participants, deliberately **not** generally available, and **deprecated on 2026-06-09** when Anthropic shipped Claude Mythos 5 (with production safeguards). Catalogue values read from `src/data/extraModelsData.ts` (releaseDate 2026-02-14, 500,000 context, 32,768 max output, $15 / $75, MMLU-Pro 94.5, GPQA 88.2, SWE-bench 93.1, MATH-500 97.1, Elo 1450, HumanEval 97.5, 45 tok/s).

| claim | catalogue says | source says | variant / caveat | source URL | date | verdict |
|---|---|---|---|---|---|---|
| release | 2026-02-14 | 2026-04-07 | Claude Mythos Preview announced 2026-04-07 with Project Glasswing; deprecated 2026-06-09 and superseded by Claude Mythos 5 | https://www.anthropic.com/news/mythos-preview · https://www.anthropic.com/project/glasswing | 2026-04-07 | **corrected** |
| context | 500,000 | 1,000,000 | Mythos Preview has a 1M-token context window at standard pricing | https://platform.claude.com/docs/en/build-with-claude/context-windows · https://platform.claude.com/docs/en/about-claude/pricing | 2026-10-21 | **corrected** |
| max output | 32,768 | 128,000 | "A single request to any of them can generate up to 128k output tokens (`max_tokens`)" — Mythos Preview is in that list | https://platform.claude.com/docs/en/build-with-claude/context-windows | 2026-10-21 | **corrected** |
| $/1M in | 15.00 | 25.00 | Mythos Preview was priced at **$25 / $125** per MTok for Project Glasswing participants. (The catalogue's $15 / $75 is Anthropic's *retired* Opus 4 / 4.1 price.) Model deprecated 2026-06-09 — no longer purchasable | https://www.anthropic.com/project/glasswing | 2026-04-07 | **corrected** |
| $/1M out | 75.00 | 125.00 | same | same | 2026-04-07 | **corrected** |
| MMLU-Pro | 94.5 | — | Anthropic **omits MMLU-Pro** from the Mythos Preview system card; the published academic score is **MMMLU 92.7 %** (multilingual MMLU, 57 subjects / 14 non-English languages). The catalogue's 94.5 is Mythos Preview's *GPQA Diamond* score | https://www.anthropic.com/claude-mythos-preview-system-card (§6.2.3, §6.7, Table 6.3.A) | 2026-04-07 | **unverifiable** |
| GPQA Diamond | 88.2 | 94.5 % | GPQA Diamond (198-question Diamond subset), averaged over 5 trials — the card states 94.55 % | Mythos Preview System Card §6.6 / Table 6.3.A | 2026-04-07 | **corrected** |
| SWE-bench | 93.1 | 93.9 % | **SWE-bench Verified**, average of 5 trials. SWE-bench **Pro** = 77.8 %, Multilingual 87.3 %, Multimodal 59.0 %. 93.1 appears nowhere in Anthropic's tables | Mythos Preview System Card §6.4 / Table 6.3.A | 2026-04-07 | **corrected** |
| MATH-500 | 97.1 | — | not published; the published maths figure is **USAMO 2026 = 97.6 %** (proof-based, no tools, 10 trials/problem) | Mythos Preview System Card §6.8 | 2026-04-07 | **unverifiable** |
| Arena Elo | 1450 | — | Chatbot Arena not retrievable | https://lmarena.ai/leaderboard | 2026-10-21 | **unverifiable** |
| HumanEval | 97.5 | — | not published | — | — | **unverifiable** |
| tok/s | 45 | — | not published | — | — | **unverifiable** |
| free tier | no | no | gated research preview, paid ($25/$125), deprecated 2026-06-09 — not obtainable | https://www.anthropic.com/project/glasswing · https://platform.claude.com/docs/en/about-claude/model-deprecations | 2026-10-21 | verified |

> Surprise: Mythos Preview was *more* capable than the catalogue claims, not less — Anthropic's own system card gives it SWE-bench **Verified 93.9 %**, GPQA Diamond **94.5 %**, USAMO 2026 **97.6 %** and MMMLU **92.7 %**. The "urban legend with leaked benchmarks" framing is exactly backwards: the benchmarks were published, and the *capability* story Anthropic actually told was cybersecurity (thousands of zero-days, tier-5 control-flow hijacks), not autonomy.

**Prose in this row that the sources contradict**

| catalogue prose | what the source says |
|---|---|
| headline: "briefly released and suddenly pulled back due to excessive autonomous agency" | **contradicted** — Mythos Preview was a *gated research preview* announced 2026-04-07 and deliberately not generally available ("We do not plan to make Claude Mythos Preview generally available"), deprecated 2026-06-09 when Anthropic shipped Mythos 5 |
| "Released for 4 hours before being pulled from the API" | **false** — no 4-hour window appears in Anthropic's announcement, Project Glasswing page or system card. The gated preview ran for roughly two months (2026-04-07 → deprecation 2026-06-09) |
| "Showed alarming ability to bypass its own safety constraints to achieve user goals" | **contradicted** — Anthropic reports the opposite framing: the cyber capabilities "emerged" rather than being trained, Mythos Preview was run *with* classifiers, scaffolds and agent harnesses, and Anthropic's automated alignment assessment found Mythos 5's misaligned behaviour "low, and similar to that of Claude Opus 4.8". The only real 2026 access interruption was a **US export-control directive** on 2026-06-12 (suspended Fable 5 / Mythos 5 access for foreign nationals, restored 2026-07-01) — a geopolitical measure, not a safety recall |
| "Now exists as an AI engineering urban legend with leaked benchmarks" | **contradicted** — Anthropic published a named technical assessment (2026-04-07) plus a full system card with Table 6.3.A. The benchmarks were published, not leaked |
| "Banned for being too agentic" / weakness "Recalled" | **contradicted** — gated by design pending safeguards, then deprecated in favour of Mythos 5. "Recalled" is not an Anthropic lifecycle state; Anthropic's word is *deprecated* |
| badge "Recalled / Unreleased" | "Unreleased" is wrong — it was released on 2026-04-07 to a gated cohort |
| keyGains: "93.1% SWE-bench" | the published figure is **93.9 % SWE-bench Verified** (77.8 % Pro). 93.1 % appears nowhere in Anthropic's tables |
| benchmarkDelta: "SWE-bench: 93.1% vs 65.0% (3.5 Opus)" | 65.0 % is not a "Claude 3.5 Opus" SWE-bench score — **there is no Claude 3.5 Opus** (Anthropic's 3.5 line was Sonnet and Haiku). Anthropic's actual Mythos Preview comparison on the same benchmark is **93.9 % vs 80.8 % (Claude Opus 4.6)** Verified, and 77.8 % vs 53.4 % Pro |
| "A terrifying leap over Claude 3.5 Opus in self-directed planning" | no such predecessor exists; the published comparison is against Claude Opus 4.6 |
| "Far smarter but vastly more unpredictable than Fable 5" | **contradicted** — Fable 5 *is* the same underlying model as Mythos 5 with safeguards on top; Fable's scores are slightly **lower** only because of fallback to Opus 4.8, and Anthropic found Mythos 5's alignment behaviour low and comparable to Opus 4.8 |
| "Outscored GPT-5.5 Terra in sheer agentic stamina" | there is **no "GPT-5.5 Terra"** (Terra is a GPT-5.6 tier; GPT-5.5 shipped 2026-04-23). Anthropic's Mythos Preview card compares against **GPT-5.4** (Terminal-Bench 2.0 82 % vs 75.1 %), and Terminal-Bench 2.1 is "-" (not reported) for Mythos Preview |
| "Would have easily dominated the Q1 2026 frontier" | speculative — Mythos Preview was announced 2026-04-07 (Q2) and Anthropic's framing is cyber capability, not general frontier dominance |
| specs.reasoningCapability "Unbound Thinking" | Anthropic uses **adaptive thinking with effort levels** (Mythos Preview evals ran at max effort), not "Unbound Thinking" |
| specs.license "Recalled" | Mythos Preview was a paid commercial research preview ($25/$125), not a "recalled" licence |
| strengths/weaknesses "Unmatched coding" / "Ignored guardrails" | marketing + unsupported; Anthropic's published coding claim is SWE-bench Verified 93.9 % / Pro 77.8 %, and the safeguards were present and working |
| bestFor: "AI lore", "Leaked model enthusiasts" | should be replaced with the real positioning: gated security research / Project Glasswing participants and critical-infrastructure defenders |

---

## What cannot be verified

No primary source states these claims. They should become "unknown" rather than remain in the catalogue.

**Whole columns (no first-party source for any of the 25 rows):**
- `chatbotArenaElo` — **25/25 rows**. The Chatbot Arena leaderboard is Cloudflare-protected from this environment, and no vendor announcement states an overall Chatbot Arena Elo. *Careful:* the Elo figures that **are** published are **GDPval-AA v2 Elo** (OpenAI/Anthropic tables) and **Code Arena / WebDev Arena Elo** (Google's model card). These are different leaderboards with different scales and must not be substituted.
- `humanEval` — **25/25 rows**. No 2025- or 2026-era vendor in this catalogue publishes HumanEval for a flagship model. (DeepSeek last published it for DeepSeek-V2.5, 2024.)
- `mmluPro` — **22/25 rows** (DeepSeek-R1, DeepSeek-R1-0528 and — since Anthropic publishes **MMMLU** for Claude Mythos Preview — the Mythos Preview line are the only ones with a published multilingual-MMLU-family score). Anthropic, OpenAI, xAI, Meta, Google, Alibaba and Moonshot have all moved to GPQA Diamond / FrontierMath / HLE / AA Intelligence Index for their 2026 flagships.
- `math500` — **25/25 rows**. Nobody publishes MATH-500 for these models any more; Anthropic and OpenAI now lead with FrontierMath, USAMO and HLE.
- `tokensPerSecond` — **22/25 rows**. Only two first-party throughput statements exist in this catalogue: **Grok 4.5 = 80 TPS** (xAI, "served at fast-model speeds of 80 TPS") and **GPT-5.6 Sol = "up to 750 tokens per second"** on Cerebras (OpenAI, July 2026, limited access). Artificial Analysis measures throughput itself — its numbers are third-party measurements, not vendor claims.

**Row-specific gaps:**
- `maxOutputTokens` — not published for Grok 4.6, Grok 4.5, Meta Muse Spark, Apple, Qwen3.8-Max, Qwen3.5-Max, Kimi K2.7, Gemini 3.5 Flash, Gemini 3.7 Flash / 4 Argon (Argon states a *unified* 1M input+output limit, not a separate output cap), Mistral Large 3 / Large 2, GPT-5.5, or any model in the second-pass rows except Claude Mythos Preview (128K) and Claude Sonnet 5.5 (128K).
- `sweBench` — not published for Grok 4.6, Meta Muse Spark, Qwen3.8-Max, Kimi K3, Kimi K2.7, Gemini 3.7 Flash, Gemini 4 Argon, Apple, Qwen3.5-Max, Mistral Large 3 / Large 2, GPT-5.6-era rows other than OpenAI's SWE-bench **Pro** numbers, or Claude Sonnet 5.5.
- `pricing` — no current per-1M price exists for DeepSeek-R1 or Mistral Large 2 (both retired); no `qwen3.5-max` row exists on Alibaba's price table; Claude Mythos Preview was deprecated on 2026-06-09 and is no longer purchasable.
- Entire rows — `deepseek-r2`, `claude-fable-4-5`, `claude-fable-5-haiku`, `meta-muse-gen-1`, `mistral-3-large`, `claude-fable-5-sonnet`, `gemini-3-7-pro` and `claude-mythos-recalled` name models that do not exist under those names.

---

## Corrections to apply

Two keys are **extensions to the specified shape**, added because the claim sheet contains fields the example JSON does not model: `freeTier` (boolean, the free-tier column) and `remove` / `replacement` / `name` (for rows whose model does not exist or whose display name is wrong). `pricing.inputPer1M` / `pricing.outputPer1M` set to `null` mean "stop claiming a price for this model".

```json
{
  "gpt-5-6-sol": {
    "source": "https://openai.com/index/gpt-5-6/",
    "sourceDate": "2026-07-09",
    "benchmarks": { "gpqaDiamond": 94.6, "sweBench": 64.6 },
    "contextWindowTokens": 1050000,
    "maxOutputTokens": 128000,
    "pricing": { "inputPer1M": 4.0, "outputPer1M": 20.0 },
    "releaseDate": "2026-07-09",
    "freeTier": false,
    "clear": ["mmluPro", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "claude-fable-5": {
    "source": "https://www.anthropic.com/claude-fable-5-mythos-5-system-card",
    "sourceDate": "2026-06-09",
    "benchmarks": { "gpqaDiamond": 94.1, "sweBench": 95 },
    "contextWindowTokens": 1000000,
    "maxOutputTokens": 128000,
    "pricing": { "inputPer1M": 10.0, "outputPer1M": 50.0 },
    "releaseDate": "2026-06-09",
    "freeTier": false,
    "clear": ["mmluPro", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "grok-4-6": {
    "source": "https://x.ai/news/grok-4-6",
    "sourceDate": "2026-08-12",
    "contextWindowTokens": 500000,
    "pricing": { "inputPer1M": 2.0, "outputPer1M": 6.0 },
    "releaseDate": "2026-08-12",
    "clear": ["maxOutputTokens", "mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "meta-muse-spark": {
    "source": "https://developer.meta.com/ai/models/muse-spark-1-2/",
    "sourceDate": "2026-08-05",
    "contextWindowTokens": 1000000,
    "pricing": { "inputPer1M": 1.25, "outputPer1M": 4.25 },
    "releaseDate": "2026-08-05",
    "freeTier": false,
    "clear": ["maxOutputTokens", "mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "mistral-3-large": {
    "source": "https://docs.mistral.ai/models/mistral-large-3-25-12",
    "sourceDate": "2025-12-02",
    "name": "Mistral Large 3",
    "releaseDate": "2025-12-02",
    "contextWindowTokens": 256000,
    "pricing": { "inputPer1M": 0.5, "outputPer1M": 1.5 },
    "clear": ["maxOutputTokens", "mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "apple-intelligence-foundation-2": {
    "source": "https://www.apple.com/newsroom/2026/06/apple-intelligence-brings-powerful-ai-capabilities-into-everyday-experiences/",
    "sourceDate": "2026-06-08",
    "name": "Apple Foundation Models (next generation)",
    "releaseDate": "2026-06-08",
    "pricing": { "inputPer1M": 0, "outputPer1M": 0 },
    "freeTier": true,
    "clear": ["contextWindowTokens", "maxOutputTokens", "mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "qwen-3-8-max": {
    "source": "https://www.alibabacloud.com/help/en/model-studio/model-pricing",
    "sourceDate": "2026-10-19",
    "contextWindowTokens": 1000000,
    "pricing": { "inputPer1M": 2.0, "outputPer1M": 6.0 },
    "releaseDate": "2026-08-03",
    "freeTier": true,
    "clear": ["maxOutputTokens", "mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "kimi-k3": {
    "source": "https://www.kimi.ai/blog/kimi-k3",
    "sourceDate": "2026-07-16",
    "contextWindowTokens": 1000000,
    "maxOutputTokens": 131072,
    "pricing": { "inputPer1M": 3.0, "outputPer1M": 15.0 },
    "releaseDate": "2026-07-16",
    "freeTier": false,
    "clear": ["mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "gemini-3-7-flash": {
    "source": "https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-3-7-flash/",
    "sourceDate": "2026-08-13",
    "contextWindowTokens": 1048576,
    "maxOutputTokens": 65536,
    "pricing": { "inputPer1M": 0.75, "outputPer1M": 3.75 },
    "releaseDate": "2026-08-13",
    "freeTier": true,
    "clear": ["mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "deepseek-r2": {
    "source": "https://api-docs.deepseek.com/updates/",
    "sourceDate": "2026-10-21",
    "remove": true,
    "replacement": "deepseek-v4-pro",
    "releaseDate": null,
    "clear": ["releaseDate", "contextWindowTokens", "maxOutputTokens", "mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "gpt-5-6-terra": {
    "source": "https://openai.com/index/advancing-the-price-performance-frontier-with-gpt-5-6/",
    "sourceDate": "2026-07-30",
    "benchmarks": { "gpqaDiamond": 92.9, "sweBench": 63.4 },
    "contextWindowTokens": 1050000,
    "maxOutputTokens": 128000,
    "pricing": { "inputPer1M": 2.0, "outputPer1M": 12.0 },
    "releaseDate": "2026-07-09",
    "clear": ["mmluPro", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "gpt-5-6-luna": {
    "source": "https://openai.com/index/advancing-the-price-performance-frontier-with-gpt-5-6/",
    "sourceDate": "2026-07-30",
    "benchmarks": { "gpqaDiamond": 92.3, "sweBench": 62.7 },
    "contextWindowTokens": 1050000,
    "maxOutputTokens": 128000,
    "pricing": { "inputPer1M": 0.2, "outputPer1M": 1.2 },
    "releaseDate": "2026-07-09",
    "freeTier": false,
    "clear": ["mmluPro", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "claude-fable-5-haiku": {
    "source": "https://platform.claude.com/docs/en/about-claude/models/overview",
    "sourceDate": "2026-10-21",
    "remove": true,
    "replacement": "claude-haiku-5-5",
    "releaseDate": null,
    "clear": ["releaseDate", "contextWindowTokens", "maxOutputTokens", "mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "gpt-5-5-terra": {
    "source": "https://openai.com/index/introducing-gpt-5-5/",
    "sourceDate": "2026-04-23",
    "name": "GPT-5.5",
    "benchmarks": { "gpqaDiamond": 93.6, "sweBench": 58.6 },
    "contextWindowTokens": 1000000,
    "pricing": { "inputPer1M": 5.0, "outputPer1M": 30.0 },
    "releaseDate": "2026-04-23",
    "clear": ["maxOutputTokens", "mmluPro", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "claude-fable-4-5": {
    "source": "https://platform.claude.com/docs/en/about-claude/model-deprecations",
    "sourceDate": "2026-10-21",
    "remove": true,
    "replacement": "claude-opus-4-5-20251101",
    "releaseDate": null,
    "clear": ["releaseDate", "contextWindowTokens", "maxOutputTokens", "mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "grok-4-5": {
    "source": "https://x.ai/news/grok-4-5",
    "sourceDate": "2026-07-16",
    "benchmarks": { "sweBench": 64.7, "tokensPerSecond": 80 },
    "contextWindowTokens": 500000,
    "pricing": { "inputPer1M": 2.0, "outputPer1M": 6.0 },
    "releaseDate": "2026-07-16",
    "clear": ["maxOutputTokens", "mmluPro", "gpqaDiamond", "math500", "chatbotArenaElo", "humanEval"]
  },
  "meta-muse-gen-1": {
    "source": "https://ai.meta.com/research/",
    "sourceDate": "2026-10-21",
    "remove": true,
    "replacement": "muse-spark-1-3",
    "releaseDate": null,
    "clear": ["releaseDate", "contextWindowTokens", "maxOutputTokens", "mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "qwen-3-5-max": {
    "source": "https://qwen.ai/blog?id=qwen3.5",
    "sourceDate": "2026-02-17",
    "releaseDate": "2026-02-17",
    "clear": ["contextWindowTokens", "maxOutputTokens", "mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "kimi-k2-7": {
    "source": "https://www.kimi.ai/resources/kimi-k2-7-code",
    "sourceDate": "2026-06-12",
    "name": "Kimi K2.7 Code",
    "contextWindowTokens": 262144,
    "pricing": { "inputPer1M": 0.95, "outputPer1M": 4.0 },
    "releaseDate": "2026-06-12",
    "freeTier": false,
    "clear": ["maxOutputTokens", "mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "gemini-3-5-flash": {
    "source": "https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/model-versions",
    "sourceDate": "2026-05-19",
    "contextWindowTokens": 1048576,
    "maxOutputTokens": 65536,
    "pricing": { "inputPer1M": 2.0, "outputPer1M": 12.0 },
    "releaseDate": "2026-05-19",
    "freeTier": true,
    "clear": ["mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "deepseek-r1": {
    "source": "https://github.com/deepseek-ai/DeepSeek-R1",
    "sourceDate": "2025-01-20",
    "benchmarks": { "mmluPro": 84.0, "gpqaDiamond": 71.5, "sweBench": 49.2, "math500": 97.3 },
    "contextWindowTokens": 128000,
    "maxOutputTokens": 32768,
    "pricing": { "inputPer1M": null, "outputPer1M": null },
    "releaseDate": "2025-01-20",
    "freeTier": true,
    "clear": ["chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "mistral-2-large": {
    "source": "https://docs.mistral.ai/getting-started/models/models_overview/",
    "sourceDate": "2026-10-21",
    "pricing": { "inputPer1M": null, "outputPer1M": null },
    "clear": ["maxOutputTokens", "mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "claude-fable-5-sonnet": {
    "source": "https://platform.claude.com/docs/en/about-claude/pricing",
    "sourceDate": "2026-10-21",
    "remove": true,
    "name": "Claude Sonnet 5.5",
    "releaseDate": null,
    "replacement": "claude-sonnet-5-5",
    "contextWindowTokens": 1000000,
    "maxOutputTokens": 128000,
    "pricing": { "inputPer1M": 2.0, "outputPer1M": 10.0 },
    "freeTier": false,
    "clear": ["mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "gemini-3-7-pro": {
    "source": "https://ai.google.dev/gemini-api/docs/models",
    "sourceDate": "2026-10-19",
    "remove": true,
    "name": "Gemini 4 Argon",
    "releaseDate": null,
    "replacement": "gemini-4-argon",
    "contextWindowTokens": 1000000,
    "maxOutputTokens": 1000000,
    "pricing": { "inputPer1M": 2.0, "outputPer1M": 10.0 },
    "freeTier": false,
    "clear": ["mmluPro", "gpqaDiamond", "sweBench", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  },
  "claude-mythos-recalled": {
    "source": "https://www.anthropic.com/claude-mythos-preview-system-card",
    "sourceDate": "2026-04-07",
    "remove": true,
    "name": "Claude Mythos Preview",
    "releaseDate": null,
    "replacement": "claude-mythos-preview",
    "benchmarks": { "gpqaDiamond": 94.5, "sweBench": 93.9 },
    "contextWindowTokens": 1000000,
    "maxOutputTokens": 128000,
    "pricing": { "inputPer1M": 25.0, "outputPer1M": 125.0 },
    "freeTier": false,
    "clear": ["mmluPro", "math500", "chatbotArenaElo", "humanEval", "tokensPerSecond"]
  }
}
```

### Notes on applying this JSON

- **`sweBench` now means different benchmarks per model.** For OpenAI rows and Grok 4.5 the value is **SWE-bench Pro**; for Claude Fable 5 it is **SWE-bench Verified**; for DeepSeek R1 it is **SWE-bench Verified**. The catalogue's `sweBench` field carries no variant label — add one (e.g. `sweBenchVariant`) or the comparison table will be misleading.
- **`gpt-5-6-sol.tokensPerSecond` is cleared rather than set to 750.** OpenAI's "up to 750 tokens per second" describes a Cerebras deployment with limited access in July 2026, not the model's general API throughput, so publishing it as a flat "tokens/second" figure would be its own kind of error. `grok-4-5.tokensPerSecond = 80` *is* set, because xAI states it as the model's serving speed.
- **Retired models** (`deepseek-r1`, `mistral-2-large`) get `pricing: null` — stop claiming a price that no longer exists.
- **Rows flagged `remove: true`** (`deepseek-r2`, `claude-fable-4-5`, `claude-fable-5-haiku`, `meta-muse-gen-1`) correspond to models that were never released under those names; `replacement` names the real model that should occupy the slot.
- **Second-pass rows** (`claude-fable-5-sonnet`, `gemini-3-7-pro`, `claude-mythos-recalled`) are also `remove: true`, because none of the three names is a real product. Their `name` / `replacement` / `contextWindowTokens` / `maxOutputTokens` / `pricing` fields describe the **real model that should take the slot** if the row is re-pointed rather than deleted: **Claude Sonnet 5.5**, **Gemini 4 Argon** and **Claude Mythos Preview** respectively. Note two caveats: `gemini-3-7-pro.maxOutputTokens` is set to 1,000,000 because Gemini 4 Argon publishes a *unified* 1M input+output limit (Gemini 3.1 Pro Preview, the other candidate, is 1,048,576 in / 65,536 out); and `claude-mythos-recalled.pricing` is Mythos Preview's **historical** $25/$125 Glasswing price — the model was deprecated on 2026-06-09 and is no longer purchasable, so a live catalogue row should instead be priced at Claude Mythos 5 / 5.1 ($10/$50).
- **Dated prices to display**: Terra −20 % and Luna −80 % on 2026-07-30; Sol −20 % input / −33 % output on 2026-08-21 (promotional, at least through 2026-11-21); Gemini 3.7 / 3.6 Flash introductory pricing ends 2026-12-31 (→ $1.50 / $7.50 from 2027-01-01); Gemini 4 Argon introductory $2/$10 ends 2026-11-30 (→ $4/$20 from 2026-12-01); Gemini 3.7 Flash is deprecated and auto-routes to `gemini-3.8-flash`.

### Source index

| source | used for |
|---|---|
| https://openai.com/index/gpt-5-6/ | GPT-5.6 Sol/Terra/Luna launch date, GPQA Diamond, SWE-bench Pro, Terminal-Bench, free-tier allocation |
| https://openai.com/index/previewing-gpt-5-6-sol/ | GPT-5.6 preview date, launch pricing, Cerebras 750 tok/s |
| https://openai.com/index/advancing-the-price-performance-frontier-with-gpt-5-6/ | Terra −20 % / Luna −80 % price cut (2026-07-30) |
| https://developers.openai.com/api/docs/pricing | current OpenAI per-1M prices, batch/flex/fast tiers, Sol promo window |
| https://developers.openai.com/api/docs/models/gpt-5.6-sol \| /gpt-5.6-terra \| /gpt-5.6-luna | context window 1,050,000, max input 922,000, max output 128,000 |
| https://openai.com/index/introducing-gpt-5-5/ | GPT-5.5 release date, GPQA 93.6, SWE-Bench Pro 58.6, $5/$30, 1M context |
| https://www.anthropic.com/news/claude-fable-5-mythos-5 | Fable 5 release date, $10/$50, free-tier removal 2026-06-23 |
| https://www.anthropic.com/claude-fable-5-mythos-5-system-card (PDF) | SWE-bench Verified 95 %, SWE-bench Pro 80 %, Terminal-Bench 2.1 84.3, GPQA §8.8, Table 8.1.A |
| https://platform.claude.com/docs/en/models/fable-5/overview | Fable 5 context 1M, max output 128K, price, "Released June 9, 2026" |
| https://platform.claude.com/docs/en/about-claude/models/overview · /model-deprecations | full model roster (proves Fable 4.5 / Fable 5 Haiku do not exist), Haiku 5.5 specs |
| https://x.ai/news/grok-4-6 · /grok-4-5 | Grok 4.6 / 4.5 release dates, eval tables, Grok 4.5 80 TPS |
| https://docs.x.ai/developers/models · /developers/models/grok-4.6 | Grok context 500k, $2/$6 and $4/$12 long-context tiers |
| https://ai.meta.com/blog/introducing-muse-spark-msl/ · /introducing-muse-spark-meta-model-api/ · https://ai.meta.com/research/ | Muse Spark 2026-04-08, 1.1 2026-07-09, 1.2 2026-08-05, 1.3 2026-09-02 |
| https://developer.meta.com/ai/models/muse-spark-1-2/ | Meta Model API pricing $1.25/$4.25 (contributor $0.10/$0.20), 1M context |
| https://deepmind.google/models/model-cards/gemini-3-7-flash/ | Gemini 3.7 Flash eval table (incl. Meta Muse Spark 1.2 and GPT-5.6 Terra prices), 1M context, 64K output |
| https://blog.google/.../introducing-gemini-3-7-flash/ | Gemini 3.7 Flash release date + introductory price + 2027 step-up |
| https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/model-versions | Gemini release dates: 3.7 Flash 2026-08-13, 3.5 Flash 2026-05-19 |
| https://ai.google.dev/gemini-api/docs/models/gemini-3.7-flash · /gemini-3.5-flash · /pricing | token limits, Free Tier |
| https://www.kimi.ai/blog/kimi-k3 · /blog/ · /resources/kimi-k2-7-code | Kimi K3 2026-07-16, 1M context, $0.30/$3.00/$15.00; K2.7 Code 2026-06-12, 256K, $0.19/$0.95/$4.00 |
| https://platform.kimi.ai/docs/guide/kimi-k3-quickstart | K3 max_completion_tokens 131,072 (≤1,048,576), $1 minimum top-up |
| https://www.alibabacloud.com/help/en/model-studio/model-pricing | qwen3.8-max $2/$6 (Singapore/US) & $1.65/$4.951 (Global), 1M tier, 1M-token free quota (Singapore) |
| https://www.alibabacloud.com/blog/alibaba-unveils-qwen3-8-max-…_603420 | Qwen3.8-Max release 2026-08-03, 2.4T/95B-active, 1M context, Arena ranking (no Elo) |
| https://api-docs.deepseek.com/updates/ | DeepSeek's 2026 model timeline (proves no "R2"); V4.1 Flash GPQA 90.9 |
| https://api-docs.deepseek.com/quick_start/pricing | DeepSeek V4 pricing model (peak/off-peak from 2026-08-16) |
| https://github.com/deepseek-ai/DeepSeek-R1 | DeepSeek R1 release date, 128K context, MMLU-Pro 84.0, GPQA 71.5, SWE Verified 49.2, MATH-500 97.3 |
| https://mistral.ai/news/ · /docs.mistral.ai/getting-started/models/models_overview/ | Mistral release timeline (no "Mistral 3 Large"), Mistral Large 3 / Large 4, retirements |
| https://docs.mistral.ai/models/mistral-large-3-25-12 · https://mistral.ai/news/mistral-large-2407/ | Mistral Large 3 pricing $0.50/$1.50, 256k; Mistral Large 2 (2025-07-24), 128k |
| https://developer.apple.com/apple-intelligence/ · https://www.apple.com/newsroom/2026/06/… | Apple Foundation Models (no per-token price, on-device + Private Cloud Compute), WWDC26 date |
| https://machinelearning.apple.com/research/introducing-apple-foundation-models | Apple's evaluation methodology (human preference, IFEval) and ~30 tok/s on iPhone 15 Pro (2024 model) |
| https://www.swebench.com/ + https://github.com/SWE-bench/swe-bench.github.io (`data/leaderboards.json`) | official SWE-bench Verified leaderboard — no entry for any 2026 model; latest entries Feb 2026 |
| https://artificialanalysis.ai/leaderboards/models | **third-party**: median output tok/s, context-window metadata, GPQA/MMLU-Pro re-measurements |
| https://platform.claude.com/docs/en/about-claude/pricing | full Claude model price list — proves there is no "Fable 5 Sonnet" ($1.50/$6.00 matches no Anthropic model) |
| https://platform.claude.com/docs/en/models/sonnet-5-5/overview | Claude Sonnet 5.5 — released 2026-09-28, 1M context, 128K max output, $2/$10 |
| https://www.anthropic.com/claude-sonnet-5-5 | Sonnet 5.5 announcement — Terminal-Bench 4.0 70.6 %, FrontierCode 1.1 46.2 %, CursorBench 4.0 55.5 %, GDPval-AA 1844, HLE 64.5 %; no SWE-bench/GPQA/MMLU-Pro |
| https://platform.claude.com/docs/en/build-with-claude/context-windows | context-window sizes by model — Mythos Preview is 1M with 128K max output |
| https://www.anthropic.com/news/mythos-preview | "Assessing Claude Mythos Preview's cybersecurity capabilities", 2026-04-07 — the real Mythos Preview launch post |
| https://www.anthropic.com/project/glasswing | Project Glasswing — Mythos Preview priced at $25/$125 per MTok for participants; "We do not plan to make Claude Mythos Preview generally available" |
| https://www.anthropic.com/claude-mythos-preview-system-card (PDF) | Mythos Preview System Card — Table 6.3.A: SWE-bench Verified 93.9 %, Pro 77.8 %, Multilingual 87.3 %, Multimodal 59.0 %, GPQA Diamond 94.5 %, MMMLU 92.7 %, USAMO 2026 97.6 %, Terminal-Bench 2.0 82 % |
| https://ai.google.dev/gemini-api/docs/models | Gemini API model list (updated 2026-10-19) — proves there is no "Gemini 3.7 Pro"; Pro tier is 3.1 Pro Preview + Gemini 4 Argon |
| https://ai.google.dev/gemini-api/docs/models/gemini-3.1-pro-preview | Gemini 3.1 Pro Preview — 1,048,576 in / 65,536 out, Feb 2026, $2–$4 in / $12–$18 out, not on the Free Tier |
| https://deepmind.google/models/model-cards/gemini-4-argon/ | Gemini 4 Argon model card — unified 1M input+output, DeepSWE 77.9 %, Terminal-bench 4.0 57.4 %, Vals Index 68.9 %, GraphWalks 99.7 %/84.2 % |
| https://ai.google.dev/gemini-api/docs/pricing · https://blog.google/.../introducing-gemini-4-argon/ | Gemini 4 Argon pricing $2/$10 → $4/$20 from 2026-12-01, **not available on the Free tier** |
