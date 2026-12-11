package domain

import (
	"errors"
	"testing"
)

func fieldError(t *testing.T, err error) *ValidationError {
	t.Helper()
	var ve *ValidationError
	if !errors.As(err, &ve) {
		t.Fatalf("error = %v, want *ValidationError", err)
	}
	return ve
}

func TestOvulationVector(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-01-01")
	got, err := Ovulation(OvulationInput{LMP: today, CycleLength: 28}, today)
	if err != nil {
		t.Fatalf("Ovulation: %v", err)
	}
	if got.Ovulation.String() != "2026-01-15" {
		t.Errorf("ovulation = %s, want 2026-01-15", got.Ovulation)
	}
	if got.FertileStart.String() != "2026-01-10" || got.FertileEnd.String() != "2026-01-15" {
		t.Errorf("fertile window = %s..%s, want 2026-01-10..2026-01-15", got.FertileStart, got.FertileEnd)
	}
	if got.MostFertileStart.String() != "2026-01-13" || got.MostFertileEnd.String() != "2026-01-15" {
		t.Errorf("most fertile = %s..%s, want 2026-01-13..2026-01-15", got.MostFertileStart, got.MostFertileEnd)
	}
	if got.NextPeriod.String() != "2026-01-29" {
		t.Errorf("next period = %s, want 2026-01-29", got.NextPeriod)
	}
	if got.WindowLabel != "FERTILE WINDOW" {
		t.Errorf("window label = %q, want FERTILE WINDOW", got.WindowLabel)
	}
	if len(got.UpcomingCycles) != 6 {
		t.Fatalf("len(upcomingCycles) = %d, want 6", len(got.UpcomingCycles))
	}
	if got.UpcomingCycles[0].CycleStart.String() != "2026-01-01" {
		t.Errorf("first cycle start = %s, want 2026-01-01", got.UpcomingCycles[0].CycleStart)
	}
	if got.UpcomingCycles[1].CycleStart.DaysBetween(got.UpcomingCycles[0].CycleStart) != 28 {
		t.Error("cycles are not advanced by the cycle length")
	}
}

func TestOvulationDefaultCycleAndLabel(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-03-01")
	in := OvulationInput{LMP: mustDate(t, "2026-01-01")}
	got, err := Ovulation(in, today)
	if err != nil {
		t.Fatalf("Ovulation: %v", err)
	}
	if got.Ovulation.String() != "2026-01-15" {
		t.Errorf("ovulation = %s, want 2026-01-15 for default cycle 28", got.Ovulation)
	}
	if got.WindowLabel != "NEXT FERTILE WINDOW" {
		t.Errorf("window label = %q, want NEXT FERTILE WINDOW", got.WindowLabel)
	}
	if !got.UpcomingCycles[0].FertileEnd.After(today.Time) && !got.UpcomingCycles[0].FertileEnd.Equal(today.Time) {
		t.Errorf("first upcoming cycle fertile end %s is before today", got.UpcomingCycles[0].FertileEnd)
	}
}

func TestOvulationValidation(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-01-01")
	tests := []struct {
		name  string
		in    OvulationInput
		field string
	}{
		{name: "lmp too old", in: OvulationInput{LMP: today.AddDays(-366)}, field: "lmp"},
		{name: "lmp in future", in: OvulationInput{LMP: today.AddDays(1)}, field: "lmp"},
		{name: "cycle too short", in: OvulationInput{LMP: today, CycleLength: 20}, field: "cycleLength"},
		{name: "cycle too long", in: OvulationInput{LMP: today, CycleLength: 46}, field: "cycleLength"},
	}
	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			_, err := Ovulation(tt.in, today)
			ve := fieldError(t, err)
			if ve.Fields[tt.field] == "" {
				t.Fatalf("fields = %v, want %q", ve.Fields, tt.field)
			}
		})
	}
}

