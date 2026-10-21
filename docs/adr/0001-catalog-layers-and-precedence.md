# The catalogue has two layers, and a reader's own entry outranks both

The catalogue is not one list. It is the curated layer — releases the
editorial team has written about — merged with the synced layer — releases
tracked automatically from OpenRouter — merged with whatever the reader has
added by hand. The precedence is **custom > synced > curated**, applied per
release, and it lives in `src/domain/catalog/compose.ts` so it can be pinned
by tests rather than remembered.

The earlier rule was "if the remote list is empty, use the bundled list",
which meant a partially-populated database silently replaced the whole
catalogue. Per-release precedence has no such cliff.

**Considered options**: keeping the whole curated layer whenever any curated
release was missing (rejected — one missing release would blank the rest);
letting the reader's additions lose to the curated layer (rejected — a
reader's own note is about their own use of a model).

**Consequences**: a release that appears in both layers shows the synced
facts and the curated prose at once, and the interface says which layer each
figure came from. See [GLOSSARY.md](../../GLOSSARY.md).
