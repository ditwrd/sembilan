package domain

import "math"

// Trimester describes the current trimester and its progress.
type Trimester struct {
	Index      int     `json:"index"`
	Label      string  `json:"label"`
	ShortLabel string  `json:"shortLabel"`
	Progress   float64 `json:"progress"`
}

// Milestone is one pregnancy milestone with its date and week context.
type Milestone struct {
	ID           string `json:"id"`
	Label        string `json:"label"`
	Date         Date   `json:"date"`
	DaysFromAsOf int    `json:"daysFromAsOf"`
	IsPast       bool   `json:"isPast"`
	Week         int    `json:"week"`
}

// Progress is the full progress snapshot for a due date and a civil day.
type Progress struct {
	WeekDisplay       int        `json:"weekDisplay"`
	Day               int        `json:"day"`
	MedicalWeek       int        `json:"medicalWeek"`
	Trimester         Trimester  `json:"trimester"`
	TrimesterProgress float64    `json:"trimesterProgress"`
	Percent           int        `json:"percent"`
	DaysElapsed       int        `json:"daysElapsed"`
	DaysRemaining     int        `json:"daysRemaining"`
	WeeksLeft         int        `json:"weeksLeft"`
	DueDate           Date       `json:"dueDate"`
	LMP               Date       `json:"lmp"`
	PastDue           bool       `json:"pastDue"`
	BeforeStart       bool       `json:"beforeStart"`
	BabySize          *BabySize  `json:"babySize"`
	NextMilestone     *Milestone `json:"nextMilestone"`
}

// TimelineWeek is one row of the 40-week ruler.
type TimelineWeek struct {
	MedicalWeek int         `json:"medicalWeek"`
	Start       Date        `json:"start"`
	End         Date        `json:"end"`
	Trimester   int         `json:"trimester"`
	Current     bool        `json:"current"`
	BabySize    *BabySize   `json:"babySize"`
	Milestones  []Milestone `json:"milestones"`
}

// TimelineCurrent is the clamped current-week marker.
type TimelineCurrent struct {
	MedicalWeek int `json:"medicalWeek"`
	WeekDisplay int `json:"weekDisplay"`
}

// Timeline is the full week-by-week view.
type Timeline struct {
	Weeks      []TimelineWeek   `json:"weeks"`
	Milestones []Milestone      `json:"milestones"`
	Current    *TimelineCurrent `json:"current"`
}

// LMPFromDueDate returns the last menstrual period date implied by a due date.
func LMPFromDueDate(due Date) Date {
	return due.AddDays(-280)
}

// DueDateFromLMP returns the due date implied by a last menstrual period date.
func DueDateFromLMP(lmp Date) Date {
	return lmp.AddDays(280)
}

// floorDiv divides a by b, rounding toward negative infinity.
func floorDiv(a, b int) int {
	q := a / b
	if a%b != 0 && (a < 0) != (b < 0) {
		q--
	}
	return q
}

// positiveMod returns a mod b in [0, b).
func positiveMod(a, b int) int {
	r := a % b
	if r < 0 {
		r += b
	}
	return r
}

func clampInt(v, lo, hi int) int {
	if v < lo {
		return lo
	}
	if v > hi {
		return hi
	}
	return v
}

// round1 rounds to one decimal place.
func round1(v float64) float64 {
	return math.Round(v*10) / 10
}

// trimesterFor computes the trimester object for a medical week.
func trimesterFor(medicalWeek int) Trimester {
	index := 1
	startWeek := 1
	spanWeeks := 13
	switch {
	case medicalWeek > 27:
		index, startWeek, spanWeeks = 3, 28, 13
	case medicalWeek > 13:
		index, startWeek, spanWeeks = 2, 14, 14
	}

	label := "First trimester"
	short := "T1"
	switch index {
	case 2:
		label, short = "Second trimester", "T2"
	case 3:
		label, short = "Third trimester", "T3"
	}

	progress := float64(medicalWeek-startWeek) / float64(spanWeeks) * 100
	if progress < 0 {
		progress = 0
	}
	if progress > 100 {
		progress = 100
	}

	return Trimester{
		Index:      index,
		Label:      label,
		ShortLabel: short,
		Progress:   round1(progress),
	}
}

// trimesterIndex returns the trimester number for a medical week.
func trimesterIndex(week int) int {
	switch {
	case week <= 13:
		return 1
	case week <= 27:
		return 2
	default:
		return 3
	}
}

// BabySizeForWeek returns the comparison for a medical week. It is nil below
// week 4 and clamps weeks above 40 down to week 40.
func BabySizeForWeek(week int) *BabySize {
	if week < 4 {
		return nil
	}
	size, ok := babySizes[clampInt(week, 4, 40)]
	if !ok {
		return nil
	}
	return &size
}

