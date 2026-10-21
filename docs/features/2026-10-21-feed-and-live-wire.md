# Feature Specification: The Feed and the Live Wire — Honest Bylines, Readable Measure, Labelled Freshness

- **Date**: 2026-10-21
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend | Domain

---

## 1. Problem Statement

### User Need & Context

Two reading surfaces were making claims they could not support.

**The Feed.** Every article was bylined to somebody. The bundled curriculum carried bylines like "AWS Documentation", "Mozilla Web Docs Team" and "Anthropic Research & Alignment", and others carried the names of people who do not exist — "Rachel Kim / AI Architect", "David Chen / AI Architect". Those articles were written with the help of a language model. Attributing them to a company's documentation team reads as though that team published them, and it does not. Attributing them to an invented person is worse: it puts words in the mouth of somebody who does not exist.

The measure was also wrong. The article body ran the full width of the content column — roughly 150 characters on a line — which is past the point where the eye can find the next line without losing its place.

And the controls at the foot of each article lied by omission: "Discuss" and "Share" were buttons that did nothing at all.

**The Live Wire.** Three sources are read on every visit. When a source cannot be reached, the application falls back to an offline sample — that behaviour came with the honest-fallback work in Step 2 — but the *interface* did not say so. The release wire showed eleven sample stories in exactly the same way it showed live ones. The OpenRouter tab said "468" and rendered thirty of them, with nothing to indicate that thirty was not four hundred and sixty-eight, and no way to ask for the rest.

### User Stories & Acceptance Criteria
- [x] As a reader, an article is credited to the people who actually wrote it.
- [x] As a reader, I can tell that the text was produced with AI assistance.
- [x] As a reader, an article *about* a company's documentation is not presented as coming *from* that company.
- [x] As a reader, the article is a column wide enough to read.
- [x] As a reader, the controls under an article do something.
- [x] As a reader, each live tab says whether it is live or a stand-in, and when it was read.
- [x] As a reader, I am told how much of a long list is on screen, and I can ask for more.
- [x] As a maintainer, the byline rules and the freshness rules are testable without rendering.
- [x] Edge cases handled: a source that has not been read yet, a source with no entries, a catalogue shorter than one page, a clipboard that refuses.

### Non-goals
- Rewriting the articles themselves. The text is what it is; only the claim about who wrote it changes.
- Replacing the hand-rolled fallback with a service that would answer when the sources are down.
- A comments feature. "Discuss" was removed rather than stubbed.

---

## 2. The Best Approach

### Evaluated Alternatives

**For the byline**

1. **Option A: Rewrite the 134 bundled posts' `author` fields.** Rejected — a large mechanical edit to a data file, and it would be undone the next time an article is published from the admin publisher, which sets the same fields.
2. **Option B: Heuristic byline — keep the name unless it looks like an organisation.** Rejected — it leaves the invented people ("David Chen", "Rachel Kim") in place, and detecting "this is an organisation" by pattern-matching words like "Team" is a rule that will be wrong in new ways.
3. **Option C (Selected): The byline is ours, and the attribution becomes the subject.** Every article in the application was written with a language model, so the byline is "FrontierRadar Editorial" and the role line says "Written with AI assistance". The company an article is *about* is kept, because "about AWS" is useful and true — it just stops being an authorship claim.

The rule is a single function with no exceptions, so it cannot drift.

**For the Live Wire**

1. **Option A: A banner per tab.** Rejected — a banner only appears when something is wrong; the reader cannot compare tabs at a glance.
2. **Option B: A badge on the tab, with the time in a tooltip.** Rejected — the time is the useful part. "Live" without "read at 09:30" is a claim the reader has to trust.
3. **Option C (Selected): A filled badge on every tab saying Live or Sample, and a line under the tab bar saying where the entries came from and when they were read.** The badge is a filled chip so that it reads the same on the plain tabs and on the selected one, in either theme. The word carries the meaning; the colour only reinforces it.

The count of a truncated list is stated in the same spirit: "Showing 30 of 75", with a button that says how many more will arrive.

### Design & Architecture

