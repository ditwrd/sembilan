package domain

import "testing"

func TestLMPAndDueDate(t *testing.T) {
	t.Parallel()
	lmp := mustDate(t, "2026-01-01")
	if got := DueDateFromLMP(lmp).String(); got != "2026-10-08" {
		t.Fatalf("DueDateFromLMP = %s, want 2026-10-08", got)
	}
	if got := LMPFromDueDate(mustDate(t, "2026-10-08")).String(); got != "2026-01-01" {
		t.Fatalf("LMPFromDueDate = %s, want 2026-01-01", got)
	}
}

func TestComputeProgressVector(t *testing.T) {
	t.Parallel()
	due := mustDate(t, "2026-10-08")
	today := mustDate(t, "2026-06-01")

	got := ComputeProgress(due, today)

	if got.DaysElapsed != 151 {
		t.Errorf("DaysElapsed = %d, want 151", got.DaysElapsed)
	}
	if got.WeekDisplay != 21 {
		t.Errorf("WeekDisplay = %d, want 21", got.WeekDisplay)
	}
	if got.Day != 4 {
		t.Errorf("Day = %d, want 4", got.Day)
	}
	if got.MedicalWeek != 22 {
		t.Errorf("MedicalWeek = %d, want 22", got.MedicalWeek)
	}
	if got.Trimester.Index != 2 {
		t.Errorf("Trimester.Index = %d, want 2", got.Trimester.Index)
	}
	if got.TrimesterProgress != 57.1 {
		t.Errorf("TrimesterProgress = %v, want 57.1", got.TrimesterProgress)
	}
	if got.Percent != 54 {
		t.Errorf("Percent = %d, want 54", got.Percent)
	}
	if got.DaysRemaining != 129 {
		t.Errorf("DaysRemaining = %d, want 129", got.DaysRemaining)
	}
	if got.WeeksLeft != 19 {
		t.Errorf("WeeksLeft = %d, want 19", got.WeeksLeft)
	}
	if got.PastDue || got.BeforeStart {
		t.Errorf("PastDue/BeforeStart = %v/%v, want false/false", got.PastDue, got.BeforeStart)
	}
	if got.LMP.String() != "2026-01-01" {
		t.Errorf("LMP = %s, want 2026-01-01", got.LMP)
	}
	if got.DueDate.String() != "2026-10-08" {
		t.Errorf("DueDate = %s, want 2026-10-08", got.DueDate)
	}
	if got.BabySize == nil || got.BabySize.Week != 22 || got.BabySize.Label != "Papaya" || got.BabySize.Size != "28cm" {
		t.Errorf("BabySize = %+v, want week 22 Papaya 28cm", got.BabySize)
	}
	if got.NextMilestone == nil {
		t.Fatal("NextMilestone is nil, want start-t3")
	}
	if got.NextMilestone.ID != "start-t3" || got.NextMilestone.Date.String() != "2026-07-09" ||
		got.NextMilestone.DaysFromAsOf != 38 || got.NextMilestone.IsPast {
		t.Errorf("NextMilestone = %+v, want start-t3 2026-07-09 +38 not past", got.NextMilestone)
	}
}

