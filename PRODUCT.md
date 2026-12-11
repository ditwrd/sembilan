# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two people expecting a child: one partner keeps the server running and owns the backup, both use the app on a phone day to day and occasionally on a laptop. The primary job is answering "where are we right now?" — how far along, what size, what comes next — without opening a spreadsheet, a stack of clinic printouts, or an app that ships their data elsewhere.

## Product Purpose

Sembilan is a private, self-hosted pregnancy tracker. It computes the week, day, trimester, percent, baby size, and next milestone from a due date or last period, and includes a set of planning calculators (ovulation, conception, IVF transfer, due date, CRL, weeks to months, weight gain, BMI, and others). Success: the expecting partner opens it, sees the answer in one screen, and the couple never needs to explain to a third party why their pregnancy data sits on someone else's servers.

## Positioning

Privacy by construction: one shared password, no accounts, no analytics, no third-party requests, SQLite on a volume the couple controls, and continuous replication to their own object storage. A commercial tracker cannot truthfully copy this: their business model needs the data, and the couple's instance needs no vendor.

## Operating Context

Used at home on phones and laptops through a public hostname behind a tunnel. The operative ritual is the weekly look: check the week and size, then the next milestone on the timeline. Tools are used in bursts when planning (booking a scan, dating a pregnancy, sanity-checking a weight range), not daily. The server is administered by one of the two users, who is comfortable with git, containers, and a backup bucket but does not want to become a database administrator.

## Capabilities and Constraints

- Core: due-date or LMP setup, current progress, 40-week timeline with nine milestones, 41-event ICS calendar feed.
- Twelve calculators exposed under `/tools/<slug>` and listed in the tools index.
- A read-only demo mode (`/demo` routes) that renders sample data without writing anything; it exists so the product can be shown to someone before there is a pregnancy to show.
- Constraints: no accounts, no analytics, no third-party asset or telemetry requests; single shared credential; SQLite is the only store; the app must be operable with JavaScript enabled in one modern browser and survive a pod restart with data intact.
- Terminology: "week" means completed weeks plus days; the couple says "weeks" and "months", not clinical gestational-age phrasing in the interface. Not medical advice; the UI must keep that statement.

## Brand Commitments

Name: Sembilan (nine). Voice: plain, quiet, factual, first person plural where the couple is addressed; no clinic language, no marketing language, no exclamation marks, no false reassurance. The measurement metaphor (weeks, ruler, nine months) is the identity; the logo is a wordmark, not a mascot.

## Evidence on Hand

- `README.md`: setup, environment, operations, demo mode, API summary.
- `DESIGN.md` (Impeccable format): visual system, tokens, components, do/don't.
- `docs/screenshots/`: current captures of every screen at phone and desktop sizes, light and dark.
- `web/e2e/`: executable evidence of auth, setup, today, tools, PWA, accessibility basics, demo isolation, and reset.
- `internal/domain/`: normative date math and calculators with table-driven tests; `LAWS.bend` / `PROOF.bend` formalize the same rules.

## Product Principles

1. Answer "where are we?" before anything else; the current week is the largest thing on the main screen.
2. The data belongs to the couple: no third-party requests, no accounts, export and backup are first-class.
3. Compute, do not guess: every number comes from dated arithmetic with tests and proofs, and the UI shows the inputs it used.
4. Quiet by default: the interface is a record, not a coach; it never celebrates, nags, or invents milestones.
5. Show, then ask: demo mode proves the product without exposing real data.

## Accessibility & Inclusion

Keyboard operability for every control, visible focus, sufficient text contrast in light and dark themes, reduced-motion respected, no horizontal overflow at 320 px, and inputs with persistent labels. The app must remain usable one-handed on a phone; no drag-only or hover-only interaction.
