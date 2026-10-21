# The initial payload has a budget of 200 kB gzipped

The reader waits for the entry chunk and everything it pulls in statically.
That is the only part of the bundle whose size decides how quickly the
application appears, so it has a budget: **200 kB gzipped**. The check is
`npm run bundle:budget`, it runs in CI after the build, and it prints every
chunk so that the weight can be seen rather than guessed at.

Anything the reader does not arrive on is fetched when they arrive on it: the
feed, the comparison, the live wire, the settings, the detail page and the
hundred and forty-six articles behind the feed are each their own chunk.

**Considered options**: no budget, and rely on review (rejected — the
catalogue data and the article library both grew unnoticed); a budget on the
total bundle size (rejected — the total is not what the reader waits for,
and it would punish the article library for being useful offline); code
splitting without a threshold (rejected — a threshold is what stops the
splitting from being undone by the next change).

**Consequences**: the current initial payload is about 150 kB gzipped. The
article library is the single largest thing the application ships, and it is
fetched when the feed is opened rather than with the first paint.
