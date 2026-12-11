package domain

import "testing"

func TestBabySizeForWeek(t *testing.T) {
	t.Parallel()
	tests := []struct {
		name      string
		week      int
		wantNil   bool
		wantWeek  int
		wantLabel string
		wantSize  string
	}{
		{name: "week 3 is nil", week: 3, wantNil: true},
		{name: "week 0 is nil", week: 0, wantNil: true},
		{name: "negative is nil", week: -2, wantNil: true},
		{name: "week 4", week: 4, wantWeek: 4, wantLabel: "Poppy seed", wantSize: "1–2mm"},
		{name: "week 14 switches to head-to-heel", week: 14, wantWeek: 14, wantLabel: "Nectarine", wantSize: "14.7cm"},
		{name: "week 20", week: 20, wantWeek: 20, wantLabel: "Banana", wantSize: "25.6cm"},
		{name: "week 40", week: 40, wantWeek: 40, wantLabel: "Pumpkin", wantSize: "51.2cm"},
		{name: "week 41 clamps to 40", week: 41, wantWeek: 40, wantLabel: "Pumpkin", wantSize: "51.2cm"},
		{name: "week 100 clamps to 40", week: 100, wantWeek: 40, wantLabel: "Pumpkin", wantSize: "51.2cm"},
	}
	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			got := BabySizeForWeek(tt.week)
			if tt.wantNil {
				if got != nil {
					t.Fatalf("BabySizeForWeek(%d) = %+v, want nil", tt.week, got)
				}
				return
			}
			if got == nil {
				t.Fatalf("BabySizeForWeek(%d) = nil, want week %d", tt.week, tt.wantWeek)
			}
			if got.Week != tt.wantWeek || got.Label != tt.wantLabel || got.Size != tt.wantSize {
				t.Fatalf("BabySizeForWeek(%d) = %+v, want {%d %q %q}", tt.week, got, tt.wantWeek, tt.wantLabel, tt.wantSize)
			}
		})
	}
}

func TestMonthForWeek(t *testing.T) {
	t.Parallel()
	tests := []struct {
		week          int
		wantMonth     int
		wantTrimester int
		wantOK        bool
	}{
		{week: 0, wantOK: false},
		{week: 41, wantOK: false},
		{week: 1, wantMonth: 1, wantTrimester: 1, wantOK: true},
		{week: 4, wantMonth: 1, wantTrimester: 1, wantOK: true},
		{week: 5, wantMonth: 2, wantTrimester: 1, wantOK: true},
		{week: 9, wantMonth: 3, wantTrimester: 1, wantOK: true},
		{week: 13, wantMonth: 3, wantTrimester: 1, wantOK: true},
		{week: 14, wantMonth: 4, wantTrimester: 2, wantOK: true},
		{week: 18, wantMonth: 5, wantTrimester: 2, wantOK: true},
		{week: 22, wantMonth: 5, wantTrimester: 2, wantOK: true},
		{week: 23, wantMonth: 6, wantTrimester: 2, wantOK: true},
		{week: 27, wantMonth: 6, wantTrimester: 2, wantOK: true},
		{week: 28, wantMonth: 7, wantTrimester: 3, wantOK: true},
		{week: 32, wantMonth: 8, wantTrimester: 3, wantOK: true},
		{week: 36, wantMonth: 9, wantTrimester: 3, wantOK: true},
		{week: 40, wantMonth: 9, wantTrimester: 3, wantOK: true},
	}
	for _, tt := range tests {
		month, trimester, ok := MonthForWeek(tt.week)
		if ok != tt.wantOK || month != tt.wantMonth || trimester != tt.wantTrimester {
			t.Fatalf("MonthForWeek(%d) = (%d, %d, %v), want (%d, %d, %v)",
				tt.week, month, trimester, ok, tt.wantMonth, tt.wantTrimester, tt.wantOK)
		}
	}
}

func TestTrimesterFor(t *testing.T) {
	t.Parallel()
	tests := []struct {
		week         int
		wantIndex    int
		wantLabel    string
		wantShort    string
		wantProgress float64
	}{
		{week: 1, wantIndex: 1, wantLabel: "First trimester", wantShort: "T1", wantProgress: 0},
		{week: 13, wantIndex: 1, wantLabel: "First trimester", wantShort: "T1", wantProgress: 92.3},
		{week: 14, wantIndex: 2, wantLabel: "Second trimester", wantShort: "T2", wantProgress: 0},
		{week: 22, wantIndex: 2, wantLabel: "Second trimester", wantShort: "T2", wantProgress: 57.1},
		{week: 27, wantIndex: 2, wantLabel: "Second trimester", wantShort: "T2", wantProgress: 92.9},
		{week: 28, wantIndex: 3, wantLabel: "Third trimester", wantShort: "T3", wantProgress: 0},
		{week: 40, wantIndex: 3, wantLabel: "Third trimester", wantShort: "T3", wantProgress: 92.3},
	}
	for _, tt := range tests {
		got := trimesterFor(tt.week)
		if got.Index != tt.wantIndex || got.Label != tt.wantLabel || got.ShortLabel != tt.wantShort || got.Progress != tt.wantProgress {
			t.Fatalf("trimesterFor(%d) = %+v, want {%d %q %q %v}",
				tt.week, got, tt.wantIndex, tt.wantLabel, tt.wantShort, tt.wantProgress)
		}
	}
}
