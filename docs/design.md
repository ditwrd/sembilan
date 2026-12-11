# Design: the measure

sembilan is a private measuring instrument for nine months. It is not a
dashboard of cards and it is not a marketing surface. The person using it opens
one page, learns where they are, and closes it.

## Philosophy

A pregnancy is counted. Forty weeks, seven days each, three trimesters, one due
date. The interface therefore takes its structure from a ruler: ticks, graduated
trimester bands, and a single moving current mark. Numbers carry the meaning;
decoration does not.

The constraint that shapes every screen: two people, one shared password, one
pregnancy. There is no account chrome, no navigation for features that do not
exist, no empty dashboard, no upsell. Every element either answers "where are
we?" or performs one action.

## Palette

Cool mist paper and deep pine ink, with one marigold signal reserved for the
current week. Clay appears only for warnings. No gradients, no glass, no neon.

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#EDF0EC` | `#0D1412` |
| `--surface` | `#F7F8F5` | `#141D19` |
| `--ink` | `#14201C` | `#E6EAE4` |
| `--muted` | `#5B6862` | `#93A19A` |
| `--line` | `#C9D1CB` | `#2A3731` |
| `--accent` | `#B7791F` | `#D9A441` |

Semantic colours: success `#2F6B4F`, warning `#9A6A1E`, error `#A6402D`, info
`#3E6B7A`. Contrast is verified for text on both backgrounds; the accent is
never the only signal, so the current tick is also marked with weight and an
`aria-current` label.

## Typography

- `Newsreader` variable serif: the large week numeral, page titles, the wordmark.
- `Public Sans` variable sans: interface, body, labels, tables.
- Tabular numerals for every stat so the week numeral does not shift as days
  change.
- Both fonts are self-hosted and loaded with `font-display: swap`. No CDN, no
  Google Fonts.

## Layout

One column, maximum 680px, generous margins, a single vertical rhythm. The Today
view is one composed page: a large `Week 21`, `Day 4`, trimester, a 40-tick
measure strip with trimester bands and a current marker, a due-date block, the
next milestone, and the baby-size comparison. No grid of equal cards.

The timeline is a vertical ruler: forty rows, each with the week number, date
range, trimester tint, and baby size; the current row is marked; milestone labels
attach to their week. Trimesters group under a rule and a label.

The tools index is a numbered index grouped by stage, one row per tool with its
name and one-line purpose. A tool page is a form above a rule and a result sheet
below it.

Radii stay at 2-4px. Buttons are rectangular. Each view has exactly one primary
action.

## Motion

One 200ms fade and small translate on route change. The current tick draws once
on first load. `prefers-reduced-motion` removes both. Nothing loops.

## Copy

Plain, specific, sentence case. Errors say what happened and what to do next.
Empty states name the next action. No marketing voice, no exclamation marks.

## Mark

A 3x3 grid of nine vertical ticks - nine months - with one tick extended in
marigold as the current mark. The mark is deterministic: a seed-driven script
produces the SVG, and the app never animates it. The same geometry produces the
favicon, the app icons, the maskable icon, and the social image.

## Critique

The ruler motif risks looking like an engineering chart. Two decisions keep it
human: the serif numeral carries the emotional weight of the week count, and the
only saturated colour is the single current tick. The result reads as an
instrument that belongs on a fridge, not a monitoring console.