func TestConception(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")

	fromLMP, err := Conception(ConceptionInput{Mode: "lmp", LMP: mustDate(t, "2026-01-01")}, today)
	if err != nil {
		t.Fatalf("Conception lmp: %v", err)
	}
	if fromLMP.Conception.String() != "2026-01-15" || fromLMP.DueDate.String() != "2026-10-08" {
		t.Fatalf("lmp mode = conception %s due %s, want 2026-01-15/2026-10-08", fromLMP.Conception, fromLMP.DueDate)
	}
	if fromLMP.WindowStart.String() != "2026-01-10" || fromLMP.WindowEnd.String() != "2026-01-16" {
		t.Fatalf("window = %s..%s, want 2026-01-10..2026-01-16", fromLMP.WindowStart, fromLMP.WindowEnd)
	}

	fromDue, err := Conception(ConceptionInput{Mode: "due", DueDate: mustDate(t, "2026-10-08")}, today)
	if err != nil {
		t.Fatalf("Conception due: %v", err)
	}
	if fromDue.Conception.String() != "2026-01-15" {
		t.Fatalf("due mode conception = %s, want 2026-01-15", fromDue.Conception)
	}
	if fromDue.WeekDisplay != 21 || fromDue.Day != 4 || fromDue.Trimester.Index != 2 {
		t.Fatalf("due mode progress = %d/%d/%d, want 21/4/2", fromDue.WeekDisplay, fromDue.Day, fromDue.Trimester.Index)
	}
}

func TestConceptionValidation(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")
	tests := []struct {
		name  string
		in    ConceptionInput
		field string
	}{
		{name: "missing mode", in: ConceptionInput{}, field: "mode"},
		{name: "unknown mode", in: ConceptionInput{Mode: "other"}, field: "mode"},
		{name: "lmp future", in: ConceptionInput{Mode: "lmp", LMP: today.AddDays(1)}, field: "lmp"},
		{name: "due too old", in: ConceptionInput{Mode: "due", DueDate: today.AddDays(-281)}, field: "dueDate"},
		{name: "due too far", in: ConceptionInput{Mode: "due", DueDate: today.AddDays(281)}, field: "dueDate"},
	}
	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			_, err := Conception(tt.in, today)
			ve := fieldError(t, err)
			if ve.Fields[tt.field] == "" {
				t.Fatalf("fields = %v, want %q", ve.Fields, tt.field)
			}
		})
	}
}

func TestDueDateVector(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-01-01")
	got, err := DueDateTool(DueDateInput{Mode: "lmp", LMP: today}, today)
	if err != nil {
		t.Fatalf("DueDateTool: %v", err)
	}
	if got.DueDate.String() != "2026-10-08" {
		t.Fatalf("due date = %s, want 2026-10-08", got.DueDate)
	}
	if got.LMP.String() != "2026-01-01" {
		t.Fatalf("lmp = %s, want 2026-01-01", got.LMP)
	}
	if got.WeekDisplay != 0 || got.MedicalWeek != 1 {
		t.Fatalf("progress = %d/%d, want 0/1", got.WeekDisplay, got.MedicalWeek)
	}
}

func TestDueDateWeeksMode(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")
	got, err := DueDateTool(DueDateInput{Mode: "weeks", Weeks: 18, Days: 4}, today)
	if err != nil {
		t.Fatalf("DueDateTool: %v", err)
	}
	wantLMP := today.AddDays(-(18*7 + 4))
	if got.LMP.String() != wantLMP.String() {
		t.Fatalf("lmp = %s, want %s", got.LMP, wantLMP)
	}
	if got.DueDate.String() != wantLMP.AddDays(280).String() {
		t.Fatalf("due = %s, want %s", got.DueDate, wantLMP.AddDays(280))
	}
	if got.MedicalWeek != 19 || got.WeekDisplay != 18 || got.Day != 4 {
		t.Fatalf("progress = %d/%d/%d, want 19/18/4", got.MedicalWeek, got.WeekDisplay, got.Day)
	}
}

