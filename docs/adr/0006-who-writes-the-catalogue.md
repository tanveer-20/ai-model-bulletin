# The catalogue is written by the browser, and that is still an open question

The catalogue has two writers: the scheduled job that writes the synced
catalogue to Supabase, and the browser, which re-reads OpenRouter on a timer
and merges the result into what the reader sees.

The plan for this work assumed a single writer — the scheduled job — with the
browser as a read-only consumer. That was not implemented, because the
application has to work with no Supabase configuration at all, and a
read-only browser would have nothing to read.

**Why it is still open**: the browser writer has two costs. It makes the
reader's catalogue differ from the published one, and a change made by one
reader is visible to the next. It also means the "30 new drops" churn that
the single-writer decision was meant to remove.

**Options**: (a) keep the browser writer and label every reading with where
it came from — which is what the application does today; (b) make the browser
a reader of the Supabase catalogue and keep the bundled snapshot as the
offline fallback, so the browser never writes; (c) run the scheduled job
often enough that a browser writer is unnecessary.

**Recommendation**: (b), with the browser falling back to the bundled snapshot
when Supabase is unreachable. It keeps the property that matters — the
catalogue is the same for everybody — without removing the application from
working offline. It is not implemented, because it changes what the
application does when Supabase is configured, and that is the owner's call.
