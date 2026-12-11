# LAWS.bend -- formal model and laws for the pure arithmetic of prompt.md §5.
#
# Scope (see §3.6): this verifies the *model*, not the Go binary. `internal/domain`
# is bound to this model by the §5.7 vectors and the table/property tests.
#
# Encoding. Bend has Nat, U32 and F32 only, and F32 is axiomatic, so nothing
# here is stated about floating point. A civil date is modelled as a day
# ordinal: a Nat, with date arithmetic as Nat add/sub. Week/day, percent,
# trimester, BMI and weight-gain formulas are modelled with integer/rational
# arithmetic exactly as §5 computes them. Where §5 uses F32 (the CRL square
# root, the imperial conversions), only the integer consequence that §5 then
# uses (a GA day count, a positive rational BMI denominator) is modelled; those
# exceptions are named at their defs.
#
# Nothing below mentions strings, JSON or HTTP.
#
# This file contains only claims and the model they talk about. PROOF.bend
# imports it and proves every law; `bend PROOF.bend` is the gate.

import Base

# ---------------------------------------------------------------------------
# Ordering
# ---------------------------------------------------------------------------

# LE(a, b) is the type of proofs that a <= b.  It is Nat induction on a, so
# LE(0, b) holds for every b by computation and LE(1 + a, 1 + b) reduces to
# LE(a, b).  Every bound below is stated as a value of this type.
def LE(a: Nat, b: Nat) -> Type:
  match a:
    case 0n:
      Unit
    case 1n+p:
      match b:
        case 0n:
          Empty
        case 1n+q:
          LE(p, q)

# ---------------------------------------------------------------------------
# §5.1 progress snapshot
# ---------------------------------------------------------------------------

# percent = min(round(d / 280 * 100), 100), round half up, integer.
# round(x) is modelled as div(100 * d + 140, 280), which is the integer nearest
# to 100 * d / 280 with ties going up; only the clamp is needed for the law.
def percent_raw(days: Nat) -> Nat:
  Nat.div(Nat.add(Nat.mul(days, 100n), 140n), 280n)

def percent_of(days: Nat) -> Nat:
  Nat.min(percent_raw(days), 100n)

def clamp(x: Nat, lo: Nat, hi: Nat) -> Nat:
  Nat.min(Nat.max(x, lo), hi)

# daysRemaining = clamp(280 - d, 0, 280)
def days_remaining(days: Nat) -> Nat:
  clamp(Nat.sub(280n, days), 0n, 280n)

# The 7-state residue.  R0..R6 name the seven possible remainders of d by 7,
# so day-of-week is a total function into a type with exactly seven values.
type R7 is Data:
  R0{}
  R1{}
  R2{}
  R3{}
  R4{}
  R5{}
  R6{}

def r7_val(r: R7) -> Nat:
  match r:
    case R0{}:
      0n
    case R1{}:
      1n
    case R2{}:
      2n
    case R3{}:
      3n
    case R4{}:
      4n
    case R5{}:
      5n
    case R6{}:
      6n

# Walk d days, carrying the completed-week count q and the residue r.
def wd_go(days: Nat, q: Nat, r: R7) -> Nat & R7:
  match days:
    case 0n:
      (q, r)
    case 1n+p:
      match r:
        case R0{}:
          wd_go(p, q, R1{})
        case R1{}:
          wd_go(p, q, R2{})
        case R2{}:
          wd_go(p, q, R3{})
        case R3{}:
          wd_go(p, q, R4{})
        case R4{}:
          wd_go(p, q, R5{})
        case R5{}:
          wd_go(p, q, R6{})
        case R6{}:
          wd_go(p, 1n+q, R0{})

def fst_nr(p: Nat & R7) -> Nat:
  (q, r) = p
  q

def snd_nr(p: Nat & R7) -> R7:
  (q, r) = p
  r

# week_of d = floor(d / 7); day_of d = d mod 7, as a value of R7 read back.
def week_of(days: Nat) -> Nat:
  fst_nr(wd_go(days, 0n, R0{}))

def day_of(days: Nat) -> Nat:
  r7_val(snd_nr(wd_go(days, 0n, R0{})))

# weekDisplay = min(floor(d/7), 39), medicalWeek = min(floor(d/7), 39) + 1
def week_display(days: Nat) -> Nat:
  Nat.min(week_of(days), 39n)

def medical_week(days: Nat) -> Nat:
  1n+Nat.min(week_of(days), 39n)

