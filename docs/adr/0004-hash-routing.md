# Routing is a hash route, hand-rolled

The application is a static bundle with no server-side rewrite rules, so the
routes live in the fragment: `#/`, `#/models/:id`, `#/compare`, `#/feed`,
`#/live`, `#/settings`. The router is about eighty lines in
`src/services/router.ts`, and it is hand-rolled rather than taken from
`react-router`.

**Considered options**: `react-router` with a hash history (rejected — a
routing library for five routes is a large dependency, and the application's
one unusual requirement — the command palette and the navigation both need to
navigate imperatively — is served by a callback); the browser history API
with server rewrites (rejected — the deployment target is a static host with
no rewrite configuration, and deep links would 404 without it); a
server-side router (rejected — the application is a single-page application
with no server).

**Consequences**: a deep link survives a reload and can be pasted into a
message, and the application needs no configuration to be hosted anywhere
that serves files. The cost is that the fragment is not sent to the server,
so server-side analytics cannot see the route — an acceptable trade for a
static deployment.
