package domain

import (
	"fmt"
	"math"
	"sort"
	"strings"
)

// ValidationError carries per-field validation messages. Handlers map it to a
// 400 response.
type ValidationError struct {
	Fields map[string]string
}

// Error implements error. It is stable and deterministic for logging.
func (e *ValidationError) Error() string {
	if e == nil || len(e.Fields) == 0 {
		return "validation error"
	}
	keys := make([]string, 0, len(e.Fields))
	for key := range e.Fields {
		keys = append(keys, key)
	}
	sort.Strings(keys)
	parts := make([]string, 0, len(keys))
	for _, key := range keys {
		parts = append(parts, key+": "+e.Fields[key])
	}
	return "validation error: " + strings.Join(parts, "; ")
}

func newValidationError() *ValidationError {
	return &ValidationError{Fields: map[string]string{}}
}

func (e *ValidationError) set(field, message string) {
	e.Fields[field] = message
}

func (e *ValidationError) finish() error {
	if len(e.Fields) == 0 {
		return nil
	}
	return e
}

// checkDateRange validates a required date against a closed range.
func checkDateRange(e *ValidationError, field string, d, minDate, maxDate Date) bool {
	if d.IsZero() {
		e.set(field, "Date is required.")
		return false
	}
	if d.Before(minDate.Time) || d.After(maxDate.Time) {
		e.set(field, fmt.Sprintf("Date must be between %s and %s.", minDate, maxDate))
		return false
	}
	return true
}

// ---------------------------------------------------------------------------
// Ovulation

// OvulationInput is the request for 5.5.1.
type OvulationInput struct {
	LMP         Date `json:"lmp"`
	CycleLength int  `json:"cycleLength"`
}

// CycleWindow is one upcoming fertile window row.
type CycleWindow struct {
	CycleStart   Date `json:"cycleStart"`
	Ovulation    Date `json:"ovulation"`
	FertileStart Date `json:"fertileStart"`
	FertileEnd   Date `json:"fertileEnd"`
	NextPeriod   Date `json:"nextPeriod"`
}

// OvulationResult is the response for 5.5.1.
type OvulationResult struct {
	Ovulation        Date          `json:"ovulation"`
	FertileStart     Date          `json:"fertileStart"`
	FertileEnd       Date          `json:"fertileEnd"`
	MostFertileStart Date          `json:"mostFertileStart"`
	MostFertileEnd   Date          `json:"mostFertileEnd"`
	NextPeriod       Date          `json:"nextPeriod"`
	TestFrom         Date          `json:"testFrom"`
	DueIfConceived   Date          `json:"dueIfConceived"`
	WindowLabel      string        `json:"windowLabel"`
	UpcomingCycles   []CycleWindow `json:"upcomingCycles"`
}

const defaultCycleLength = 28

// Ovulation implements the ovulation / fertile-window tool.
func Ovulation(in OvulationInput, today Date) (OvulationResult, error) {
	e := newValidationError()
	if !checkDateRange(e, "lmp", in.LMP, today.AddDays(-365), today) {
		return OvulationResult{}, e.finish()
	}

	cycleLength := in.CycleLength
	if cycleLength == 0 {
		cycleLength = defaultCycleLength
	}
	if cycleLength < 21 || cycleLength > 45 {
		e.set("cycleLength", "Cycle length must be between 21 and 45 days.")
	}
	if err := e.finish(); err != nil {
		return OvulationResult{}, err
	}

	ovulation := in.LMP.AddDays(cycleLength - 14)
	result := OvulationResult{
		Ovulation:        ovulation,
		FertileStart:     ovulation.AddDays(-5),
		FertileEnd:       ovulation,
		MostFertileStart: ovulation.AddDays(-2),
		MostFertileEnd:   ovulation,
		NextPeriod:       in.LMP.AddDays(cycleLength),
		TestFrom:         in.LMP.AddDays(cycleLength),
		DueIfConceived:   ovulation.AddDays(266),
	}

	firstCycle := 0
	for firstCycle < 64 {
		cycleStart := in.LMP.AddDays(firstCycle * cycleLength)
		fertileEnd := cycleStart.AddDays(cycleLength - 14)
		if !fertileEnd.Before(today.Time) {
			break
		}
		firstCycle++
	}

	if firstCycle == 0 {
		result.WindowLabel = "FERTILE WINDOW"
	} else {
		result.WindowLabel = "NEXT FERTILE WINDOW"
	}

	result.UpcomingCycles = make([]CycleWindow, 0, 6)
	for i := range 6 {
		cycleStart := in.LMP.AddDays((firstCycle + i) * cycleLength)
		cycleOvulation := cycleStart.AddDays(cycleLength - 14)
		result.UpcomingCycles = append(result.UpcomingCycles, CycleWindow{
			CycleStart:   cycleStart,
			Ovulation:    cycleOvulation,
			FertileStart: cycleOvulation.AddDays(-5),
			FertileEnd:   cycleOvulation,
			NextPeriod:   cycleStart.AddDays(cycleLength),
		})
	}

	return result, nil
}