# Trimester index from the medical week: 1 for <= 13, 2 for <= 27, else 3.
# Counting weeks through the 13/14/13-week spans keeps the index a Nat bounded
# by construction: n counts the weeks still to walk from week 1 (mw - 1), and
# a and b the weeks left in the current and next span.  Week 1 is already the
# first of the 13-week first trimester, so a starts at 12.
def tri_go(n: Nat, a: Nat, b: Nat, tri: Nat) -> Nat:
  match n:
    case 0n:
      tri
    case 1n+np:
      match a:
        case 0n:
          match b:
            case 0n:
              tri_go(np, 0n, 0n, 3n)
            case 1n+bp:
              tri_go(np, 0n, bp, 2n)
        case 1n+ap:
          tri_go(np, ap, b, tri)

def trim_index(mw: Nat) -> Nat:
  tri_go(Nat.sub(mw, 1n), 12n, 14n, 1n)

# progress = clamp((medicalWeek - startWeek) / spanWeeks * 100, 0, 100)
def trim_progress(mw: Nat, start: Nat, span: Nat) -> Nat:
  Nat.min(Nat.div(Nat.mul(Nat.sub(mw, start), 100n), span), 100n)

def trim_progress1(mw: Nat) -> Nat:
  trim_progress(mw, 1n, 13n)

def trim_progress2(mw: Nat) -> Nat:
  trim_progress(mw, 14n, 14n)

def trim_progress3(mw: Nat) -> Nat:
  trim_progress(mw, 28n, 13n)

# ---------------------------------------------------------------------------
# §5.2 milestones, §5.3 baby size
# ---------------------------------------------------------------------------

# Offsets in days from the LMP, in the documented sort order (halfway before
# anomaly-scan, both at 133).
def ms_offsets() -> +List<Nat>:
  [0n, 77n, 84n, 133n, 133n, 189n, 252n, 266n, 280n]

# Ids as distinct codes: start, dating-scan, end-t1, halfway, anomaly-scan,
# start-t3, early-term, full-term, due-date.
def ms_ids() -> +List<Nat>:
  [0n, 1n, 2n, 3n, 4n, 5n, 6n, 7n, 8n]

def nlen(l: +List<Nat>) -> Nat:
  match l:
    case Nil{}:
      0n
    case Con{_, t}:
      1n+nlen(t)

def sorted_from(l: +List<Nat>, h: Nat) -> Bool:
  match l:
    case Nil{}:
      True{}
    case Con{+h2, +t}:
      Bool.and(Nat.is_le(h, h2), sorted_from(t, h2))

def sorted_list(l: +List<Nat>) -> Bool:
  match l:
    case Nil{}:
      True{}
    case Con{h, +t}:
      sorted_from(t, h)

def sorted_offsets() -> Bool:
  sorted_list(ms_offsets())

# Number of equal adjacent pairs.
def ties_from(l: +List<Nat>, h: Nat) -> Nat:
  match l:
    case Nil{}:
      0n
    case Con{+h2, +t}:
      Bool.pick(
        Nat,
        Nat.is_eq(h, h2),
        1n+ties_from(t, h2),
        ties_from(t, h2)
      )

def ties_list(l: +List<Nat>) -> Nat:
  match l:
    case Nil{}:
      0n
    case Con{h, +t}:
      ties_from(t, h)

def ties_offsets() -> Nat:
  ties_list(ms_offsets())

def mem(+x: Nat, l: +List<Nat>) -> Bool:
  match l:
    case Nil{}:
      False{}
    case Con{h, +t}:
      Bool.or(Nat.is_eq(x, h), mem(x, t))

def nodup(l: +List<Nat>) -> Bool:
  match l:
    case Nil{}:
      True{}
    case Con{h, +t}:
      Bool.and(Bool.not(mem(h, t)), nodup(t))

def ms_ok() -> Bool:
  Bool.and(
    sorted_offsets(),
    Bool.and(Nat.is_eq(ties_offsets(), 1n), nodup(ms_ids()))
  )

# Baby size: below week 4 there is no comparison; from week 4 the table week is
# clamped into 4..40.
type Baby is Data:
  NoBaby{}
  WeekOf{week: Nat}

def baby_week(w: Nat) -> Baby:
  match w:
    case 0n:
      NoBaby{}
    case 1n+0n:
      NoBaby{}
    case 1n+1n+0n:
      NoBaby{}
    case 1n+1n+1n+0n:
      NoBaby{}
    case 1n+1n+1n+1n+p:
      WeekOf{clamp(1n+1n+1n+1n+p, 4n, 40n)}

def BabyOK(w: Nat, b: Baby) -> Type:
  match b:
    case NoBaby{}:
      LE(w, 3n)
    case WeekOf{k}:
      LE(4n, k) & LE(k, 40n)

