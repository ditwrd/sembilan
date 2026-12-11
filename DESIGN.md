---
version: alpha
name: Sembilan Almanac
description: A printed field almanac for nine months. Paper, ink, one signal colour, and a ruler that measures the pregnancy.
colors:
  primary: "#191512"
  secondary: "#6A5F51"
  tertiary: "#9B3A26"
  neutral: "#F4EEE3"
  surface: "#FCF8F0"
  line: "#D9CDBA"
  signal: "#8F6114"
  success: "#2F6B4F"
  warning: "#8F6114"
  error: "#A3341F"
  info: "#3B6472"
  sage: "#5B6F55"
  on-primary: "#F4EEE3"
  on-tertiary: "#FFF8F0"
  light:
    surface: "#FCF8F0"
    surface-sunk: "#EDE5D7"
    on-surface: "#191512"
    line: "#D9CDBA"
  dark:
    surface: "#1D1914"
    surface-sunk: "#14110D"
    on-surface: "#F2EADB"
    line: "#382F26"
    secondary: "#A99D8A"
    tertiary: "#E2724E"
    signal: "#E0A94C"
typography:
  display-week:
    fontFamily: Newsreader Variable
    fontSize: 104px
    fontWeight: 300
    lineHeight: 0.84
    letterSpacing: -0.035em
    fontFeature: "tnum"
  display-lg:
    fontFamily: Newsreader Variable
    fontSize: 56px
    fontWeight: 300
    lineHeight: 1.02
    letterSpacing: -0.025em
  title:
    fontFamily: Newsreader Variable
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.12
    letterSpacing: -0.015em
  subtitle:
    fontFamily: Public Sans Variable
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.35
  body:
    fontFamily: Public Sans Variable
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  small:
    fontFamily: Public Sans Variable
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Public Sans Variable
    fontSize: 11px
    fontWeight: 550
    lineHeight: 1.4
    letterSpacing: 0.16em
  numeral:
    fontFamily: Newsreader Variable
    fontSize: 44px
    fontWeight: 300
    lineHeight: 1
    letterSpacing: -0.02em
    fontFeature: "tnum"
  value:
    fontFamily: Newsreader Variable
    fontSize: 24px
    fontWeight: 300
    lineHeight: 1.15
    letterSpacing: -0.015em
    fontFeature: "tnum"
spacing:
  base: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  4xl: 96px
  measure: 720px
  gutter-mobile: 20px
  gutter-desktop: 40px
rounded:
  none: 0px
  sm: 2px
  md: 4px
  full: 9999px
motion:
  state-change:
    duration: 140ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  measure-draw:
    duration: 500ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: 12px
    height: 44px
  button-primary-hover:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-tertiary}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    padding: 12px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    padding: 12px
  nav-link:
    textColor: "{colors.secondary}"
    typography: "{typography.label}"
  measure-track:
    backgroundColor: "{colors.line}"
    height: 2px
  measure-current:
    backgroundColor: "{colors.tertiary}"
    size: 3px
  band-first:
    backgroundColor: "{colors.sage}"
  band-second:
    backgroundColor: "{colors.tertiary}"
  band-third:
    backgroundColor: "{colors.signal}"
  page:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
  panel-light:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.on-surface}"
  panel-light-sunk:
    backgroundColor: "{colors.light.surface-sunk}"
    textColor: "{colors.light.on-surface}"
  panel-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.on-surface}"
  panel-dark-sunk:
    backgroundColor: "{colors.dark.surface-sunk}"
    textColor: "{colors.dark.on-surface}"
  nav-link-dark:
    textColor: "{colors.dark.secondary}"
    typography: "{typography.label}"
  mark-dark:
    backgroundColor: "{colors.dark.tertiary}"
    size: 3px
  signal-dark:
    backgroundColor: "{colors.dark.signal}"
  rule-light:
    backgroundColor: "{colors.light.line}"
  rule-dark:
    backgroundColor: "{colors.dark.line}"
  status-success:
    backgroundColor: "{colors.success}"
    textColor: "{colors.on-primary}"
  status-warning:
    backgroundColor: "{colors.warning}"
    textColor: "{colors.on-primary}"
  status-error:
    backgroundColor: "{colors.error}"
    textColor: "{colors.on-primary}"
  status-info:
    backgroundColor: "{colors.info}"
    textColor: "{colors.on-primary}"