- `src/domain/feed/provenance.ts` *(new)*: `FeedPost`, `PostProvenance`, `describeProvenance`. The byline is always ours; the subject is read from the old attribution ("Source: AWS" → "AWS"; "AWS Documentation" → "AWS").
- `src/domain/feed/liveWire.ts` *(new)*: `WireSource`, `WireFreshness`, `WireSourceState`, `describeSource`, `visibleSlice`, `nextLimit`, `describeWindow`, `WIRE_PAGE_SIZE`. The freshness vocabulary now lives here, and `src/services/liveFeeds.ts` imports it rather than declaring its own copy.
- `src/components/KnowledgeFeed.tsx`: the byline comes from `describeProvenance`; the article body is wrapped in `.feed-article-body` (a 68ch measure); the AI-generated badge is shown; "Discuss" is gone; "Share" copies a link and says "Copied" for two seconds.
- `src/components/LiveWireFeed.tsx` + `src/components/LiveWireFeed.css` *(new)*: the per-source state, the badge, the source line, and the windowing of the OpenRouter list.
- `src/components/ModelsPage.tsx`, `src/components/SettingsPage.tsx`: the time of the last sync is wrapped in `.sync-time`.

**A note on the shared type.** `FeedPost` used to live in `KnowledgeFeed.tsx`, and `src/services/articleGenerator.ts` imported it from there — a service depending on a component. The type moved to the domain layer, and the service now imports it from there.

---

## 3. Implementation & Validation

### Tasks & Milestones
- [x] Milestone 1: The byline rules as domain logic, with tests
- [x] Milestone 2: The measure, the badge, and a Share that works
- [x] Milestone 3: The freshness vocabulary and the windowing rules as domain logic, with tests
- [x] Milestone 4: The Live Wire wired to them
- [x] Milestone 5: End-to-end coverage of both surfaces
- [x] Milestone 6: The visual baselines made deterministic (see below)

### Modified / Created Files
- `src/domain/feed/provenance.ts` *(new)* + `src/domain/feed/__tests__/provenance.test.ts` *(new)*: 5 tests.
- `src/domain/feed/liveWire.ts` *(new)* + `src/domain/feed/__tests__/liveWire.test.ts` *(new)*: 13 tests.
- `src/components/KnowledgeFeed.tsx` + `src/components/KnowledgeFeed.css` *(new)*.
- `src/components/LiveWireFeed.tsx` + `src/components/LiveWireFeed.css` *(new)*.
- `src/services/liveFeeds.ts`: `Freshness` is now an alias of the domain's `WireFreshness`.
- `src/services/articleGenerator.ts`: imports `FeedPost` from the domain, not from a component.
- `tests/e2e/reading.spec.ts` *(new)*: 16 tests at both viewports.
- `tests/e2e/fixtures.ts`: the blocked origins now match the API paths, and `freezeClock` pins the clock.
- `tests/e2e/visual.spec.ts`: the clock is pinned rather than masked.

### Verification & Testing
- [x] Unit tests — 170 passed
- [x] End-to-end — 86 passed
- [x] Typecheck, lint and production build pass
- [x] The Feed and the Live Wire were reviewed by hand at both widths

### Two problems found along the way

**The snapshots had a wall clock in them.** The header carries "Sync verified 05:23 AM" and the Live Wire now carries the time a source was read. A snapshot taken a minute apart was a different picture, so the baselines could not be trusted. Masking the time does not work: a mask is painted over the element's own bounding box, so a shorter time moves the text that follows it a few pixels to the left, and the baseline still fails. The clock is now pinned (`freezeClock` in `tests/e2e/fixtures.ts`), with the browser's time zone already fixed to UTC by the Playwright configuration, so the rendering does not depend on the machine the snapshot was taken on.

**The blocked origins were not blocking anything.** The patterns were bare origins — `https://openrouter.ai` — which match that exact URL and not `https://openrouter.ai/api/v1/models`. The API call therefore went out to the internet, and the count on the tab changed from one run to the next. The patterns now end in `/**`.

### Follow-ups
- The articles themselves have not been reviewed for accuracy — only for honest attribution. That is Step 5.
- The curated benchmark claims in the radar are still unverified.
- The catalogue topology question (the browser writing readings, versus a scheduled job) is still open.