# ---------------------------------------------------------------------------
# §5.4 weeks and months
# ---------------------------------------------------------------------------

# count_lt n bs counts how many bounds in bs are strictly below n.  Each entry
# of the table is a week boundary, so the month is one more than the number of
# boundaries passed.
def count_lt(+n: Nat, l: +List<Nat>) -> Nat:
  match l:
    case Nil{}:
      0n
    case Con{+h, +t}:
      Bool.pick(
        Nat,
        Nat.is_lt(h, n),
        1n+count_lt(n, t),
        count_lt(n, t)
      )

# Months end after weeks 4, 8, 13, 17, 22, 27, 31, 35; trimesters after 13, 27.
def month_of(week: Nat) -> Nat:
  1n+count_lt(week, [4n, 8n, 13n, 17n, 22n, 27n, 31n, 35n])

def trimester_of(week: Nat) -> Nat:
  1n+count_lt(week, [13n, 27n])

# ---------------------------------------------------------------------------
# §5 dates and the due-date tools
# ---------------------------------------------------------------------------

def due_from_lmp(lmp: Nat) -> Nat:
  Nat.add(lmp, 280n)

def lmp_from_due(due: Nat) -> Nat:
  Nat.sub(due, 280n)

# weeks-known mode: lmp = today - (weeks * 7 + days)
def lmp_weeks(today: Nat, weeks: Nat, days: Nat) -> Nat:
  Nat.sub(today, Nat.add(Nat.mul(weeks, 7n), days))

def due_weeks(today: Nat, weeks: Nat, days: Nat) -> Nat:
  due_from_lmp(lmp_weeks(today, weeks, days))

# ---------------------------------------------------------------------------
# §5.5.1 ovulation / §5.5.2 conception
# ---------------------------------------------------------------------------

def ovulation(lmp: Nat, cycle: Nat) -> Nat:
  Nat.add(lmp, Nat.sub(cycle, 14n))

def fertile_start(ov: Nat) -> Nat:
  Nat.sub(ov, 5n)

def fertile_end(ov: Nat) -> Nat:
  ov

def most_fertile_start(ov: Nat) -> Nat:
  Nat.sub(ov, 2n)

def next_period(lmp: Nat, cycle: Nat) -> Nat:
  Nat.add(lmp, cycle)

def due_if_conceived(ov: Nat) -> Nat:
  Nat.add(ov, 266n)

def conception(lmp: Nat, cycle: Nat) -> Nat:
  ovulation(lmp, cycle)

def conception_window_end(c: Nat) -> Nat:
  1n+c

# ---------------------------------------------------------------------------
# §5.5.4 IVF
# ---------------------------------------------------------------------------

def ivf_lmp(transfer: Nat, offset: Nat) -> Nat:
  Nat.sub(transfer, offset)

def ivf_due(transfer: Nat, offset: Nat) -> Nat:
  due_from_lmp(ivf_lmp(transfer, offset))

def ivf_first_scan(transfer: Nat, offset: Nat) -> Nat:
  Nat.add(ivf_lmp(transfer, offset), 42n)

# ---------------------------------------------------------------------------
# §5.5.5 CRL dating (integer part)
# ---------------------------------------------------------------------------
#
# gaDays from a CRL in mm is round(8.052 * sqrt(crlMm) + 23.73): a F32 formula,
# hence axiomatic here.  What §5 then computes from gaDays is integer, and that
# is what the laws below state: the due date is scan + (280 - gaDays), and the
# weeks-known mode's gaDays is weeks * 7 + days.
def crl_due(scan: Nat, ga_days: Nat) -> Nat:
  Nat.add(scan, Nat.sub(280n, ga_days))

def crl_weeks_ga(weeks: Nat, days: Nat) -> Nat:
  Nat.add(Nat.mul(weeks, 7n), days)

# ---------------------------------------------------------------------------
# §5.5.7 date lookup
# ---------------------------------------------------------------------------

def lookup_days(due: Nat, date: Nat) -> Nat:
  Nat.sub(date, Nat.sub(due, 280n))

def lookup_week(due: Nat, date: Nat) -> Nat:
  Nat.min(week_of(lookup_days(due, date)), 39n)

def lookup_day(due: Nat, date: Nat) -> Nat:
  day_of(lookup_days(due, date))

# ---------------------------------------------------------------------------
# §5.5.11 BMI (rational, no F32)
# ---------------------------------------------------------------------------
#
# bmi = kg / (m * m) = (kg * 10000) / (cm * cm): a ratio of two Nats.  The
# imperial conversions are F32 in §5 and only feed these two integers.
def bmi_num(weight_kg: Nat, height_cm: Nat) -> Nat:
  Nat.mul(weight_kg, 10000n)