// ---------------------------------------------------------------------------
// Conception

// ConceptionInput is the request for 5.5.2. Exactly one mode is used.
type ConceptionInput struct {
	Mode        string `json:"mode"`
	LMP         Date   `json:"lmp"`
	CycleLength int    `json:"cycleLength"`
	DueDate     Date   `json:"dueDate"`
}

// ConceptionResult is the response for 5.5.2.
type ConceptionResult struct {
	Conception  Date      `json:"conception"`
	WindowStart Date      `json:"windowStart"`
	WindowEnd   Date      `json:"windowEnd"`
	DueDate     Date      `json:"dueDate"`
	WeekDisplay int       `json:"weekDisplay"`
	Day         int       `json:"day"`
	Trimester   Trimester `json:"trimester"`
}

// Conception implements the conception-date tool.
func Conception(in ConceptionInput, today Date) (ConceptionResult, error) {
	e := newValidationError()

	var conception, dueDate Date
	switch in.Mode {
	case "lmp":
		if !checkDateRange(e, "lmp", in.LMP, today.AddDays(-365), today) {
			return ConceptionResult{}, e.finish()
		}
		cycleLength := in.CycleLength
		if cycleLength == 0 {
			cycleLength = defaultCycleLength
		}
		if cycleLength < 21 || cycleLength > 45 {
			e.set("cycleLength", "Cycle length must be between 21 and 45 days.")
			return ConceptionResult{}, e.finish()
		}
		conception = in.LMP.AddDays(cycleLength - 14)
		dueDate = conception.AddDays(266)
	case "due":
		if !checkDateRange(e, "dueDate", in.DueDate, today.AddDays(-280), today.AddDays(280)) {
			return ConceptionResult{}, e.finish()
		}
		conception = in.DueDate.AddDays(-266)
		dueDate = in.DueDate
	default:
		e.set("mode", `Mode must be "lmp" or "due".`)
		return ConceptionResult{}, e.finish()
	}

	progress := ComputeProgress(dueDate, today)
	return ConceptionResult{
		Conception:  conception,
		WindowStart: conception.AddDays(-5),
		WindowEnd:   conception.AddDays(1),
		DueDate:     dueDate,
		WeekDisplay: progress.WeekDisplay,
		Day:         progress.Day,
		Trimester:   progress.Trimester,
	}, nil
}

// ---------------------------------------------------------------------------
// Due date

// DueDateInput is the request for 5.5.3.
type DueDateInput struct {
	Mode  string `json:"mode"`
	LMP   Date   `json:"lmp"`
	Weeks int    `json:"weeks"`
	Days  int    `json:"days"`
}

// DueDateResult is the response for 5.5.3.
type DueDateResult struct {
	DueDate     Date      `json:"dueDate"`
	LMP         Date      `json:"lmp"`
	WeekDisplay int       `json:"weekDisplay"`
	Day         int       `json:"day"`
	MedicalWeek int       `json:"medicalWeek"`
	Trimester   Trimester `json:"trimester"`
}

// DueDateTool implements the due-date calculator.
func DueDateTool(in DueDateInput, today Date) (DueDateResult, error) {
	e := newValidationError()

	var lmp Date
	switch in.Mode {
	case "lmp":
		if !checkDateRange(e, "lmp", in.LMP, today.AddDays(-294), today) {
			return DueDateResult{}, e.finish()
		}
		lmp = in.LMP
	case "weeks":
		if in.Weeks < 0 || in.Weeks > 42 {
			e.set("weeks", "Weeks must be between 0 and 42.")
		}
		if in.Days < 0 || in.Days > 6 {
			e.set("days", "Days must be between 0 and 6.")
		}
		if err := e.finish(); err != nil {
			return DueDateResult{}, err
		}
		lmp = today.AddDays(-(in.Weeks*7 + in.Days))
	default:
		e.set("mode", `Mode must be "lmp" or "weeks".`)
		return DueDateResult{}, e.finish()
	}

	dueDate := lmp.AddDays(280)
	progress := ComputeProgress(dueDate, today)
	return DueDateResult{
		DueDate:     dueDate,
		LMP:         lmp,
		WeekDisplay: progress.WeekDisplay,
		Day:         progress.Day,
		MedicalWeek: progress.MedicalWeek,
		Trimester:   progress.Trimester,
	}, nil
}

