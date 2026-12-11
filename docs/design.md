# Design

The design system is defined in the repository-root [`DESIGN.md`](../DESIGN.md),
written in the google-labs-code DESIGN.md format: YAML front matter holds the
normative tokens, and the prose below it holds the direction, rules, and
component guidance.

## Direction

**Sembilan Almanac** — a printed field almanac for nine months, not a dashboard.

## Philosophy

Calm precision with a warm hand. The page is paper and the type is ink; a single
pomegranate mark shows the current position or the one primary action, and a
ruler answers "where are we?". Nothing glows, no card floats, and no element
exists that the couple did not ask for. Type size carries hierarchy before
colour does.

## Tokens

Implementation tokens are the custom properties in
[`web/src/styles.css`](../web/src/styles.css). `DESIGN.md` is the only place
token values are defined; do not duplicate token tables in this file or
anywhere else.

## Validation

Run the DESIGN.md linter from the `web` directory:

```bash
cd web && bun --bun run design:lint
```