func TestComputeProgressEdges(t *testing.T) {
	t.Parallel()
	tests := []struct {
		name              string
		due               string
		today             string
		wantWeekDisplay   int
		wantMedicalWeek   int
		wantDay           int
		wantPercent       int
		wantDaysRemaining int
		wantWeeksLeft     int
		wantPastDue       bool
		wantBeforeStart   bool
		wantBabyNil       bool
	}{
		{
			name: "pregnancy start day", due: "2026-10-08", today: "2026-01-01",
			wantWeekDisplay: 0, wantMedicalWeek: 1, wantDay: 0, wantPercent: 0,
			wantDaysRemaining: 280, wantWeeksLeft: 40, wantBabyNil: true,
		},
		{
			name: "due date itself keeps display week 39", due: "2026-10-08", today: "2026-10-08",
			wantWeekDisplay: 39, wantMedicalWeek: 40, wantDay: 0, wantPercent: 100,
			wantDaysRemaining: 0, wantWeeksLeft: 0,
		},
		{
			name: "past due clamps", due: "2026-10-08", today: "2026-11-07",
			wantWeekDisplay: 39, wantMedicalWeek: 40, wantDay: 2, wantPercent: 100,
			wantDaysRemaining: 0, wantWeeksLeft: 0, wantPastDue: true,
		},
		{
			name: "before start", due: "2026-10-08", today: "2025-12-01",
			wantWeekDisplay: -5, wantMedicalWeek: -4, wantDay: 4, wantPercent: 0,
			wantDaysRemaining: 280, wantWeeksLeft: 40, wantBeforeStart: true, wantBabyNil: true,
		},
	}
	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			got := ComputeProgress(mustDate(t, tt.due), mustDate(t, tt.today))
			if got.WeekDisplay != tt.wantWeekDisplay || got.MedicalWeek != tt.wantMedicalWeek || got.Day != tt.wantDay {
				t.Fatalf("week/day = %d/%d/%d, want %d/%d/%d",
					got.WeekDisplay, got.MedicalWeek, got.Day, tt.wantWeekDisplay, tt.wantMedicalWeek, tt.wantDay)
			}
			if got.Percent != tt.wantPercent || got.DaysRemaining != tt.wantDaysRemaining || got.WeeksLeft != tt.wantWeeksLeft {
				t.Fatalf("percent/remaining/left = %d/%d/%d, want %d/%d/%d",
					got.Percent, got.DaysRemaining, got.WeeksLeft, tt.wantPercent, tt.wantDaysRemaining, tt.wantWeeksLeft)
			}
			if got.PastDue != tt.wantPastDue || got.BeforeStart != tt.wantBeforeStart {
				t.Fatalf("PastDue/BeforeStart = %v/%v, want %v/%v", got.PastDue, got.BeforeStart, tt.wantPastDue, tt.wantBeforeStart)
			}
			if tt.wantBabyNil && got.BabySize != nil {
				t.Fatalf("BabySize = %+v, want nil", got.BabySize)
			}
		})
	}
}

func TestMilestonesForDueDate(t *testing.T) {
	t.Parallel()
	due := mustDate(t, "2026-10-08")
	milestones := MilestonesForDueDate(due)

	if len(milestones) != 9 {
		t.Fatalf("len(milestones) = %d, want 9", len(milestones))
	}

	seen := map[string]bool{}
	lastOffset := -1
	for _, m := range milestones {
		if seen[m.ID] {
			t.Fatalf("duplicate milestone id %q", m.ID)
		}
		seen[m.ID] = true

		offset := m.Date.DaysBetween(mustDate(t, "2026-01-01"))
		if offset < lastOffset {
			t.Fatalf("milestones not sorted: %q at offset %d after %d", m.ID, offset, lastOffset)
		}
		lastOffset = offset
	}

	if milestones[3].ID != "halfway" || milestones[4].ID != "anomaly-scan" {
		t.Fatalf("week-20 tie order = %q,%q, want halfway,anomaly-scan", milestones[3].ID, milestones[4].ID)
	}
	if milestones[3].Date.String() != "2026-05-14" || milestones[4].Date.String() != "2026-05-14" {
		t.Fatalf("tie dates = %s,%s, want 2026-05-14 twice", milestones[3].Date, milestones[4].Date)
	}
	if milestones[8].ID != "due-date" || milestones[8].Date.String() != "2026-10-08" {
		t.Fatalf("last milestone = %+v, want due-date 2026-10-08", milestones[8])
	}
}

