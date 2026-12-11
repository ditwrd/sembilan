package domain

import (
	"encoding/json"
	"fmt"
	"time"
)

// dateLayout is the only accepted civil date representation.
const dateLayout = "2006-01-02"

// Date is a civil date normalized to UTC midnight. It never carries a
// time-of-day, and it is always formatted and parsed as YYYY-MM-DD.
type Date struct {
	time.Time
}

// ParseDate parses a strict YYYY-MM-DD civil date.
func ParseDate(s string) (Date, error) {
	t, err := time.Parse(dateLayout, s)
	if err != nil {
		return Date{}, fmt.Errorf("invalid date %q: expected YYYY-MM-DD", s)
	}
	return Date{t}, nil
}

// String formats the date as YYYY-MM-DD.
func (d Date) String() string {
	return d.Format(dateLayout)
}

// AddDays returns the date n days after d (n may be negative).
func (d Date) AddDays(n int) Date {
	return Date{d.AddDate(0, 0, n)}
}

// DaysBetween returns d - other in whole days.
func (d Date) DaysBetween(other Date) int {
	return int((d.Unix() - other.Unix()) / 86400)
}

// MarshalJSON encodes the date as a "YYYY-MM-DD" string.
func (d Date) MarshalJSON() ([]byte, error) {
	return json.Marshal(d.String())
}

// UnmarshalJSON decodes a "YYYY-MM-DD" string.
func (d *Date) UnmarshalJSON(b []byte) error {
	var s string
	if err := json.Unmarshal(b, &s); err != nil {
		return err
	}
	parsed, err := ParseDate(s)
	if err != nil {
		return err
	}
	*d = parsed
	return nil
}

// IsZero reports whether the date is the zero value.
func (d Date) IsZero() bool {
	return d.Time.IsZero()
}
