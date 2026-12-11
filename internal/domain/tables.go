package domain

// Baby sizes are the upstream display strings, copied verbatim. They are not
// numeric lengths and must not be reformatted.

// BabySize is the comparison object for one medical week.
type BabySize struct {
	Week  int    `json:"week"`
	Label string `json:"label"`
	Size  string `json:"size"`
}

// babySizes holds weeks 4-40, indexed by week.
var babySizes = map[int]BabySize{
	4:  {Week: 4, Label: "Poppy seed", Size: "1–2mm"},
	5:  {Week: 5, Label: "Sesame seed", Size: "2mm"},
	6:  {Week: 6, Label: "Lentil", Size: "4–6mm"},
	7:  {Week: 7, Label: "Blueberry", Size: "1cm"},
	8:  {Week: 8, Label: "Raspberry", Size: "1.6cm"},
	9:  {Week: 9, Label: "Cherry", Size: "2.3cm"},
	10: {Week: 10, Label: "Strawberry", Size: "3cm"},
	11: {Week: 11, Label: "Lime", Size: "4.1cm"},
	12: {Week: 12, Label: "Plum", Size: "5.4cm"},
	13: {Week: 13, Label: "Lemon", Size: "7.4cm"},
	14: {Week: 14, Label: "Nectarine", Size: "14.7cm"},
	15: {Week: 15, Label: "Pear", Size: "16.7cm"},
	16: {Week: 16, Label: "Avocado", Size: "18.6cm"},
	17: {Week: 17, Label: "Pomegranate", Size: "20.4cm"},
	18: {Week: 18, Label: "Sweet potato", Size: "22.2cm"},
	19: {Week: 19, Label: "Mango", Size: "24cm"},
	20: {Week: 20, Label: "Banana", Size: "25.6cm"},
	21: {Week: 21, Label: "Carrot", Size: "26.7cm"},
	22: {Week: 22, Label: "Papaya", Size: "28cm"},
	23: {Week: 23, Label: "Coconut", Size: "29cm"},
	24: {Week: 24, Label: "Corn on the cob", Size: "30cm"},
	25: {Week: 25, Label: "Cauliflower", Size: "34.6cm"},
	26: {Week: 26, Label: "Lettuce head", Size: "35.6cm"},
	27: {Week: 27, Label: "Head of broccoli", Size: "36.6cm"},
	28: {Week: 28, Label: "Aubergine / eggplant", Size: "37.6cm"},
	29: {Week: 29, Label: "Butternut squash", Size: "38.6cm"},
	30: {Week: 30, Label: "Cabbage", Size: "39.9cm"},
	31: {Week: 31, Label: "Bunch of asparagus", Size: "41.1cm"},
	32: {Week: 32, Label: "Pineapple", Size: "42.4cm"},
	33: {Week: 33, Label: "Celery bunch", Size: "43.7cm"},
	34: {Week: 34, Label: "Cantaloupe melon", Size: "45cm"},
	35: {Week: 35, Label: "Honeydew melon", Size: "46.2cm"},
	36: {Week: 36, Label: "Romaine lettuce", Size: "47.4cm"},
	37: {Week: 37, Label: "Swiss chard bunch", Size: "48.6cm"},
	38: {Week: 38, Label: "Leek", Size: "49.8cm"},
	39: {Week: 39, Label: "Watermelon slice", Size: "50.7cm"},
	40: {Week: 40, Label: "Pumpkin", Size: "51.2cm"},
}

// milestoneSpec is one upstream milestone offset from the LMP.
type milestoneSpec struct {
	ID     string
	Label  string
	Offset int
}

// milestoneSpecs is ordered by offset. The two week-20 entries intentionally
// share a date; halfway sorts before anomaly-scan.
var milestoneSpecs = []milestoneSpec{
	{ID: "start", Label: "Start of pregnancy", Offset: 0},
	{ID: "dating-scan", Label: "Dating scan window", Offset: 77},
	{ID: "end-t1", Label: "End of first trimester", Offset: 84},
	{ID: "halfway", Label: "Halfway point", Offset: 133},
	{ID: "anomaly-scan", Label: "Mid-pregnancy scan window", Offset: 133},
	{ID: "start-t3", Label: "Start of third trimester", Offset: 189},
	{ID: "early-term", Label: "Early term", Offset: 252},
	{ID: "full-term", Label: "Full term", Offset: 266},
	{ID: "due-date", Label: "Due date", Offset: 280},
}

// monthRange maps a medical week to its month and trimester.
type monthRange struct {
	FirstWeek, LastWeek int
	Month               int
	Trimester           int
}

var monthRanges = []monthRange{
	{1, 4, 1, 1},
	{5, 8, 2, 1},
	{9, 13, 3, 1},
	{14, 17, 4, 2},
	{18, 22, 5, 2},
	{23, 27, 6, 2},
	{28, 31, 7, 3},
	{32, 35, 8, 3},
	{36, 40, 9, 3},
}

// Segment is one trimester's week span.
type Segment struct {
	Trimester int `json:"trimester"`
	StartWeek int `json:"startWeek"`
	EndWeek   int `json:"endWeek"`
}

var trimesterSegments = []Segment{
	{Trimester: 1, StartWeek: 1, EndWeek: 13},
	{Trimester: 2, StartWeek: 14, EndWeek: 27},
	{Trimester: 3, StartWeek: 28, EndWeek: 40},
}

// PregnancyWeek is the first day of a medical week relative to the LMP.
func firstDayOfMedicalWeek(week int) int {
	return (week - 1) * 7
}