def bmi_den(+height_cm: Nat) -> Nat:
  Nat.mul(height_cm, height_cm)

# ---------------------------------------------------------------------------
# §5.5.12 weight gain (rational, no F32)
# ---------------------------------------------------------------------------
#
# For week <= 13 the typical gain range is 0.5*week/13 .. 2*week/13 kg, i.e.
# the rationals week/26 .. 4*week/26.  Modelled as numerators over the shared
# denominator 26, which is the whole of the week-1..13 formula.
#
# Weeks 14..42 interpolate linearly towards the per-BMI total range,
# 0.5 + (totalLow - 0.5)*(week - 13)/27, and the status tolerance is 0.05 kg.
# Both are rational/display arithmetic over numbers whose totals come from the
# §5.5.12 band table (16 combinations); they add no new bound property, so the
# integer model below stops at the ≤13 branch that the table fixes outright.
def wg_low_num(week: Nat) -> Nat:
  week

def wg_high_num(week: Nat) -> Nat:
  Nat.mul(4n, week)

# ---------------------------------------------------------------------------
# ICS export: one event per week row 1..40, plus the due-date event.
# ---------------------------------------------------------------------------

def week_event_count(n: Nat) -> Nat:
  match n:
    case 0n:
      0n
    case 1n+p:
      1n+week_event_count(p)

def ics_events(due: Nat) -> Nat:
  1n+week_event_count(40n)

# ===========================================================================
# LAWS
# ===========================================================================

# §5.1: for today >= LMP, percent is an integer in [0, 100].
law percent_bounds:
  for days: Nat
  LE(0n, days) -> (LE(0n, percent_of(days)) & LE(percent_of(days), 100n))

# §5.1: for LMP <= today <= dueDate, daysRemaining is in [0, 280].
law remaining_bounds:
  for days: Nat
  LE(0n, days) -> LE(days, 280n) ->
    (LE(0n, days_remaining(days)) & LE(days_remaining(days), 280n))

# §5.1: for LMP <= today <= dueDate the medical week is 1..40, the display week
# is 0..39, and the day of week is 0..6.
law week_bounds:
  for days: Nat
  LE(0n, days) -> LE(days, 280n) ->
    (
      LE(1n, medical_week(days)) & LE(medical_week(days), 40n) &
      LE(0n, week_display(days)) & LE(week_display(days), 39n) &
      LE(0n, day_of(days)) & LE(day_of(days), 6n)
    )

# §5.1: the trimester index is 1, 2 or 3 and every progress value is in
# [0, 100].
law trimester_bounds:
  for days: Nat
  (
    LE(1n, trim_index(medical_week(days))) &
    LE(trim_index(medical_week(days)), 3n)
  ) & (
    LE(0n, trim_progress1(medical_week(days))) &
    LE(trim_progress1(medical_week(days)), 100n) &
    LE(0n, trim_progress2(medical_week(days))) &
    LE(trim_progress2(medical_week(days)), 100n) &
    LE(0n, trim_progress3(medical_week(days))) &
    LE(trim_progress3(medical_week(days)), 100n)
  )

# §5: lmp(dueDate) + 280 = dueDate, and dueDate(lmp) = lmp + 280.
law lmp_due_roundtrip:
  for due: Nat
  for lmp: Nat
  (LE(280n, due) -> {Nat.add(lmp_from_due(due), 280n) == due : Nat}) &
  {due_from_lmp(lmp) == Nat.add(lmp, 280n) : Nat} &
  {lmp_from_due(due_from_lmp(lmp)) == lmp : Nat}

# §5.5.3: the LMP form and the weeks-known form name the same due date, and the
# due-date-to-LMP form inverts them.
law tool_due_date_roundtrip:
  for today: Nat
  for weeks: Nat
  for days: Nat
  for lmp: Nat
  {due_weeks(today, weeks, days) ==
    due_from_lmp(lmp_weeks(today, weeks, days)) : Nat} &
  (
    {due_from_lmp(lmp) == Nat.add(lmp, 280n) : Nat} &
    {lmp_from_due(due_weeks(today, weeks, days)) ==
      lmp_weeks(today, weeks, days) : Nat}
  )

# §5.2: the nine offsets are non-decreasing with exactly one tie (133), and all
# nine ids are distinct.
law milestone_offsets_ordered:
  {ms_ok() == True{} : Bool}

# §5.3: below week 4 there is no size; week 4 and above clamps into 4..40.
law baby_size_week_bounds:
  for w: Nat
  BabyOK(w, baby_week(w))