func TestMilestonesAt(t *testing.T) {
	t.Parallel()
	due := mustDate(t, "2026-10-08")
	today := mustDate(t, "2026-06-01")

	milestones := MilestonesAt(due, today)
	var startT3 Milestone
	found := false
	for _, m := range milestones {
		if m.ID == "start-t3" {
			startT3 = m
			found = true
		}
	}
	if !found {
		t.Fatal("start-t3 not found")
	}
	if startT3.Date.String() != "2026-07-09" {
		t.Fatalf("start-t3 date = %s, want 2026-07-09", startT3.Date)
	}
	if startT3.DaysFromAsOf != 38 || startT3.IsPast {
		t.Fatalf("start-t3 days/isPast = %d/%v, want 38/false", startT3.DaysFromAsOf, startT3.IsPast)
	}
	if startT3.Week != 27 {
		t.Fatalf("start-t3 display week = %d, want 27", startT3.Week)
	}

	// A milestone exactly on today is not past and has zero days.
	todayOnMilestone := mustDate(t, "2026-05-14")
	for _, m := range MilestonesAt(due, todayOnMilestone) {
		if m.ID == "halfway" && (m.IsPast || m.DaysFromAsOf != 0) {
			t.Fatalf("halfway on today = %+v, want days 0, not past", m)
		}
	}
}

func TestBuildTimeline(t *testing.T) {
	t.Parallel()
	due := mustDate(t, "2026-10-08")
	today := mustDate(t, "2026-06-01")

	timeline := BuildTimeline(due, today)

	if len(timeline.Weeks) != 40 {
		t.Fatalf("len(weeks) = %d, want 40", len(timeline.Weeks))
	}
	if len(timeline.Milestones) != 9 {
		t.Fatalf("len(milestones) = %d, want 9", len(timeline.Milestones))
	}

	first := timeline.Weeks[0]
	if first.MedicalWeek != 1 || first.Start.String() != "2026-01-01" || first.End.String() != "2026-01-07" {
		t.Fatalf("week 1 row = %+v, want 2026-01-01..2026-01-07", first)
	}
	last := timeline.Weeks[39]
	if last.MedicalWeek != 40 || last.Start.String() != "2026-10-01" || last.End.String() != "2026-10-07" {
		t.Fatalf("week 40 row = %+v, want 2026-10-01..2026-10-07", last)
	}

	if timeline.Current == nil || timeline.Current.MedicalWeek != 22 || timeline.Current.WeekDisplay != 21 {
		t.Fatalf("current = %+v, want {22 21}", timeline.Current)
	}

	currentRows := 0
	for _, week := range timeline.Weeks {
		if week.Current {
			currentRows++
			if week.MedicalWeek != 22 {
				t.Fatalf("current row = %d, want 22", week.MedicalWeek)
			}
		}
	}
	if currentRows != 1 {
		t.Fatalf("current rows = %d, want 1", currentRows)
	}

	// The week-28 row starts on the start of third trimester.
	week28 := timeline.Weeks[27]
	if week28.Start.String() != "2026-07-09" || len(week28.Milestones) != 1 || week28.Milestones[0].ID != "start-t3" {
		t.Fatalf("week 28 row = %+v, want start-t3 on 2026-07-09", week28)
	}
	// The due-date milestone is seven days after the week-40 row starts.
	week40 := timeline.Weeks[39]
	if len(week40.Milestones) != 0 {
		t.Fatalf("week 40 milestones = %+v, want none", week40.Milestones)
	}
}

func TestBuildTimelineCurrentNilOutsideWindow(t *testing.T) {
	t.Parallel()
	due := mustDate(t, "2026-10-08")

	if got := BuildTimeline(due, mustDate(t, "2025-12-01")); got.Current != nil {
		t.Fatalf("before-start current = %+v, want nil", got.Current)
	}
	if got := BuildTimeline(due, mustDate(t, "2026-11-07")); got.Current != nil {
		t.Fatalf("past-due current = %+v, want nil", got.Current)
	}
}