func TestDueDateValidation(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")
	tests := []struct {
		name  string
		in    DueDateInput
		field string
	}{
		{name: "bad mode", in: DueDateInput{Mode: "due"}, field: "mode"},
		{name: "lmp too old", in: DueDateInput{Mode: "lmp", LMP: today.AddDays(-295)}, field: "lmp"},
		{name: "weeks high", in: DueDateInput{Mode: "weeks", Weeks: 43}, field: "weeks"},
		{name: "weeks low", in: DueDateInput{Mode: "weeks", Weeks: -1}, field: "weeks"},
		{name: "days high", in: DueDateInput{Mode: "weeks", Days: 7}, field: "days"},
	}
	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			_, err := DueDateTool(tt.in, today)
			ve := fieldError(t, err)
			if ve.Fields[tt.field] == "" {
				t.Fatalf("fields = %v, want %q", ve.Fields, tt.field)
			}
		})
	}
}

func TestIVFVector(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")
	got, err := IVF(IVFInput{TransferType: "day5", TransferDate: today}, today)
	if err != nil {
		t.Fatalf("IVF: %v", err)
	}
	if got.LMP.String() != "2026-05-13" {
		t.Errorf("lmp = %s, want 2026-05-13", got.LMP)
	}
	if got.DueDate.String() != "2027-02-17" {
		t.Errorf("due date = %s, want 2027-02-17", got.DueDate)
	}
	if got.FirstScan.String() != "2026-06-24" {
		t.Errorf("first scan = %s, want 2026-06-24", got.FirstScan)
	}
	if got.TransferType != "Day 5 transfer" {
		t.Errorf("transfer type label = %q", got.TransferType)
	}
}

func TestIVFValidation(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")
	if _, err := IVF(IVFInput{TransferType: "day7", TransferDate: today}, today); fieldError(t, err).Fields["transferType"] == "" {
		t.Fatal("missing transferType validation")
	}
	if _, err := IVF(IVFInput{TransferType: "day5", TransferDate: today.AddDays(61)}, today); fieldError(t, err).Fields["transferDate"] == "" {
		t.Fatal("missing transferDate validation")
	}
	if _, err := IVF(IVFInput{TransferType: "day5", TransferDate: today.AddDays(-281)}, today); fieldError(t, err).Fields["transferDate"] == "" {
		t.Fatal("missing old transferDate validation")
	}
}

func TestCRLVector(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")
	got, err := CRL(CRLInput{Mode: "crl", CRLMm: 56, ScanDate: today}, today)
	if err != nil {
		t.Fatalf("CRL: %v", err)
	}
	if got.Weeks != 12 || got.Days != 0 {
		t.Fatalf("gestation = %dw%dd, want 12w0d", got.Weeks, got.Days)
	}
	if got.DueDate == nil || got.DueDate.String() != "2026-12-14" {
		t.Fatalf("due date = %v, want 2026-12-14", got.DueDate)
	}
	if got.CRLMm != 56 {
		t.Fatalf("crl = %v, want 56", got.CRLMm)
	}
	if got.Progress == nil {
		t.Fatal("progress is nil for CRL mode")
	}
}

func TestCRLWeeksMode(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")
	got, err := CRL(CRLInput{Mode: "weeks", Weeks: 12, Days: 0}, today)
	if err != nil {
		t.Fatalf("CRL: %v", err)
	}
	if got.CRLMm < 56 || got.CRLMm > 57 {
		t.Fatalf("crl = %v, want about 56.3", got.CRLMm)
	}
	if got.Range == nil || got.Range.Low != round1(got.CRLMm*0.82) || got.Range.High != round1(got.CRLMm*1.18) {
		t.Fatalf("range = %+v, want ±18%%", got.Range)
	}
	if got.DueDate != nil || got.Progress != nil {
		t.Fatal("weeks mode must not return a due date or progress")
	}
}