// ---------------------------------------------------------------------------
// IVF

// IVFInput is the request for 5.5.4.
type IVFInput struct {
	TransferType string `json:"transferType"`
	TransferDate Date   `json:"transferDate"`
}

// IVFResult is the response for 5.5.4.
type IVFResult struct {
	DueDate      Date      `json:"dueDate"`
	LMP          Date      `json:"lmp"`
	FirstScan    Date      `json:"firstScan"`
	WeekDisplay  int       `json:"weekDisplay"`
	Day          int       `json:"day"`
	MedicalWeek  int       `json:"medicalWeek"`
	Trimester    Trimester `json:"trimester"`
	TransferType string    `json:"transferType"`
}

var ivfOffsets = map[string]int{
	"retrieval": 14,
	"day3":      17,
	"day5":      19,
	"day6":      20,
}

var ivfLabels = map[string]string{
	"retrieval": "Egg retrieval",
	"day3":      "Day 3 transfer",
	"day5":      "Day 5 transfer",
	"day6":      "Day 6 transfer",
}

// IVF implements the IVF due-date tool.
func IVF(in IVFInput, today Date) (IVFResult, error) {
	e := newValidationError()
	offset, ok := ivfOffsets[in.TransferType]
	if !ok {
		e.set("transferType", `Transfer type must be "retrieval", "day3", "day5", or "day6".`)
	}
	if !checkDateRange(e, "transferDate", in.TransferDate, today.AddDays(-280), today.AddDays(60)) {
		return IVFResult{}, e.finish()
	}
	if err := e.finish(); err != nil {
		return IVFResult{}, err
	}

	lmp := in.TransferDate.AddDays(-offset)
	dueDate := lmp.AddDays(280)
	progress := ComputeProgress(dueDate, today)
	return IVFResult{
		DueDate:      dueDate,
		LMP:          lmp,
		FirstScan:    lmp.AddDays(42),
		WeekDisplay:  progress.WeekDisplay,
		Day:          progress.Day,
		MedicalWeek:  progress.MedicalWeek,
		Trimester:    progress.Trimester,
		TransferType: ivfLabels[in.TransferType],
	}, nil
}

// ---------------------------------------------------------------------------
// CRL

// CRLInput is the request for 5.5.5. Exactly one mode is used.
type CRLInput struct {
	Mode     string  `json:"mode"`
	CRLMm    float64 `json:"crlMm"`
	ScanDate Date    `json:"scanDate"`
	Weeks    int     `json:"weeks"`
	Days     int     `json:"days"`
}

// CRLRange is the ±18% crown-rump length range.
type CRLRange struct {
	Low  float64 `json:"low"`
	High float64 `json:"high"`
}

// CRLResult is the response for 5.5.5.
type CRLResult struct {
	Weeks    int       `json:"weeks"`
	Days     int       `json:"days"`
	CRLMm    float64   `json:"crlMm"`
	Range    *CRLRange `json:"range,omitempty"`
	DueDate  *Date     `json:"dueDate,omitempty"`
	Progress *Progress `json:"progress,omitempty"`
}

