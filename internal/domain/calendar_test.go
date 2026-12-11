package domain

import (
	"strings"
	"testing"
)

func TestBuildCalendar(t *testing.T) {
	t.Parallel()
	ics := BuildCalendar(mustDate(t, "2026-10-08"))

	if got := strings.Count(ics, "BEGIN:VEVENT"); got != 41 {
		t.Fatalf("VEVENT count = %d, want 41", got)
	}
	if got := strings.Count(ics, "END:VEVENT"); got != 41 {
		t.Fatalf("END:VEVENT count = %d, want 41", got)
	}
	if !strings.HasPrefix(ics, "BEGIN:VCALENDAR\r\n") {
		t.Fatal("calendar does not start with BEGIN:VCALENDAR")
	}
	if !strings.HasSuffix(ics, "END:VCALENDAR\r\n") {
		t.Fatal("calendar does not end with END:VCALENDAR")
	}

	checks := []string{
		"UID:week-1@sembilan\r\n",
		"UID:week-40@sembilan\r\n",
		"UID:due-date@sembilan\r\n",
		"DTSTART;VALUE=DATE:20260101\r\n",
		"DTEND;VALUE=DATE:20260102\r\n",
		"SUMMARY:sembilan · Week 1\r\n",
		"DTSTART;VALUE=DATE:20261008\r\n",
		"DTEND;VALUE=DATE:20261009\r\n",
		"SUMMARY:sembilan · Due date\r\n",
		"DESCRIPTION:Third trimester · Pumpkin (51.2cm)\r\n",
	}
	for _, check := range checks {
		if !strings.Contains(ics, check) {
			t.Errorf("calendar missing %q", check)
		}
	}

	if strings.Contains(ics, "\n\n") {
		t.Error("calendar contains a blank line (bare LF)")
	}
}

func TestEscapeICSText(t *testing.T) {
	t.Parallel()
	got := escapeICSText("a,b;c\\d\ne")
	want := `a\,b\;c\\d\ne`
	if got != want {
		t.Fatalf("escapeICSText = %q, want %q", got, want)
	}
}