func TestCRLValidation(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")

	_, err := CRL(CRLInput{Mode: "crl", CRLMm: 84.1, ScanDate: today}, today)
	ve := fieldError(t, err)
	want := "CRL above 84 mm is outside this formula; dating uses head circumference."
	if ve.Fields["crlMm"] != want {
		t.Fatalf("crlMm error = %q, want %q", ve.Fields["crlMm"], want)
	}

	if _, err := CRL(CRLInput{Mode: "crl", CRLMm: 1.9, ScanDate: today}, today); fieldError(t, err).Fields["crlMm"] == "" {
		t.Fatal("missing low CRL validation")
	}
	if _, err := CRL(CRLInput{Mode: "crl", CRLMm: 56, ScanDate: today.AddDays(1)}, today); fieldError(t, err).Fields["scanDate"] == "" {
		t.Fatal("missing future scan date validation")
	}
	if _, err := CRL(CRLInput{Mode: "weeks", Weeks: 5}, today); fieldError(t, err).Fields["weeks"] == "" {
		t.Fatal("missing weeks validation")
	}
	if _, err := CRL(CRLInput{Mode: "weeks", Weeks: 15}, today); fieldError(t, err).Fields["weeks"] == "" {
		t.Fatal("missing high weeks validation")
	}
	if _, err := CRL(CRLInput{Mode: "bad"}, today); fieldError(t, err).Fields["mode"] == "" {
		t.Fatal("missing mode validation")
	}
}

func TestWeekCalculatorVector(t *testing.T) {
	t.Parallel()
	due := mustDate(t, "2026-10-08")
	today := mustDate(t, "2026-06-01")
	got, err := WeekCalculator(due, today)
	if err != nil {
		t.Fatalf("WeekCalculator: %v", err)
	}
	if got.WeekDisplay != 21 || got.Day != 4 || got.MedicalWeek != 22 {
		t.Fatalf("progress = %d/%d/%d, want 21/4/22", got.WeekDisplay, got.Day, got.MedicalWeek)
	}
	if got.WeeksLeft != 19 {
		t.Fatalf("weeksLeft = %d, want 19", got.WeeksLeft)
	}
	if got.BabySize == nil || got.BabySize.Label != "Papaya" {
		t.Fatalf("babySize = %+v, want Papaya", got.BabySize)
	}
	if len(got.Segments) != 3 {
		t.Fatalf("segments = %d, want 3", len(got.Segments))
	}
	wantSegments := []Segment{{1, 1, 13}, {2, 14, 27}, {3, 28, 40}}
	for i, want := range wantSegments {
		if got.Segments[i] != want {
			t.Fatalf("segment %d = %+v, want %+v", i, got.Segments[i], want)
		}
	}
}

func TestWeekCalculatorErrors(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")

	future := today.AddDays(281)
	_, err := WeekCalculator(future, today)
	if ve := fieldError(t, err); ve.Fields["dueDate"] == "" {
		t.Fatal("missing dueDate range validation")
	}

	past := today.AddDays(-280) // d = 560
	_, err = WeekCalculator(past, today)
	ve := fieldError(t, err)
	if ve.Fields["dueDate"] != "This due date appears to be in the past." {
		t.Fatalf("past error = %q", ve.Fields["dueDate"])
	}
}

func TestDateLookupVector(t *testing.T) {
	t.Parallel()
	due := mustDate(t, "2026-10-08")
	today := mustDate(t, "2026-06-01")

	got, err := DateLookup(due, due, today)
	if err != nil {
		t.Fatalf("DateLookup: %v", err)
	}
	if got.WeekDisplay != 39 || got.Day != 0 || got.MedicalWeek != 40 {
		t.Fatalf("due-date lookup = %d/%d/%d, want 39/0/40", got.WeekDisplay, got.Day, got.MedicalWeek)
	}
	if got.Trimester.Index != 3 {
		t.Fatalf("trimester = %d, want 3", got.Trimester.Index)
	}
	if len(got.Segments) != 3 {
		t.Fatalf("segments = %d, want 3", len(got.Segments))
	}

	mid, err := DateLookup(due, mustDate(t, "2026-06-01"), today)
	if err != nil {
		t.Fatalf("DateLookup mid: %v", err)
	}
	if mid.WeekDisplay != 21 || mid.Day != 4 || mid.MedicalWeek != 22 {
		t.Fatalf("mid lookup = %d/%d/%d, want 21/4/22", mid.WeekDisplay, mid.Day, mid.MedicalWeek)
	}
}