// CRL implements the crown-rump-length dating tool.
func CRL(in CRLInput, today Date) (CRLResult, error) {
	e := newValidationError()

	switch in.Mode {
	case "crl":
		if in.CRLMm > 84 {
			e.set("crlMm", "CRL above 84 mm is outside this formula; dating uses head circumference.")
		} else if in.CRLMm < 2 {
			e.set("crlMm", "CRL must be between 2 and 84 mm.")
		}
		if !checkDateRange(e, "scanDate", in.ScanDate, today.AddDays(-294), today) {
			return CRLResult{}, e.finish()
		}
		if err := e.finish(); err != nil {
			return CRLResult{}, err
		}

		gaDays := int(math.Round(8.052*math.Sqrt(in.CRLMm) + 23.73))
		dueDate := in.ScanDate.AddDays(280 - gaDays)
		progress := ComputeProgress(dueDate, today)
		return CRLResult{
			Weeks:    gaDays / 7,
			Days:     gaDays % 7,
			CRLMm:    round1(in.CRLMm),
			DueDate:  &dueDate,
			Progress: &progress,
		}, nil
	case "weeks":
		if in.Weeks < 6 || in.Weeks > 14 {
			e.set("weeks", "Weeks must be between 6 and 14.")
		}
		if in.Days < 0 || in.Days > 6 {
			e.set("days", "Days must be between 0 and 6.")
		}
		if err := e.finish(); err != nil {
			return CRLResult{}, err
		}

		gaDays := in.Weeks*7 + in.Days
		crlMm := math.Pow((float64(gaDays)-23.73)/8.052, 2)
		return CRLResult{
			Weeks: in.Weeks,
			Days:  in.Days,
			CRLMm: round1(crlMm),
			Range: &CRLRange{Low: round1(crlMm * 0.82), High: round1(crlMm * 1.18)},
		}, nil
	default:
		e.set("mode", `Mode must be "crl" or "weeks".`)
		return CRLResult{}, e.finish()
	}
}

// ---------------------------------------------------------------------------
// Week calculator / date lookup / weeks to months

// WeekCalculatorResult is the response for 5.5.6.
type WeekCalculatorResult struct {
	Progress
	Segments []Segment `json:"segments"`
}

// WeekCalculator implements the pregnancy week calculator.
func WeekCalculator(dueDate, today Date) (WeekCalculatorResult, error) {
	e := newValidationError()
	if !checkDateRange(e, "dueDate", dueDate, today.AddDays(-280), today.AddDays(280)) {
		return WeekCalculatorResult{}, e.finish()
	}

	lmp := LMPFromDueDate(dueDate)
	d := today.DaysBetween(lmp)
	if d < 0 {
		e.set("dueDate", "This due date is more than 40 weeks away.")
		return WeekCalculatorResult{}, e.finish()
	}
	if d > 294 {
		e.set("dueDate", "This due date appears to be in the past.")
		return WeekCalculatorResult{}, e.finish()
	}

	return WeekCalculatorResult{
		Progress: ComputeProgress(dueDate, today),
		Segments: append([]Segment(nil), trimesterSegments...),
	}, nil
}

// DateLookupResult is the response for 5.5.7.
type DateLookupResult struct {
	WeekDisplay int       `json:"weekDisplay"`
	Day         int       `json:"day"`
	MedicalWeek int       `json:"medicalWeek"`
	Trimester   Trimester `json:"trimester"`
	Segments    []Segment `json:"segments"`
}

// DateLookup implements the date lookup tool. The lookup is anchored on the due
// date, not on today.
func DateLookup(dueDate, dateToCheck Date, today Date) (DateLookupResult, error) {
	e := newValidationError()
	if !checkDateRange(e, "dueDate", dueDate, today.AddDays(-280), today.AddDays(280)) {
		return DateLookupResult{}, e.finish()
	}
	if dateToCheck.IsZero() {
		e.set("dateToCheck", "Date is required.")
		return DateLookupResult{}, e.finish()
	}

	lmp := LMPFromDueDate(dueDate)
	d := dateToCheck.DaysBetween(lmp)
	if d < 0 {
		e.set("dateToCheck", "That date is before the start of the pregnancy. Please pick a date on or after the pregnancy start.")
		return DateLookupResult{}, e.finish()
	}
	if d > 280 {
		e.set("dateToCheck", "That date is after the due date. Please pick a date on or before the due date.")
		return DateLookupResult{}, e.finish()
	}

	weekDisplay := min(floorDiv(d, 7), 39)
	medicalWeek := weekDisplay + 1
	return DateLookupResult{
		WeekDisplay: weekDisplay,
		Day:         positiveMod(d, 7),
		MedicalWeek: medicalWeek,
		Trimester:   trimesterFor(medicalWeek),
		Segments:    append([]Segment(nil), trimesterSegments...),
	}, nil
}

// WeeksToMonthsResult is the response for 5.5.8.
type WeeksToMonthsResult struct {
	Month     int    `json:"month"`
	Trimester int    `json:"trimester"`
	Label     string `json:"label"`
}

