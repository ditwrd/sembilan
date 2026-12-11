# PROOF.bend -- total proofs for every law in LAWS.bend, plus the arithmetic
# lemmas they need.  Nothing here is admitted: no `@unsafe`, no witnesses, no
# holes.  Every law def below is total, or a function of its `for` variables.
#
# Divide and conquer: the model is cut into independent per-law calculations,
# and every law's components (index, week, day, progress, ...) are proved
# separately.  The proofs share only the small Nat lemma library above; none of
# them is a monolithic argument about the whole snapshot.  `bend PROOF.bend`
# checks all 19 laws and reports ALL PROOFS CHECK.

import Base
import ./LAWS.bend as L

# ===========================================================================
# Arithmetic lemmas over Nat
# ===========================================================================

# LE(a, a)
def le_refl(a: Nat) -> L.LE(a, a):
  match a:
    case 0n:
      Unit{}
    case 1n++p:
      le_refl(p)

# LE(a, 1 + a)
def le_succ(a: Nat) -> L.LE(a, 1n+a):
  match a:
    case 0n:
      Unit{}
    case 1n++p:
      le_succ(p)

# {a == b} -> {1 + a == 1 + b}
def succ_nat(x: Nat) -> Nat:
  1n+x

def succ_cong(a: Nat, b: Nat) -> ({a == b : Nat} -> {1n+a == 1n+b : Nat}):
  e => Equal.cong(Nat, Nat, succ_nat, a, b, e)

# LE(a, b) -> LE(b, c) -> LE(a, c)
def le_trans(a: Nat, b: Nat, c: Nat, h1: L.LE(a, b), h2: L.LE(b, c)) -> L.LE(a, c):
  match a:
    case 0n:
      Unit{}
    case 1n++ap:
      match b:
        case 0n:
          match h1:
        case 1n++bp:
          match c:
            case 0n:
              match h2:
            case 1n++cp:
              le_trans(ap, bp, cp, h1, h2)

# LE(min a b, b)
def min_le_r(a: Nat, b: Nat) -> L.LE(Nat.min(a, b), b):
  match a b:
    case 0n _:
      Unit{}
    case 1n++ap 0n:
      Unit{}
    case 1n++ap 1n++bp:
      min_le_r(ap, bp)

# LE(min a b, a)
def min_le_l(a: Nat, b: Nat) -> L.LE(Nat.min(a, b), a):
  match a b:
    case 0n _:
      Unit{}
    case 1n++ap 0n:
      Unit{}
    case 1n++ap 1n++bp:
      min_le_l(ap, bp)

# LE(c, a) -> LE(c, b) -> LE(c, min a b)
def le_min(a: Nat, b: Nat, c: Nat, h1: L.LE(c, a), h2: L.LE(c, b)) -> L.LE(c, Nat.min(a, b)):
  match a:
    case 0n:
      match c:
        case 0n:
          Unit{}
        case 1n++cp:
          match h1:
    case 1n++ap:
      match b:
        case 0n:
          match c:
            case 0n:
              Unit{}
            case 1n++cp:
              match h2:
        case 1n++bp:
          match c:
            case 0n:
              Unit{}
            case 1n++cp:
              le_min(ap, bp, cp, h1, h2)

# LE(b, max a b)
def max_ge_r(a: Nat, b: Nat) -> L.LE(b, Nat.max(a, b)):
  match a b:
    case 0n _:
      le_refl(b)
    case 1n++ap 0n:
      Unit{}
    case 1n++ap 1n++bp:
      max_ge_r(ap, bp)

# LE(a, max a b)
def max_ge_l(a: Nat, b: Nat) -> L.LE(a, Nat.max(a, b)):
  match a b:
    case 0n _:
      Unit{}
    case 1n++ap 0n:
      le_refl(1n+ap)
    case 1n++ap 1n++bp:
      max_ge_l(ap, bp)

# LE(a - b, a)
def sub_le_self(a: Nat, b: Nat) -> L.LE(Nat.sub(a, b), a):
  match a:
    case 0n:
      Unit{}
    case 1n++ap:
      match b:
        case 0n:
          le_refl(1n+ap)
        case 1n++bp:
          le_trans(Nat.sub(ap, bp), ap, 1n+ap, sub_le_self(ap, bp), le_succ(ap))

# {a - 0 == a}
def sub_zero_r(a: Nat) -> {Nat.sub(a, 0n) == a : Nat}:
  match a:
    case 0n:
      {==}
    case 1n++p:
      {==}