func TestDateLookupErrors(t *testing.T) {
	t.Parallel()
	due := mustDate(t, "2026-10-08")
	today := mustDate(t, "2026-06-01")

	_, err := DateLookup(due, mustDate(t, "2025-12-31"), today)
	ve := fieldError(t, err)
	if ve.Fields["dateToCheck"] != "That date is before the start of the pregnancy. Please pick a date on or after the pregnancy start." {
		t.Fatalf("before error = %q", ve.Fields["dateToCheck"])
	}

	_, err = DateLookup(due, mustDate(t, "2026-10-09"), today)
	ve = fieldError(t, err)
	if ve.Fields["dateToCheck"] != "That date is after the due date. Please pick a date on or before the due date." {
		t.Fatalf("after error = %q", ve.Fields["dateToCheck"])
	}
}

func TestWeeksToMonthsVector(t *testing.T) {
	t.Parallel()
	got, err := WeeksToMonths(20)
	if err != nil {
		t.Fatalf("WeeksToMonths: %v", err)
	}
	if got.Month != 5 || got.Trimester != 2 || got.Label != "Month 5 · 2nd trimester" {
		t.Fatalf("got %+v, want month 5 trimester 2", got)
	}
	if _, err := WeeksToMonths(0); fieldError(t, err).Fields["week"] == "" {
		t.Fatal("missing week validation at 0")
	}
	if _, err := WeeksToMonths(41); fieldError(t, err).Fields["week"] == "" {
		t.Fatal("missing week validation at 41")
	}
}

func TestBabySizeToolVector(t *testing.T) {
	t.Parallel()
	got, err := BabySizeTool(20, nil, mustDate(t, "2026-06-01"))
	if err != nil {
		t.Fatalf("BabySizeTool: %v", err)
	}
	if got.Week != 20 || got.Label != "Banana" || got.Size != "25.6cm" {
		t.Fatalf("got %+v, want week 20 Banana 25.6cm", got)
	}

	due := mustDate(t, "2026-10-08")
	withDue, err := BabySizeTool(0, &due, mustDate(t, "2026-06-01"))
	if err != nil {
		t.Fatalf("BabySizeTool due: %v", err)
	}
	if withDue.Week != 22 || withDue.CurrentWeek == nil || *withDue.CurrentWeek != 22 {
		t.Fatalf("due-derived = %+v, want week 22", withDue)
	}
}

func TestBabySizeToolValidation(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")

	_, err := BabySizeTool(3, nil, today)
	if ve := fieldError(t, err); ve.Fields["week"] != "Comparisons start at week 4." {
		t.Fatalf("week 3 error = %q", ve.Fields["week"])
	}
	if _, err := BabySizeTool(41, nil, today); fieldError(t, err).Fields["week"] == "" {
		t.Fatal("missing week 41 validation")
	}
	badDue := today.AddDays(281)
	if _, err := BabySizeTool(20, &badDue, today); fieldError(t, err).Fields["dueDate"] == "" {
		t.Fatal("missing dueDate validation")
	}
}

func TestMilestoneToolVector(t *testing.T) {
	t.Parallel()
	got, err := MilestoneTool(mustDate(t, "2026-10-08"), mustDate(t, "2026-06-01"))
	if err != nil {
		t.Fatalf("MilestoneTool: %v", err)
	}
	if len(got.Milestones) != 9 {
		t.Fatalf("milestones = %d, want 9", len(got.Milestones))
	}
	var startT3 Milestone
	for _, m := range got.Milestones {
		if m.ID == "start-t3" {
			startT3 = m
		}
	}
	if startT3.Date.String() != "2026-07-09" {
		t.Fatalf("week-28 milestone date = %s, want 2026-07-09", startT3.Date)
	}
	if startT3.DaysFromAsOf != 38 || startT3.IsPast {
		t.Fatalf("week-28 milestone relation = %d/%v, want 38/false", startT3.DaysFromAsOf, startT3.IsPast)
	}
}

func TestBMIVector(t *testing.T) {
	t.Parallel()
	got, err := BMI(BMIInput{Units: "metric", HeightCm: 165, WeightKg: 60, Background: "standard"}, mustDate(t, "2026-06-01"))
	if err != nil {
		t.Fatalf("BMI: %v", err)
	}
	if got.BMI != 22.0 {
		t.Errorf("BMI = %v, want 22.0", got.BMI)
	}
	if got.Band != "healthy" {
		t.Errorf("band = %q, want healthy", got.Band)
	}
	if got.HealthyMinKg != 50.4 || got.HealthyMaxKg != 67.8 {
		t.Errorf("healthy range = %v..%v, want 50.4..67.8", got.HealthyMinKg, got.HealthyMaxKg)
	}
	if got.HealthyMinLb != 111 || got.HealthyMaxLb != 149 {
		t.Errorf("healthy range lb = %d..%d, want 111..149", got.HealthyMinLb, got.HealthyMaxLb)
	}
}