# §5.5.11: positive integer weight and height make the rational BMI
# non-negative, and its denominator positive.  Never modelled with F32.
law bmi_nonnegative:
  for weight: Nat
  for height: Nat
  LE(1n, weight) -> LE(1n, height) ->
    (LE(0n, bmi_num(weight, height)) & LE(1n, bmi_den(height)))

# ICS: a valid due date produces exactly 41 events (40 weekly rows + the due
# date itself).
law ics_event_count:
  for due: Nat
  {ics_events(due) == 41n : Nat}

# §5.5.1: the fertile window and the most-fertile window are ordered, and the
# next period is ovulation + 14.
law ovulation_fertile_ordered:
  for lmp: Nat
  for cycle: Nat
  LE(14n, cycle) ->
    (
      LE(fertile_start(ovulation(lmp, cycle)),
        most_fertile_start(ovulation(lmp, cycle))) &
      LE(most_fertile_start(ovulation(lmp, cycle)),
        fertile_end(ovulation(lmp, cycle))) &
      {Nat.add(ovulation(lmp, cycle), 14n) == next_period(lmp, cycle) : Nat}
    )

# §5.5.2: the conception window is ordered, and the due mode inverts
# conception = dueDate - 266.
law conception_window_ordered:
  for lmp: Nat
  for cycle: Nat
  for due: Nat
  LE(fertile_start(conception(lmp, cycle)),
    conception_window_end(conception(lmp, cycle))) &
  (LE(266n, due) ->
    {Nat.add(Nat.sub(due, 266n), 266n) == due : Nat})

# §5.5.4: LMP + offset = transferDate, the first scan is 42 days after the LMP,
# and the due date is 280 days after the LMP, for every transfer offset.
law ivf_offset_correct:
  for transfer: Nat
  for offset: Nat
  LE(offset, transfer) ->
    (
      {Nat.add(ivf_lmp(transfer, offset), offset) == transfer : Nat} &
      {Nat.sub(ivf_first_scan(transfer, offset),
        ivf_lmp(transfer, offset)) == 42n : Nat} &
      {Nat.sub(ivf_due(transfer, offset),
        ivf_lmp(transfer, offset)) == 280n : Nat}
    )

# §5.5.5: the CRL due date is scan + (280 - gaDays), which stays within
# scan .. scan + 280 for every GA of at most 280 days.
law crl_due_bounds:
  for scan: Nat
  for ga: Nat
  LE(ga, 280n) ->
    (
      LE(scan, crl_due(scan, ga)) &
      LE(crl_due(scan, ga), Nat.add(scan, 280n))
    )

# §5.5.5 weeks-known mode: weeks 6..14 and days 0..6 give a GA of 42..104 days.
law crl_ga_bounds:
  for weeks: Nat
  for days: Nat
  LE(6n, weeks) -> LE(weeks, 14n) -> LE(0n, days) -> LE(days, 6n) ->
    (
      LE(42n, crl_weeks_ga(weeks, days)) &
      LE(crl_weeks_ga(weeks, days), 104n)
    )

# §5.4 / §5.5.8: every week 1..40 maps into months 1..9 and trimesters 1..3.
law weeks_to_months_bounds:
  for week: Nat
  LE(1n, week) -> LE(week, 40n) ->
    (
      (LE(1n, month_of(week)) & LE(month_of(week), 9n)) &
      (LE(1n, trimester_of(week)) & LE(trimester_of(week), 3n))
    )

# §5.5.10: the milestone dates run from the LMP to the LMP + 280.
law milestone_span_bounds:
  for lmp: Nat
  (LE(Nat.add(lmp, 0n), Nat.add(lmp, 280n)) &
    {Nat.sub(Nat.add(lmp, 280n), lmp) == 280n : Nat})

# §5.5.12: for weeks 1..13 the typical weight-gain range is ordered and
# non-negative (numerators over the shared denominator 26).
law weight_gain_band_bounds:
  for week: Nat
  LE(1n, week) -> LE(week, 13n) ->
    (
      LE(0n, wg_low_num(week)) &
      LE(wg_low_num(week), wg_high_num(week))
    )

# §5.5.7: for a lookup date between the LMP and the due date, the display week
# is 0..39 and the day of week is 0..6.
law date_lookup_bounds:
  for due: Nat
  for date: Nat
  LE(Nat.sub(due, 280n), date) -> LE(date, due) ->
    (
      LE(0n, lookup_week(due, date)) &
      LE(lookup_week(due, date), 39n) &
      LE(0n, lookup_day(due, date)) &
      LE(lookup_day(due, date), 6n)
    )

def main() -> Nat:
  ics_events(0n)