# LE(a - b, a - c) for LE(c, b): a larger subtrahend leaves less.
def sub_mono(a: Nat, b: Nat, c: Nat, h: L.LE(b, c)) -> L.LE(Nat.sub(a, c), Nat.sub(a, b)):
  match a:
    case 0n:
      Unit{}
    case 1n++ap:
      match b:
        case 0n:
          sub_le_self(1n+ap, c)
        case 1n++bp:
          match c:
            case 0n:
              match h:
            case 1n++cp:
              sub_mono(ap, bp, cp, h)

# {(a + 0) == a}
def add_zero_r(a: Nat) -> {Nat.add(a, 0n) == a : Nat}:
  match a:
    case 0n:
      {==}
    case 1n++ap:
      succ_cong(Nat.add(ap, 0n), ap, add_zero_r(ap))

# {(a + (1 + b)) == 1 + (a + b)}
def add_succ_r(a: Nat, +b: Nat) -> {Nat.add(a, 1n+b) == 1n+Nat.add(a, b) : Nat}:
  match a:
    case 0n:
      {==}
    case 1n++ap:
      succ_cong(Nat.add(ap, 1n+b), 1n+Nat.add(ap, b), add_succ_r(ap, b))

# {((1 + a) + b) == (a + (1 + b))}
def add_succ_shift(a: Nat, +b: Nat) -> {Nat.add(1n+a, b) == Nat.add(a, 1n+b) : Nat}:
  Equal.sym(Nat, Nat.add(a, 1n+b), Nat.add(1n+a, b), add_succ_r(a, b))

# {((a + b) + c) == (a + (b + c))}
def add_assoc(a: Nat, +b: Nat, +c: Nat) -> {Nat.add(Nat.add(a, b), c) == Nat.add(a, Nat.add(b, c)) : Nat}:
  match a:
    case 0n:
      {==}
    case 1n++ap:
      succ_cong(Nat.add(Nat.add(ap, b), c), Nat.add(ap, Nat.add(b, c)), add_assoc(ap, b, c))

# {(a + b) == (b + a)}
def add_comm(a: Nat, +b: Nat) -> {Nat.add(a, b) == Nat.add(b, a) : Nat}:
  match a:
    case 0n:
      Equal.sym(Nat, Nat.add(b, 0n), b, add_zero_r(b))
    case 1n++ap:
      %add_succ_shift(b, ap) :
        {Nat.add(1n+ap, b) == _ : Nat}
      succ_cong(Nat.add(ap, b), Nat.add(b, ap), add_comm(ap, b))

# {a - a == 0}
def sub_self(a: Nat) -> {Nat.sub(a, a) == 0n : Nat}:
  match a:
    case 0n:
      {==}
    case 1n++ap:
      sub_self(ap)

# LE(b, a) -> {(a - b) + b == a}
def add_sub_cancel(a: Nat, b: Nat, h: L.LE(b, a)) -> {Nat.add(Nat.sub(a, b), b) == a : Nat}:
  match a:
    case 0n:
      match b:
        case 0n:
          {==}
        case 1n++bp:
          match h:
    case 1n++ap:
      match b:
        case 0n:
          succ_cong(Nat.add(ap, 0n), ap, add_zero_r(ap))
        case 1n++bp:
          %Equal.sym(Nat, Nat.add(Nat.sub(ap, bp), 1n+bp),
             1n+Nat.add(Nat.sub(ap, bp), bp),
             add_succ_r(Nat.sub(ap, bp), bp)) :
            {_ == 1n+ap : Nat}
          succ_cong(Nat.add(Nat.sub(ap, bp), bp), ap, add_sub_cancel(ap, bp, h))

# {(a + b) - b == a}: the subtrahend is the first addend, so it recovers x.
def sub_add_comm(a: Nat, +b: Nat) -> {Nat.sub(Nat.add(b, a), b) == a : Nat}:
  match b:
    case 0n:
      sub_zero_r(a)
    case 1n++bp:
      sub_add_comm(a, bp)

# {(a + b) - b == a}
def sub_add_cancel(+a: Nat, +b: Nat) -> {Nat.sub(Nat.add(a, b), b) == a : Nat}:
  %Equal.sym(Nat, Nat.add(a, b), Nat.add(b, a), add_comm(a, b)) :
    {Nat.sub(_, b) == a : Nat}
  sub_add_comm(a, b)

# {(a + b) - a == b}
def sub_add_cancel_l(a: Nat, b: Nat) -> {Nat.sub(Nat.add(a, b), a) == b : Nat}:
  sub_add_comm(b, a)

