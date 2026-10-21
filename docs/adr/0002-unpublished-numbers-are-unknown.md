# An unpublished number is shown as a dash, never as a zero or a guess

The interface shows a number only when a first-party source published it.
Everywhere else it shows a dash, with a note saying what is missing and why.
An unknown measurement is not zero, it does not win a comparison, and it does
not appear in a ranking as though it were the best.

This applies to prices too: a release whose price has not been published
carries `null`, not `0`, because a price of zero says the model is free,
which is a different claim.

And every number that *is* shown says where it came from. The reading —
the value, the form of the benchmark, who published it, when it was read and
where to check it — is carried all the way to the screen, for the curated
layer and the tracked one alike. A curated figure with no source behind it is
not shown at all.

**Considered options**: filling the gaps with an estimate and marking it
(decided against — the audience is engineers making model decisions, and an
estimate that looks like a measurement is worse than a gap); dropping the
rows that have gaps (rejected — the release is still worth seeing, and the
gap is informative); rendering zeros (rejected — see above).

**Consequences**: the radar's headline tiles can read "—" and say "No
published Arena score" rather than crowning a leader with a zero. The
comparison matrix has two SWE-bench rows rather than one, because Verified
and Pro are different benchmarks. The verification record lives in
[docs/research/2026-10-21-benchmark-verification.md](../research/2026-10-21-benchmark-verification.md).
