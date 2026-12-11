package domain

import (
	"encoding/json"
	"testing"
)

func mustDate(t *testing.T, s string) Date {
	t.Helper()
	d, err := ParseDate(s)
	if err != nil {
		t.Fatalf("ParseDate(%q): %v", s, err)
	}
	return d
}

func TestParseDate(t *testing.T) {
	t.Parallel()
	tests := []struct {
		name    string
		input   string
		want    string
		wantErr bool
	}{
		{name: "valid", input: "2026-10-08", want: "2026-10-08"},
		{name: "leap day", input: "2028-02-29", want: "2028-02-29"},
		{name: "not padded", input: "2026-1-1", wantErr: true},
		{name: "slashes", input: "2026/01/01", wantErr: true},
		{name: "empty", input: "", wantErr: true},
		{name: "timestamp", input: "2026-01-01T00:00:00Z", wantErr: true},
		{name: "leading space", input: " 2026-01-01", wantErr: true},
		{name: "trailing text", input: "2026-01-01x", wantErr: true},
		{name: "invalid day", input: "2026-02-30", wantErr: true},
	}
	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			got, err := ParseDate(tt.input)
			if tt.wantErr {
				if err == nil {
					t.Fatalf("ParseDate(%q) = %v, want error", tt.input, got)
				}
				return
			}
			if err != nil {
				t.Fatalf("ParseDate(%q) unexpected error: %v", tt.input, err)
			}
			if got.String() != tt.want {
				t.Fatalf("ParseDate(%q) = %q, want %q", tt.input, got.String(), tt.want)
			}
			if got.Hour() != 0 || got.Minute() != 0 || got.Second() != 0 {
				t.Fatalf("date %v is not normalized to midnight", got)
			}
		})
	}
}

func TestDateArithmetic(t *testing.T) {
	t.Parallel()
	base := mustDate(t, "2026-01-01")

	if got := base.AddDays(-1).String(); got != "2025-12-31" {
		t.Fatalf("AddDays(-1) = %s, want 2025-12-31", got)
	}
	if got := base.AddDays(280).String(); got != "2026-10-08" {
		t.Fatalf("AddDays(280) = %s, want 2026-10-08", got)
	}

	due := mustDate(t, "2026-10-08")
	if got := due.DaysBetween(base); got != 280 {
		t.Fatalf("DaysBetween = %d, want 280", got)
	}
	if got := base.DaysBetween(due); got != -280 {
		t.Fatalf("negative DaysBetween = %d, want -280", got)
	}
	if got := base.DaysBetween(base); got != 0 {
		t.Fatalf("same-day DaysBetween = %d, want 0", got)
	}
}

func TestDateJSON(t *testing.T) {
	t.Parallel()
	original := mustDate(t, "2026-06-01")

	encoded, err := json.Marshal(original)
	if err != nil {
		t.Fatalf("Marshal: %v", err)
	}
	if string(encoded) != `"2026-06-01"` {
		t.Fatalf("Marshal = %s, want \"2026-06-01\"", encoded)
	}

	var decoded Date
	if err := json.Unmarshal(encoded, &decoded); err != nil {
		t.Fatalf("Unmarshal: %v", err)
	}
	if !decoded.Equal(original.Time) {
		t.Fatalf("round trip = %v, want %v", decoded, original)
	}

	if err := json.Unmarshal([]byte(`"2026-6-1"`), &decoded); err == nil {
		t.Fatal("Unmarshal accepted a non-strict date")
	}
	if err := json.Unmarshal([]byte(`20260601`), &decoded); err == nil {
		t.Fatal("Unmarshal accepted a non-string date")
	}
}

func TestDateZero(t *testing.T) {
	t.Parallel()
	var zero Date
	if !zero.IsZero() {
		t.Fatal("zero Date is not IsZero")
	}
	if mustDate(t, "2026-01-01").IsZero() {
		t.Fatal("non-zero Date reports IsZero")
	}
}
