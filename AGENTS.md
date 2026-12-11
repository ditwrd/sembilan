# Agent instructions

## Always load first

Load the `golang-how-to` skill before any Go work. At minimum also load:
`golang-project-layout`, `golang-design-patterns`, `golang-structs-interfaces`,
`golang-error-handling`, `golang-context`, `golang-safety`, `golang-database`,
`golang-security`, `golang-testing`, `golang-lint`,
`golang-continuous-integration`, `golang-observability`, `golang-documentation`,
and `golang-modernize`.

For frontend work load `frontend-design`; for brand assets `algorithmic-art` and
`canvas-design`; for browser proof `webapp-testing`.

## Bun only

Use `bun`, `bunx`, `bun run`, and `bun --bun run`. Never install or invoke
`node`, `npm`, or `npx`.

## Oxlint and anti-slop

Linting is Vite+'s Oxlint with the vendored anti-slop plugin at
`web/tools/oxlint/anti-slop`. Run `bun --bun run lint`, then `bun --bun run
lint:fix`, then `bun --bun run fmt`, and lint again. Keep whitespace fixes
separate from semantic edits. Never add casts or blanket disables to silence a
rule.

## Disclosure boundary

The repository is public and permanent. Never add a secret, a deployment
hostname, a tunnel or zone identifier, a bucket name or endpoint, a private
repository path, a cluster context, or personal data to a tracked file, a commit
message, a tag message, a release note, or a screenshot. Source, tests, and docs
use `http://localhost:8080` and `https://example.test` only. The brief that
contains deployment facts is untracked.

## When using Bend

When using Bend:
- run `bend guide` to learn it
- use `LAWS.bend` to keep important rules
- run `bend PROOF.bend` before committing
- parallelize the code whenever possible