// WeeksToMonths implements the weeks-to-months tool.
func WeeksToMonths(week int) (WeeksToMonthsResult, error) {
	month, trimester, ok := MonthForWeek(week)
	if !ok {
		e := newValidationError()
		e.set("week", "Week must be between 1 and 40.")
		return WeeksToMonthsResult{}, e.finish()
	}

	ordinal := "1st"
	switch trimester {
	case 2:
		ordinal = "2nd"
	case 3:
		ordinal = "3rd"
	}
	return WeeksToMonthsResult{
		Month:     month,
		Trimester: trimester,
		Label:     fmt.Sprintf("Month %d · %s trimester", month, ordinal),
	}, nil
}

// ---------------------------------------------------------------------------
// Baby size

// BabySizeResult is the response for 5.5.9.
type BabySizeResult struct {
	Week        int    `json:"week"`
	Label       string `json:"label"`
	Size        string `json:"size"`
	CurrentWeek *int   `json:"currentWeek,omitempty"`
}

// BabySizeTool implements the baby-size-by-week tool.
func BabySizeTool(week int, dueDate *Date, today Date) (BabySizeResult, error) {
	e := newValidationError()

	if dueDate != nil {
		if !checkDateRange(e, "dueDate", *dueDate, today.AddDays(-280), today.AddDays(280)) {
			return BabySizeResult{}, e.finish()
		}
		progress := ComputeProgress(*dueDate, today)
		currentWeek := clampInt(progress.MedicalWeek, 4, 40)
		size := BabySizeForWeek(currentWeek)
		return BabySizeResult{
			Week:        currentWeek,
			Label:       size.Label,
			Size:        size.Size,
			CurrentWeek: &currentWeek,
		}, nil
	}

	if week < 4 {
		e.set("week", "Comparisons start at week 4.")
		return BabySizeResult{}, e.finish()
	}
	if week > 40 {
		e.set("week", "Week must be between 4 and 40.")
		return BabySizeResult{}, e.finish()
	}
	size := BabySizeForWeek(week)
	return BabySizeResult{Week: week, Label: size.Label, Size: size.Size}, nil
}

// ---------------------------------------------------------------------------
// Milestones

// MilestoneResult is the response for 5.5.10.
type MilestoneResult struct {
	Milestones []Milestone `json:"milestones"`
}

// MilestoneTool implements the milestone timeline tool.
func MilestoneTool(dueDate Date, today Date) (MilestoneResult, error) {
	e := newValidationError()
	if !checkDateRange(e, "dueDate", dueDate, today.AddDays(-280), today.AddDays(280)) {
		return MilestoneResult{}, e.finish()
	}
	return MilestoneResult{Milestones: MilestonesAt(dueDate, today)}, nil
}

// ---------------------------------------------------------------------------
// BMI

// BMIInput is the request for 5.5.11.
type BMIInput struct {
	Units      string  `json:"units"`
	HeightCm   float64 `json:"heightCm"`
	WeightKg   float64 `json:"weightKg"`
	HeightFt   float64 `json:"heightFt"`
	HeightIn   float64 `json:"heightIn"`
	WeightLb   float64 `json:"weightLb"`
	Background string  `json:"background"`
}

// BMIResult is the response for 5.5.11.
type BMIResult struct {
	BMI          float64 `json:"bmi"`
	Band         string  `json:"band"`
	HealthyMinKg float64 `json:"healthyMinKg"`
	HealthyMaxKg float64 `json:"healthyMaxKg"`
	HealthyMinLb int     `json:"healthyMinLb"`
	HealthyMaxLb int     `json:"healthyMaxLb"`
	Disclaimer   string  `json:"disclaimer"`
}

const bmiDisclaimer = "This is a screening number, not medical advice. Talk to a clinician about your health."

const lbPerKg = 2.20462262

// normalizeUnits applies the metric default and validates the unit system.
func normalizeUnits(e *ValidationError, units string) (string, bool) {
	switch units {
	case "":
		return "metric", true
	case "metric", "imperial":
		return units, true
	default:
		e.set("units", `Units must be "metric" or "imperial".`)
		return "", false
	}
}