// MilestonesForDueDate returns the nine milestones anchored on a due date.
func MilestonesForDueDate(dueDate Date) []Milestone {
	lmp := LMPFromDueDate(dueDate)
	// milestoneSpecs is already ordered by offset, with halfway before
	// anomaly-scan, so no sort is required.
	out := make([]Milestone, 0, len(milestoneSpecs))
	for _, spec := range milestoneSpecs {
		out = append(out, Milestone{
			ID:    spec.ID,
			Label: spec.Label,
			Date:  lmp.AddDays(spec.Offset),
			Week:  min(floorDiv(spec.Offset, 7), 39),
		})
	}
	return out
}

// MilestonesAt returns the milestones with their relation to today.
func MilestonesAt(dueDate Date, today Date) []Milestone {
	milestones := MilestonesForDueDate(dueDate)
	for i := range milestones {
		days := milestones[i].Date.DaysBetween(today)
		milestones[i].DaysFromAsOf = days
		milestones[i].IsPast = days < 0
	}
	return milestones
}

// ComputeProgress returns the progress snapshot for a due date and today.
func ComputeProgress(dueDate, today Date) Progress {
	lmp := LMPFromDueDate(dueDate)
	d := today.DaysBetween(lmp)

	weekDisplay := min(floorDiv(d, 7), 39)
	medicalWeek := weekDisplay + 1
	trimester := trimesterFor(medicalWeek)

	percent := int(math.Round(float64(d) / 280 * 100))
	if percent > 100 {
		percent = 100
	}
	if percent < 0 {
		percent = 0
	}

	daysRemaining := clampInt(280-d, 0, 280)
	weeksLeft := (daysRemaining + 6) / 7

	var babySize *BabySize
	if medicalWeek >= 4 {
		babySize = BabySizeForWeek(medicalWeek)
	}

	var nextMilestone *Milestone
	for _, milestone := range MilestonesAt(dueDate, today) {
		if milestone.DaysFromAsOf >= 0 {
			m := milestone
			nextMilestone = &m
			break
		}
	}

	return Progress{
		WeekDisplay:       weekDisplay,
		Day:               positiveMod(d, 7),
		MedicalWeek:       medicalWeek,
		Trimester:         trimester,
		TrimesterProgress: trimester.Progress,
		Percent:           percent,
		DaysElapsed:       d,
		DaysRemaining:     daysRemaining,
		WeeksLeft:         weeksLeft,
		DueDate:           dueDate,
		LMP:               lmp,
		PastDue:           d > 280,
		BeforeStart:       d < 0,
		BabySize:          babySize,
		NextMilestone:     nextMilestone,
	}
}

// BuildTimeline returns the 40 weekly rows, all milestones, and the current
// marker. The current marker is nil before the pregnancy starts or past due.
func BuildTimeline(dueDate, today Date) Timeline {
	lmp := LMPFromDueDate(dueDate)
	progress := ComputeProgress(dueDate, today)
	milestones := MilestonesAt(dueDate, today)

	weeks := make([]TimelineWeek, 0, 40)
	for week := 1; week <= 40; week++ {
		start := lmp.AddDays(firstDayOfMedicalWeek(week))
		end := start.AddDays(6)
		row := TimelineWeek{
			MedicalWeek: week,
			Start:       start,
			End:         end,
			Trimester:   trimesterIndex(week),
			Current:     !progress.BeforeStart && !progress.PastDue && progress.MedicalWeek == week,
			BabySize:    BabySizeForWeek(week),
			Milestones:  []Milestone{},
		}
		for _, milestone := range milestones {
			offset := milestone.Date.DaysBetween(lmp)
			milestoneWeek := floorDiv(offset, 7) + 1
			if milestoneWeek == week {
				row.Milestones = append(row.Milestones, milestone)
			}
		}
		weeks = append(weeks, row)
	}

	var current *TimelineCurrent
	if !progress.BeforeStart && !progress.PastDue {
		current = &TimelineCurrent{
			MedicalWeek: progress.MedicalWeek,
			WeekDisplay: progress.WeekDisplay,
		}
	}

	return Timeline{
		Weeks:      weeks,
		Milestones: milestones,
		Current:    current,
	}
}

// MonthForWeek maps a medical week to its month and trimester.
func MonthForWeek(week int) (month int, trimester int, ok bool) {
	for _, r := range monthRanges {
		if week >= r.FirstWeek && week <= r.LastWeek {
			return r.Month, r.Trimester, true
		}
	}
	return 0, 0, false
}