# LE(a, b + a)
def le_add_l(a: Nat, +b: Nat) -> L.LE(a, Nat.add(b, a)):
  match a:
    case 0n:
      Unit{}
    case 1n++ap:
      %add_succ_shift(b, ap) : L.LE(1n+ap, _)
      le_add_l(ap, b)

# LE(a, b) -> LE(a + c, b + c)
def add_le_l(a: Nat, b: Nat, c: Nat, h: L.LE(a, b)) -> L.LE(Nat.add(a, c), Nat.add(b, c)):
  match a:
    case 0n:
      le_add_l(c, b)
    case 1n++ap:
      match b:
        case 0n:
          match h:
        case 1n++bp:
          add_le_l(ap, bp, c, h)

# LE(b, c) -> LE(a + b, a + c)
def add_le_r(a: Nat, b: Nat, c: Nat, h: L.LE(b, c)) -> L.LE(Nat.add(a, b), Nat.add(a, c)):
  match a:
    case 0n:
      h
    case 1n++ap:
      add_le_r(ap, b, c, h)

# LE(a, b) -> LE(a + 0, a + b)
def le_add_zero_l(a: Nat, b: Nat) -> L.LE(Nat.add(a, 0n), Nat.add(a, b)):
  match a:
    case 0n:
      Unit{}
    case 1n++ap:
      le_add_zero_l(ap, b)

# LE(a, a + b)
def le_add_r(a: Nat, b: Nat) -> L.LE(a, Nat.add(a, b)):
  match a:
    case 0n:
      Unit{}
    case 1n++ap:
      le_add_r(ap, b)

# LE(x, n) -> LE(y, n) -> LE(pick b x y, n)
def pick_le(b: Bool, x: Nat, y: Nat, n: Nat, hx: L.LE(x, n), hy: L.LE(y, n)) -> L.LE(Bool.pick(Nat, b, x, y), n):
  match b:
    case False{}:
      hy
    case True{}:
      hx

# LE(a, b) -> LE(a * 7, b * 7)
def mul_le_7(a: Nat, b: Nat, h: L.LE(a, b)) -> L.LE(Nat.mul(a, 7n), Nat.mul(b, 7n)):
  match a:
    case 0n:
      Unit{}
    case 1n++ap:
      match b:
        case 0n:
          match h:
        case 1n++bp:
          add_le_r(7n, Nat.mul(ap, 7n), Nat.mul(bp, 7n), mul_le_7(ap, bp, h))

# count_lt never exceeds the length of the table.
def count_lt_le(l: +List<Nat>, +n: Nat) -> L.LE(L.count_lt(n, l), L.nlen(l)):
  match l:
    case Nil{}:
      Unit{}
    case Con{+h, +t}:
      pick_le(
        Nat.is_lt(h, n),
        1n+L.count_lt(n, t),
        L.count_lt(n, t),
        1n+L.nlen(t),
        count_lt_le(t, n),
        le_trans(L.count_lt(n, t), L.nlen(t), 1n+L.nlen(t),
          count_lt_le(t, n), le_succ(L.nlen(t)))
      )

# ===========================================================================
# §5.1 progress snapshot
# ===========================================================================

def L.percent_bounds(days):
  +d : Nat = days
  h => (Unit{}, min_le_r(L.percent_raw(d), 100n))

def L.remaining_bounds(days):
  h0 => h1 => (
    Unit{},
    min_le_r(Nat.max(Nat.sub(280n, days), 0n), 280n)
  )

# Every walk of d days leaves a residue in 0..6.
def day_go_le6(days: Nat, q: Nat, r: L.R7) -> L.LE(L.r7_val(L.snd_nr(L.wd_go(days, q, r))), 6n):
  match days:
    case 0n:
      match r:
        case L.R0{}:
          Unit{}
        case L.R1{}:
          Unit{}
        case L.R2{}:
          Unit{}
        case L.R3{}:
          Unit{}
        case L.R4{}:
          Unit{}
        case L.R5{}:
          Unit{}
        case L.R6{}:
          Unit{}
    case 1n++p:
      match r:
        case L.R0{}:
          day_go_le6(p, q, L.R1{})
        case L.R1{}:
          day_go_le6(p, q, L.R2{})
        case L.R2{}:
          day_go_le6(p, q, L.R3{})
        case L.R3{}:
          day_go_le6(p, q, L.R4{})
        case L.R4{}:
          day_go_le6(p, q, L.R5{})
        case L.R5{}:
          day_go_le6(p, q, L.R6{})
        case L.R6{}:
          day_go_le6(p, 1n+q, L.R0{})

