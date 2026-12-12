# FrontierRadar

FrontierRadar tracks the language models that matter to people making model
decisions: what they cost, how fast they are, what they are good at, and — just
as importantly — which of those figures anybody has actually published.

The vocabulary below is the one the code uses. Where an older word was in use,
it is listed under *Avoid* so that the two do not drift apart.

## The catalogue

**Release**:
A single version of a model, identified by a stable id that survives a re-sync.
A release is a fact about the world; it is not an entry in a table.
_Avoid_: Model, Model entry, Record

**Creator**:
The organisation that made a release, resolved from its source namespace.
One creator has many releases, and one namespace maps to one creator.
_Avoid_: Vendor, Publisher, Author, Lab

**Curated release**:
A release the editorial team has written about, with its own headline,
strengths and weaknesses. The curated catalogue is the application's own work.
_Avoid_: Featured, Highlighted, Premium

**Synced release**:
A release tracked automatically from a public catalogue such as OpenRouter.
It has facts and prices; it has no editorial prose.
_Avoid_: Live model, Auto model, Scraped release

**Catalogue**:
Everything the application knows about releases: the curated layer, the synced
layer, and the reader's own additions, merged by a documented precedence.
_Avoid_: Database, List, Inventory

**Precedence**:
The rule for which layer wins when the same release appears in more than one:
a reader's own entry, then the synced catalogue, then the curated entry.
_Avoid_: Priority, Override, Merge order

**Superseded**:
A release that has been replaced by a later one. It stays in the catalogue for
history but does not compete for a ranking.
_Avoid_: Recalled, Deprecated, Old

## Measurements

**Measurement**:
A number about a release, together with where it came from and when it was
seen. A measurement without a source is not a measurement.
_Avoid_: Stat, Metric, Score

**Observation**:
The record of one measurement: the value, the source, the source's identifier,
the moment it was observed, and how it was obtained.
_Avoid_: Reading, Data point

**Published**:
A measurement that a first-party source states. The application's rule is that
a number appears in the interface only when somebody published it.
_Avoid_: Verified, Confirmed, Official

**Unknown**:
A measurement nobody has published. It is shown as a dash with a note saying
what is missing, and it never wins a comparison.
_Avoid_: Zero, N/A, Missing, TBD

**Variant**:
The particular form of a benchmark. SWE-bench Verified and SWE-bench Pro are
different benchmarks with different scores; a comparison shows them in
separate rows.
_Avoid_: Version, Mode, Flavour

**Effort tier**:
The reasoning-effort configuration (such as `medium`, `high`, `xhigh`, or `max`)
under which a release is benchmarked. When a source's reading is ambiguous
across tiers, the measurement stays unknown rather than being guessed.
_Avoid_: Thinking level, Reasoning mode, Effort setting

**Provenance**:
Where a figure came from: the first-party source, the date it was read, and
whether it was read live or restored from a cache.
_Avoid_: Source, Attribution, Origin

**Free access**:
Whether a release can be used without paying, and in what way: a public
endpoint, a provider's allowance, or running it yourself.
_Avoid_: Free tier, Free endpoint, Freemium

## Freshness

**Live**:
Read from the source during this session.
_Avoid_: Real-time, Fresh, Current

**Cached**:
Restored from a stored reading. The reading was true once; it is not
necessarily true now.
_Avoid_: Stored, Saved, Offline

**Sample**:
Offline material standing in for a source that could not be reached. A
sample is always labelled as one.
_Avoid_: Fixture, Placeholder, Fallback

**Curriculum**:
The bundled library of articles the application ships with. It is written with
the help of a language model and says so.
_Avoid_: Posts, Content library, Blog

**Editorial**:
Writing the application produced itself, as opposed to writing attributed to
somebody else.
_Avoid_: In-house, Own content

## The interface

**Radar**:
The list of releases, with the filters that narrow it.
_Avoid_: Catalogue page, Models page, Index

**Showdown**:
A side-by-side comparison of up to three releases, arranged as a matrix of
attributes against releases.
_Avoid_: Compare, Benchmark table, Diff

**Live Wire**:
The three public sources the application reads for release news and
catalogue entries, each labelled with where its entries came from.
_Avoid_: News feed, Ticker, Stream

**Feed**:
The library of articles, with the reading column capped at a measure a person
can read.
_Avoid_: Blog, Articles, Curriculum page