---

# Sembilan Almanac

## Overview

A printed field almanac, not a dashboard. Sembilan records one pregnancy for two
people, so the interface behaves like a page torn from an almanac: warm paper,
ink type, hairline rules, and a single ruler that answers "where are we?".

The emotional target is calm precision with a warm hand. Paper and a large
serif numeral carry the feeling; the ruler carries the fact. Nothing glows, no
card floats, and no element exists that the couple did not ask for.

Three rules keep the identity intact:

- The page is paper. Backgrounds are warm, never white, never grey.
- Type does the hierarchy. Size and weight separate levels before colour does.
- One saturated colour per view, the pomegranate, marks the current position or
  the single primary action. It is never decoration.

## Colors

The palette is a warm paper stock printed with dark ink and one pomegranate
accent. Sage, ochre, and clay appear only as trimester bands on the ruler.

- **Primary (#191512):** Ink. Headlines, numerals, body text, primary button fill.
- **Secondary (#6A5F51):** Faded ink for labels, captions, dates, and helper text.
- **Tertiary (#9B3A26):** Pomegranate. The current week marker and the single
  primary action. On dark paper it lifts to #E2724E to keep contrast.
- **Neutral (#F4EEE3):** Paper. The foundation of every screen; surfaces are
  a half-tone lighter (#FCF8F0), sunken areas a half-tone darker (#EDE5D7).
- **Line (#D9CDBA):** Hairline rules. Rules are structural, never decorative.
- **Signal (#8F6114):** Ochre. Third-trimester band and small state markers with
  text-size use only.
- **Sage (#5B6F55):** First-trimester band and success-adjacent calm.
- **Error (#A3341F):** Clay. Validity errors and destructive actions only.

Mode-dependent surfaces and text live in the `light` and `dark` groups. Dark mode
is not inverted paper: it is the same almanac printed on dark stock, with the
accent lifted and text at 14:1 or better.

The values above are normative. In the implementation they are the custom
properties in `web/src/styles.css` (`--bg`, `--surface`, `--ink`, `--muted`,
`--line`, `--accent`, `--signal`). Any token change lands in both places.

## Typography

Two self-hosted variable families carry the whole system.

**Newsreader** is the voice of the measure. It sets the week numeral, page
titles, and the wordmark at 300-400 weight with tight tracking. Its calligraphic
serifs read as a printed almanac rather than a product UI.

**Public Sans** is the voice of the instrument. It sets everything functional:
body copy, form labels, tables, buttons, and the uppercased section label at
11px with 0.16em tracking. Labels are the only uppercase type in the system.

Numbers that change are tabular: the week numeral, day counts, and dates never
shift position between renders.

Type scale:

- **Display week:** `display-week`, 104px Newsreader 300, line-height 0.84.
- **Display:** `display-lg`, 56px Newsreader 300 for login, setup, and empty states.
- **Title:** `title`, 32px Newsreader 400 for section headings.
- **Subtitle:** `subtitle`, 20px Public Sans 400 for one-line framing.
- **Body:** `body`, 16px Public Sans 400, maximum line length 68 characters.
- **Small:** `small`, 14px Public Sans 400 for helper text and metadata.
- **Label:** `label`, 11px Public Sans 550 uppercase with 0.16em tracking.
- **Numeral:** `numeral`, 44px Newsreader 300 tabular for statistic blocks.
- **Value:** `value`, 24px Newsreader 300 tabular for ruled fact and result values.

## Layout

A single measured column, **720px** maximum including the 40px desktop gutter,
with full-bleed rules that run past the column edge to signal a printed page.

- **Mobile:** 20px gutter, one column, 48px between sections.
- **Desktop:** 40px gutter, one column with occasional two-column splits for
  statistics; splits must align to the same rules and never form cards.
- Spacing follows a 4px base: 8, 12, 16, 24, 32, 48, 64, 96. Section rhythm is
  48px mobile and 64px desktop.
- The Today page is composed, not gridded: a large week numeral on the left of
  the measure, the day and trimester on its right, then the ruler at full width,
  then a ruled row of facts.
- Timelines read vertically, like a margin ruler: one row per week, the current
  row marked by a surface tone shift, ink weight, and a pomegranate "Now" label.
- Every view has exactly one primary action. Secondary actions are text links
  with an underline that appears on hover and focus.

## Elevation & Depth

There is no elevation. Depth comes from paper tones and hairline rules:
`surface` sits above `neutral` by one half-tone, and `surface-sunk` recedes for
inputs and inset blocks. No box shadows, no blur, no glass, no gradients other
than a 3% paper grain applied to the body.

State that would normally raise a surface is instead marked by a rule, a tone
shift, or an accent segment.

## Shapes

Sharp by default. Controls, inputs, and chips use a 2px radius at most, because a
ruler has square corners. Circles appear only where the meaning is cyclical: the
current-week dot on the ruler and radio controls. Nothing else is rounded, and no
view mixes a 2px and a 9999px shape without a semantic reason.

## Motion & Micro-interaction

Motion is short and structural. Interactive feedback lands in 140ms so the page
feels printed but responsive; a route change fades and rises 4px in 220ms. The
current-week tick draws once, bottom-up, in 500ms on first load.

Nothing loops, nothing pulses, and nothing animates purely for decoration.
`prefers-reduced-motion` reduces every duration to 0.01ms.

## Voice & Content Strategy

- **Tone of voice:** Calm, precise, warm. A knowledgeable relative, not a clinic
  and not a marketing page. No exclamation marks, no hype, no pet names.
- **Capitalization:** Sentence case for headings, buttons, labels, and menu
  items. Uppercase is reserved for the small section label.
- **Terminology:** "due date", "last period", "week", "day", "trimester",
  "measure". Use "the baby", never "baby bean" or "little one". Say "you" only
  when the action is the reader's.
- **Button and action labels:** Verb plus object: "Start the measure", "Save due
  date", "Reset the measure". Never "Submit", "OK", or "Continue".
- **Empty, loading, and error states:** Empty states name the one next action.
  Errors state what happened and what to do next, in one sentence. Loading is a
  quiet label, never a spinner carousel.
- **Numbers, dates, and units:** Dates use the local date format of the interface
  (`YYYY-MM-DD` in data and settings, human dates in prose). Weeks are integers.
  Units separate from numbers with a space (`40 weeks`). Day counts use tabular
  numerals.

## Components

- **Primary button:** Ink block, paper text, 2px radius, 44px tall, full width on
  mobile and content width on desktop. Hover turns pomegranate. One per view.
- **Secondary action:** Text link in faded ink with a 1px underline offset 4px.
- **Input:** Paper surface, hairline border, 2px radius, 44px tall, label above in
  `label` style, helper text below in `small` faded ink.
- **Navigation:** Wordmark in Newsreader, links in `label` style; the active link
  is ink weight, the rest faded ink. A hairline rule closes the header.
- **Ruler:** A 2px track with three band segments (sage, pomegranate clay, ochre)
  sized 13/14/13 of forty weeks, 4px tick marks every week, and a 3px pomegranate
  current marker with a dot. The track is the only chart in the product.
- **Fact row:** Ruled rows, label on the left in `label`, value on the right in
tabular Newsreader. No boxes.
- **Result row:** Ruled rows. The label sits above the value on phones; from
640px it sits on the left with the value right-aligned.

Component tokens above are normative for colour, radius, and padding; the
structural details live in `web/src/components`.

## Do's and Don'ts

- Do let type size carry hierarchy before adding colour.
- Do keep one pomegranate mark per view: the current position or the one action.
- Do use hairlines and paper tones for structure instead of cards or shadows.
- Do keep the measure on every screen that answers "where are we?".
- Do preserve tabular numerals wherever a number can change.
- Don't introduce a second accent colour, a gradient, or a shadow.
- Don't round cards; a card is not part of this system.
- Don't put uppercase outside the section label style.
- Don't put an uppercase label above a page title; labels belong to sections,
  fields, and navigation.
- Don't mark state with a bar down one side of a row; use a tone shift, ink
  weight, or a label.
- Don't animate anything that repeats.
- Don't write clinic language, marketing language, or exclamation marks.