def day_of_le6(days: Nat) -> L.LE(L.day_of(days), 6n):
  day_go_le6(days, 0n, L.R0{})

def L.week_bounds(days):
  +d : Nat = days
  h0 => h1 => (
    Unit{},
    min_le_r(L.week_of(d), 39n),
    Unit{},
    min_le_r(L.week_of(d), 39n),
    Unit{},
    day_of_le6(d)
  )

# The trimester counter stays in 1..3.
def tri_le3(n: Nat, a: Nat, b: Nat, tri: Nat, h: L.LE(tri, 3n)) -> L.LE(L.tri_go(n, a, b, tri), 3n):
  match n:
    case 0n:
      h
    case 1n++np:
      match a:
        case 0n:
          match b:
            case 0n:
              tri_le3(np, 0n, 0n, 3n, Unit{})
            case 1n++bp:
              tri_le3(np, 0n, bp, 2n, Unit{})
        case 1n++ap:
          tri_le3(np, ap, b, tri, h)

# The trimester counter stays in 1..3.
def tri_ge1(n: Nat, a: Nat, b: Nat, tri: Nat, h: L.LE(1n, tri)) -> L.LE(1n, L.tri_go(n, a, b, tri)):
  match n:
    case 0n:
      h
    case 1n++np:
      match a:
        case 0n:
          match b:
            case 0n:
              tri_ge1(np, 0n, 0n, 3n, Unit{})
            case 1n++bp:
              tri_ge1(np, 0n, bp, 2n, Unit{})
        case 1n++ap:
          tri_ge1(np, ap, b, tri, h)

def L.trimester_bounds(days):
  +d : Nat = days
  +mw : Nat = L.medical_week(d)
  (
    (
      tri_ge1(Nat.sub(mw, 1n), 12n, 14n, 1n, Unit{}),
      tri_le3(Nat.sub(mw, 1n), 12n, 14n, 1n, Unit{})
    ),
    (
      Unit{},
      min_le_r(Nat.div(Nat.mul(Nat.sub(mw, 1n), 100n), 13n), 100n),
      Unit{},
      min_le_r(Nat.div(Nat.mul(Nat.sub(mw, 14n), 100n), 14n), 100n),
      Unit{},
      min_le_r(Nat.div(Nat.mul(Nat.sub(mw, 28n), 100n), 13n), 100n)
    )
  )

# ===========================================================================
# §5 dates
# ===========================================================================

def L.lmp_due_roundtrip(due, lmp):
  +dp : Nat = lmp
  (
    h => add_sub_cancel(due, 280n, h),
    {==},
    %Equal.sym(Nat, Nat.add(dp, 280n), Nat.add(280n, dp), add_comm(dp, 280n)) :
      {Nat.sub(_, 280n) == dp : Nat}
    sub_add_comm(dp, 280n)
  )

def L.tool_due_date_roundtrip(today, weeks, days, lmp):
  +lw : Nat = L.lmp_weeks(today, weeks, days)
  +lp : Nat = lmp
  (
    {==},
    (
      {==},
      %Equal.sym(Nat, Nat.add(lw, 280n), Nat.add(280n, lw), add_comm(lw, 280n)) :
        {Nat.sub(_, 280n) == lw : Nat}
      sub_add_comm(lw, 280n)
    )
  )

# ===========================================================================
# §5.2 milestones, §5.3 baby size
# ===========================================================================

def L.milestone_offsets_ordered():
  {==}

def L.baby_size_week_bounds(w):
  match w:
    case 0n:
      Unit{}
    case 1n+0n:
      Unit{}
    case 1n+1n+0n:
      Unit{}
    case 1n+1n+1n+0n:
      Unit{}
    case 1n+1n+1n+1n++p:
      +aw : Nat = (1n+1n+1n+1n+p : Nat)
      (
        le_min(Nat.max(aw, 4n), 40n, 4n, max_ge_r(aw, 4n), Unit{}),
        min_le_r(Nat.max(aw, 4n), 40n)
      )

# ===========================================================================
# §5.5.11 BMI (rational)
# ===========================================================================

# A positive height has a positive square.
def bmi_den_pos(height: Nat, hh: L.LE(1n, height)) -> L.LE(1n, L.bmi_den(height)):
  match height:
    case 0n:
      match hh:
    case 1n++hp:
      Unit{}

def L.bmi_nonnegative(weight, height):
  hw => hh => (
    Unit{},
    bmi_den_pos(height, hh)
  )

# ===========================================================================
# ICS export
# ===========================================================================

def L.ics_event_count(due):
  {==}

# ===========================================================================
# §5.5.1 ovulation, §5.5.2 conception
# ===========================================================================