// canonicalHeight converts a height input to centimetres and validates it.
func canonicalHeight(e *ValidationError, units string, heightCm, heightFt, heightIn float64) (float64, bool) {
	switch units {
	case "metric":
		if heightCm < 120 || heightCm > 220 {
			e.set("heightCm", "Height must be between 120 and 220 cm.")
			return 0, false
		}
		return heightCm, true
	default:
		ok := true
		if heightFt < 4 || heightFt > 7 {
			e.set("heightFt", "Height must be between 4 and 7 feet.")
			ok = false
		}
		if heightIn < 0 || heightIn > 11 {
			e.set("heightIn", "Inches must be between 0 and 11.")
			ok = false
		}
		if !ok {
			return 0, false
		}
		return heightFt*30.48 + heightIn*2.54, true
	}
}

// bmiBand returns the band name for a BMI using the selected thresholds.
func bmiBand(bmi float64, asian bool) string {
	overweight := 25.0
	if asian {
		overweight = 23
	}
	obese := 30.0
	if asian {
		obese = 27.5
	}
	switch {
	case bmi < 18.5:
		return "underweight"
	case bmi < overweight:
		return "healthy"
	case bmi < obese:
		return "overweight"
	default:
		return "obese"
	}
}

// BMI implements the pregnancy BMI calculator.
func BMI(in BMIInput, _ Date) (BMIResult, error) {
	e := newValidationError()

	units, ok := normalizeUnits(e, in.Units)
	if !ok {
		return BMIResult{}, e.finish()
	}

	background := in.Background
	asian := false
	switch background {
	case "", "standard":
	case "asian":
		asian = true
	default:
		e.set("background", `Background must be "standard" or "asian".`)
		return BMIResult{}, e.finish()
	}

	heightCm, ok := canonicalHeight(e, units, in.HeightCm, in.HeightFt, in.HeightIn)
	if !ok {
		return BMIResult{}, e.finish()
	}

	var weightKg float64
	switch units {
	case "metric":
		if in.WeightKg < 30 || in.WeightKg > 300 {
			e.set("weightKg", "Weight must be between 30 and 300 kg.")
			return BMIResult{}, e.finish()
		}
		weightKg = in.WeightKg
	default:
		if in.WeightLb < 66 || in.WeightLb > 660 {
			e.set("weightLb", "Weight must be between 66 and 660 lb.")
			return BMIResult{}, e.finish()
		}
		weightKg = in.WeightLb * 0.45359237
	}

	metres := heightCm / 100
	bmi := weightKg / (metres * metres)
	overweight := 25.0
	if asian {
		overweight = 23
	}
	healthyMin := 18.5 * metres * metres
	healthyMax := (overweight - 0.1) * metres * metres

	return BMIResult{
		BMI:          round1(bmi),
		Band:         bmiBand(bmi, asian),
		HealthyMinKg: round1(healthyMin),
		HealthyMaxKg: round1(healthyMax),
		HealthyMinLb: int(math.Round(healthyMin * lbPerKg)),
		HealthyMaxLb: int(math.Round(healthyMax * lbPerKg)),
		Disclaimer:   bmiDisclaimer,
	}, nil
}

// ---------------------------------------------------------------------------
// Weight gain

// WeightGainInput is the request for 5.5.12.
type WeightGainInput struct {
	Units          string  `json:"units"`
	HeightCm       float64 `json:"heightCm"`
	HeightFt       float64 `json:"heightFt"`
	HeightIn       float64 `json:"heightIn"`
	PrePregnancyKg float64 `json:"prePregnancyKg"`
	CurrentKg      float64 `json:"currentKg"`
	PrePregnancyLb float64 `json:"prePregnancyLb"`
	CurrentLb      float64 `json:"currentLb"`
	Week           int     `json:"week"`
	Expecting      string  `json:"expecting"`
}

// WeightRange is a low/high weight value in kilograms.
type WeightRange struct {
	Low  float64 `json:"low"`
	High float64 `json:"high"`
}

// WeightGainResult is the response for 5.5.12.
type WeightGainResult struct {
	BMI            float64      `json:"bmi"`
	Band           string       `json:"band"`
	PrePregnancyKg float64      `json:"prePregnancyKg"`
	CurrentKg      float64      `json:"currentKg"`
	GainKg         float64      `json:"gainKg"`
	GainLb         int          `json:"gainLb"`
	TypicalByWeek  *WeightRange `json:"typicalByWeek,omitempty"`
	TypicalTotal   *WeightRange `json:"typicalTotal,omitempty"`
	Status         string       `json:"status"`
	Note           string       `json:"note,omitempty"`
}