func TestBMIImperialAndAsian(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")

	imperial, err := BMI(BMIInput{Units: "imperial", HeightFt: 5, HeightIn: 5, WeightLb: 130}, today)
	if err != nil {
		t.Fatalf("BMI imperial: %v", err)
	}
	if imperial.BMI != 21.6 {
		t.Errorf("imperial BMI = %v, want 21.6", imperial.BMI)
	}

	asian, err := BMI(BMIInput{Units: "metric", HeightCm: 165, WeightKg: 64, Background: "asian"}, today)
	if err != nil {
		t.Fatalf("BMI asian: %v", err)
	}
	if asian.Band != "overweight" {
		t.Errorf("asian band = %q, want overweight at BMI 23.5", asian.Band)
	}
}

func TestBMIValidation(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")
	tests := []struct {
		name  string
		in    BMIInput
		field string
	}{
		{name: "units", in: BMIInput{Units: "stone"}, field: "units"},
		{name: "background", in: BMIInput{Units: "metric", HeightCm: 165, WeightKg: 60, Background: "other"}, field: "background"},
		{name: "height low", in: BMIInput{Units: "metric", HeightCm: 119, WeightKg: 60}, field: "heightCm"},
		{name: "height high", in: BMIInput{Units: "metric", HeightCm: 221, WeightKg: 60}, field: "heightCm"},
		{name: "weight low", in: BMIInput{Units: "metric", HeightCm: 165, WeightKg: 29}, field: "weightKg"},
		{name: "weight high", in: BMIInput{Units: "metric", HeightCm: 165, WeightKg: 301}, field: "weightKg"},
		{name: "feet low", in: BMIInput{Units: "imperial", HeightFt: 3, HeightIn: 11, WeightLb: 130}, field: "heightFt"},
		{name: "inches high", in: BMIInput{Units: "imperial", HeightFt: 5, HeightIn: 12, WeightLb: 130}, field: "heightIn"},
		{name: "pounds high", in: BMIInput{Units: "imperial", HeightFt: 5, HeightIn: 5, WeightLb: 661}, field: "weightLb"},
	}
	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			_, err := BMI(tt.in, today)
			ve := fieldError(t, err)
			if ve.Fields[tt.field] == "" {
				t.Fatalf("fields = %v, want %q", ve.Fields, tt.field)
			}
		})
	}
}

func TestWeightGainVector(t *testing.T) {
	t.Parallel()
	got, err := WeightGain(WeightGainInput{
		Units: "metric", HeightCm: 165,
		PrePregnancyKg: 60, CurrentKg: 65,
		Week: 20, Expecting: "one",
	}, mustDate(t, "2026-06-01"))
	if err != nil {
		t.Fatalf("WeightGain: %v", err)
	}
	if got.BMI != 22.0 || got.Band != "normal" {
		t.Fatalf("bmi/band = %v/%q, want 22.0 normal", got.BMI, got.Band)
	}
	if got.GainKg != 5.0 {
		t.Errorf("gain = %v, want 5.0", got.GainKg)
	}
	if got.TypicalByWeek == nil || got.TypicalByWeek.Low != 3.4 || got.TypicalByWeek.High != 5.6 {
		t.Errorf("typical by week = %+v, want 3.4..5.6", got.TypicalByWeek)
	}
	if got.TypicalTotal == nil || got.TypicalTotal.Low != 11.5 || got.TypicalTotal.High != 16 {
		t.Errorf("typical total = %+v, want 11.5..16", got.TypicalTotal)
	}
	if got.Status != "within" {
		t.Errorf("status = %q, want within", got.Status)
	}
}