# add(add(lmp, cycle - k), k) == add(lmp, cycle)
def add_assoc_sub(+lmp: Nat, +cycle: Nat, +k: Nat, h: L.LE(k, cycle)) -> {
    Nat.add(Nat.add(lmp, Nat.sub(cycle, k)), k) == Nat.add(lmp, cycle) : Nat}:
  Equal.trans(
    Nat,
    Nat.add(Nat.add(lmp, Nat.sub(cycle, k)), k),
    Nat.add(lmp, Nat.add(Nat.sub(cycle, k), k)),
    Nat.add(lmp, cycle),
    add_assoc(lmp, Nat.sub(cycle, k), k),
    Equal.cong(
      Nat,
      Nat,
      (y => Nat.add(lmp, y)),
      Nat.add(Nat.sub(cycle, k), k),
      cycle,
      add_sub_cancel(cycle, k, h)
    )
  )

def L.ovulation_fertile_ordered(lmp, cycle):
  +lp : Nat = lmp
  +cy : Nat = cycle
  +ov : Nat = L.ovulation(lp, cy)
  h => (
    sub_mono(ov, 2n, 5n, Unit{}),
    sub_le_self(ov, 2n),
    add_assoc_sub(lp, cy, 14n, h)
  )

def L.conception_window_ordered(lmp, cycle, due):
  +lp : Nat = lmp
  +cy : Nat = cycle
  +cc : Nat = L.conception(lp, cy)
  (
    le_trans(
      L.fertile_start(cc),
      cc,
      L.conception_window_end(cc),
      sub_le_self(cc, 5n),
      le_succ(cc)
    ),
    h => add_sub_cancel(due, 266n, h)
  )

# ===========================================================================
# §5.5.4 IVF
# ===========================================================================

def L.ivf_offset_correct(transfer, offset):
  +tr : Nat = transfer
  +of : Nat = offset
  +lm : Nat = L.ivf_lmp(tr, of)
  h => (
    add_sub_cancel(tr, of, h),
    sub_add_cancel_l(lm, 42n),
    sub_add_comm(280n, lm)
  )

# ===========================================================================
# §5.5.5 CRL dating (integer part)
# ===========================================================================

def L.crl_due_bounds(scan, ga):
  +sc : Nat = scan
  +g : Nat = ga
  h => (
    le_add_r(sc, Nat.sub(280n, g)),
    add_le_r(sc, Nat.sub(280n, g), 280n, sub_le_self(280n, g))
  )

def L.crl_ga_bounds(weeks, days):
  +wk : Nat = weeks
  +dy : Nat = days
  hw6 => hw14 => hd0 => hd6 => (
    le_trans(42n, Nat.mul(wk, 7n), Nat.add(Nat.mul(wk, 7n), dy),
      mul_le_7(6n, wk, hw6),
      le_add_r(Nat.mul(wk, 7n), dy)),
    le_trans(Nat.add(Nat.mul(wk, 7n), dy),
      Nat.add(Nat.mul(14n, 7n), dy),
      Nat.add(Nat.mul(14n, 7n), 6n),
      add_le_l(Nat.mul(wk, 7n), Nat.mul(14n, 7n), dy,
        mul_le_7(wk, 14n, hw14)),
      add_le_r(Nat.mul(14n, 7n), dy, 6n, hd6))
  )

# ===========================================================================
# §5.4 weeks to months, §5.5.7 date lookup
# ===========================================================================

def L.weeks_to_months_bounds(week):
  +wk : Nat = week
  h1 => h40 => (
    (
      Unit{},
      count_lt_le([4n, 8n, 13n, 17n, 22n, 27n, 31n, 35n], wk)
    ),
    (
      Unit{},
      count_lt_le([13n, 27n], wk)
    )
  )

def L.date_lookup_bounds(due, date):
  +du : Nat = due
  +dt : Nat = date
  +dd : Nat = L.lookup_days(du, dt)
  h1 => h2 => (
    Unit{},
    min_le_r(L.week_of(dd), 39n),
    Unit{},
    day_of_le6(dd)
  )

# ===========================================================================
# §5.5.10 milestones, §5.5.12 weight gain
# ===========================================================================

def L.milestone_span_bounds(lmp):
  +lp : Nat = lmp
  (
    le_add_zero_l(lp, 280n),
    sub_add_comm(280n, lp)
  )

def L.weight_gain_band_bounds(week):
  +wk : Nat = week
  h1 => h13 => (
    Unit{},
    le_add_r(wk, Nat.mul(3n, wk))
  )