type gainRange struct {
	low, high float64
}

var singletonGain = map[string]gainRange{
	"underweight": {12.5, 18},
	"normal":      {11.5, 16},
	"overweight":  {7, 11.5},
	"obese":       {5, 9},
}

var twinsGain = map[string]gainRange{
	"normal":     {16.8, 24.5},
	"overweight": {14.1, 22.7},
	"obese":      {11.3, 19.1},
}

// weightGainBand returns the band name used by the weight-gain table, where
// the healthy range is called "normal".
func weightGainBand(bmi float64) string {
	switch {
	case bmi < 18.5:
		return "underweight"
	case bmi < 25:
		return "normal"
	case bmi < 30:
		return "overweight"
	default:
		return "obese"
	}
}

// WeightGain implements the pregnancy weight-gain calculator.
func WeightGain(in WeightGainInput, _ Date) (WeightGainResult, error) {
	e := newValidationError()

	units, ok := normalizeUnits(e, in.Units)
	if !ok {
		return WeightGainResult{}, e.finish()
	}

	expecting := in.Expecting
	if expecting == "" {
		expecting = "one"
	}
	if expecting != "one" && expecting != "twins" {
		e.set("expecting", `Expecting must be "one" or "twins".`)
	}
	if in.Week < 1 || in.Week > 42 {
		e.set("week", "Week must be between 1 and 42.")
	}

	heightCm, ok := canonicalHeight(e, units, in.HeightCm, in.HeightFt, in.HeightIn)
	if !ok {
		return WeightGainResult{}, e.finish()
	}
	if err := e.finish(); err != nil {
		return WeightGainResult{}, err
	}

	var preKg, currentKg float64
	switch units {
	case "metric":
		if in.PrePregnancyKg < 30 || in.PrePregnancyKg > 300 {
			e.set("prePregnancyKg", "Pre-pregnancy weight must be between 30 and 300 kg.")
		}
		if in.CurrentKg < 30 || in.CurrentKg > 350 {
			e.set("currentKg", "Current weight must be between 30 and 350 kg.")
		}
		preKg, currentKg = in.PrePregnancyKg, in.CurrentKg
	default:
		if in.PrePregnancyLb < 66 || in.PrePregnancyLb > 660 {
			e.set("prePregnancyLb", "Pre-pregnancy weight must be between 66 and 660 lb.")
		}
		if in.CurrentLb < 66 || in.CurrentLb > 770 {
			e.set("currentLb", "Current weight must be between 66 and 770 lb.")
		}
		preKg, currentKg = in.PrePregnancyLb*0.45359237, in.CurrentLb*0.45359237
	}
	if err := e.finish(); err != nil {
		return WeightGainResult{}, err
	}

	metres := heightCm / 100
	bmi := preKg / (metres * metres)
	band := weightGainBand(bmi)

	gainKg := currentKg - preKg
	result := WeightGainResult{
		BMI:            round1(bmi),
		Band:           band,
		PrePregnancyKg: round1(preKg),
		CurrentKg:      round1(currentKg),
		GainKg:         round1(gainKg),
		GainLb:         int(math.Round(gainKg * lbPerKg)),
	}

	var total gainRange
	var hasTotal bool
	if expecting == "twins" {
		if band == "underweight" {
			result.Status = "unknown"
			result.Note = "No guideline for twins with this BMI"
		} else {
			total, hasTotal = twinsGain[band]
		}
	} else {
		total, hasTotal = singletonGain[band]
	}
	if hasTotal {
		result.TypicalTotal = &WeightRange{Low: round1(total.low), High: round1(total.high)}

		week := in.Week
		if week > 40 {
			week = 40
		}

		var low, high float64
		if week <= 13 {
			factor := float64(week) / 13
			low = 0.5 * factor
			high = 2 * factor
		} else {
			factor := float64(week-13) / 27
			if factor > 1 {
				factor = 1
			}
			low = 0.5 + (total.low-0.5)*factor
			high = 2 + (total.high-2)*factor
		}

		result.TypicalByWeek = &WeightRange{Low: round1(low), High: round1(high)}

		switch {
		case gainKg < low-0.05:
			result.Status = "below"
		case gainKg > high+0.05:
			result.Status = "above"
		default:
			result.Status = "within"
		}
	}

	return result, nil
}