func TestWeightGainStatuses(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")
	base := WeightGainInput{Units: "metric", HeightCm: 165, PrePregnancyKg: 60, Week: 20, Expecting: "one"}

	below := base
	below.CurrentKg = 61
	if got, err := WeightGain(below, today); err != nil || got.Status != "below" {
		t.Fatalf("below: status=%v err=%v", got.Status, err)
	}

	above := base
	above.CurrentKg = 70
	if got, err := WeightGain(above, today); err != nil || got.Status != "above" {
		t.Fatalf("above: status=%v err=%v", got.Status, err)
	}
}

func TestWeightGainTwinsUnderweightUnknown(t *testing.T) {
	t.Parallel()
	got, err := WeightGain(WeightGainInput{
		Units: "metric", HeightCm: 165,
		PrePregnancyKg: 45, CurrentKg: 47,
		Week: 20, Expecting: "twins",
	}, mustDate(t, "2026-06-01"))
	if err != nil {
		t.Fatalf("WeightGain: %v", err)
	}
	if got.Band != "underweight" {
		t.Fatalf("band = %q, want underweight", got.Band)
	}
	if got.Status != "unknown" {
		t.Fatalf("status = %q, want unknown", got.Status)
	}
	if got.Note != "No guideline for twins with this BMI" {
		t.Fatalf("note = %q", got.Note)
	}
	if got.TypicalTotal != nil || got.TypicalByWeek != nil {
		t.Fatalf("ranges = %+v/%+v, want nil/nil", got.TypicalByWeek, got.TypicalTotal)
	}
}

func TestWeightGainWeekInterpolation(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")
	tests := []struct {
		week     int
		wantLow  float64
		wantHigh float64
	}{
		{week: 13, wantLow: 0.5, wantHigh: 2},
		{week: 40, wantLow: 11.5, wantHigh: 16},
		{week: 41, wantLow: 11.5, wantHigh: 16},
	}
	for _, tt := range tests {
		got, err := WeightGain(WeightGainInput{
			Units: "metric", HeightCm: 165, PrePregnancyKg: 60, CurrentKg: 66,
			Week: tt.week, Expecting: "one",
		}, today)
		if err != nil {
			t.Fatalf("week %d: %v", tt.week, err)
		}
		if got.TypicalByWeek.Low != tt.wantLow || got.TypicalByWeek.High != tt.wantHigh {
			t.Fatalf("week %d by-week = %v..%v, want %v..%v",
				tt.week, got.TypicalByWeek.Low, got.TypicalByWeek.High, tt.wantLow, tt.wantHigh)
		}
	}
}

func TestWeightGainValidation(t *testing.T) {
	t.Parallel()
	today := mustDate(t, "2026-06-01")
	tests := []struct {
		name  string
		in    WeightGainInput
		field string
	}{
		{name: "units", in: WeightGainInput{Units: "x"}, field: "units"},
		{name: "expecting", in: WeightGainInput{Units: "metric", HeightCm: 165, PrePregnancyKg: 60, CurrentKg: 65, Week: 20, Expecting: "three"}, field: "expecting"},
		{name: "week low", in: WeightGainInput{Units: "metric", HeightCm: 165, PrePregnancyKg: 60, CurrentKg: 65, Week: 0, Expecting: "one"}, field: "week"},
		{name: "week high", in: WeightGainInput{Units: "metric", HeightCm: 165, PrePregnancyKg: 60, CurrentKg: 65, Week: 43, Expecting: "one"}, field: "week"},
		{name: "pre low", in: WeightGainInput{Units: "metric", HeightCm: 165, PrePregnancyKg: 29, CurrentKg: 65, Week: 20, Expecting: "one"}, field: "prePregnancyKg"},
		{name: "current high", in: WeightGainInput{Units: "metric", HeightCm: 165, PrePregnancyKg: 60, CurrentKg: 351, Week: 20, Expecting: "one"}, field: "currentKg"},
	}
	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			_, err := WeightGain(tt.in, today)
			ve := fieldError(t, err)
			if ve.Fields[tt.field] == "" {
				t.Fatalf("fields = %v, want %q", ve.Fields, tt.field)
			}
		})
	}
}
