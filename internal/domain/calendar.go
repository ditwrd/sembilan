package domain

import (
	"fmt"
	"strings"
)

// icsStamp is a fixed DTSTAMP so calendar output is deterministic.
const icsStamp = "19700101T000000Z"

// icsDate formats a civil date as YYYYMMDD for iCalendar.
func icsDate(d Date) string {
	return d.Format("20060102")
}

// escapeICSText escapes commas, semicolons, backslashes, and newlines in an
// iCalendar text value.
func escapeICSText(s string) string {
	var b strings.Builder
	b.Grow(len(s) + 8)
	for _, r := range s {
		switch r {
		case '\\':
			b.WriteString(`\\`)
		case ';':
			b.WriteString(`\;`)
		case ',':
			b.WriteString(`\,`)
		case '\n':
			b.WriteString(`\n`)
		case '\r':
			// Folded CRLF pairs are not expected in these labels; drop CR.
		default:
			b.WriteRune(r)
		}
	}
	return b.String()
}

// BuildCalendar renders 40 weekly all-day events plus one due-date event.
func BuildCalendar(dueDate Date) string {
	lmp := LMPFromDueDate(dueDate)

	var b strings.Builder
	b.WriteString("BEGIN:VCALENDAR\r\n")
	b.WriteString("VERSION:2.0\r\n")
	b.WriteString("PRODID:-//sembilan//sembilan//EN\r\n")
	b.WriteString("CALSCALE:GREGORIAN\r\n")
	b.WriteString("METHOD:PUBLISH\r\n")
	b.WriteString("X-WR-CALNAME:sembilan\r\n")

	for week := 1; week <= 40; week++ {
		start := lmp.AddDays(firstDayOfMedicalWeek(week))
		trimester := trimesterFor(week).Label
		description := trimester
		if size := BabySizeForWeek(week); size != nil {
			description = fmt.Sprintf("%s · %s (%s)", trimester, size.Label, size.Size)
		}
		b.WriteString("BEGIN:VEVENT\r\n")
		fmt.Fprintf(&b, "UID:week-%d@sembilan\r\n", week)
		fmt.Fprintf(&b, "DTSTAMP:%s\r\n", icsStamp)
		fmt.Fprintf(&b, "DTSTART;VALUE=DATE:%s\r\n", icsDate(start))
		fmt.Fprintf(&b, "DTEND;VALUE=DATE:%s\r\n", icsDate(start.AddDays(1)))
		fmt.Fprintf(&b, "SUMMARY:%s\r\n", escapeICSText(fmt.Sprintf("sembilan · Week %d", week)))
		fmt.Fprintf(&b, "DESCRIPTION:%s\r\n", escapeICSText(description))
		b.WriteString("END:VEVENT\r\n")
	}

	b.WriteString("BEGIN:VEVENT\r\n")
	b.WriteString("UID:due-date@sembilan\r\n")
	fmt.Fprintf(&b, "DTSTAMP:%s\r\n", icsStamp)
	fmt.Fprintf(&b, "DTSTART;VALUE=DATE:%s\r\n", icsDate(dueDate))
	fmt.Fprintf(&b, "DTEND;VALUE=DATE:%s\r\n", icsDate(dueDate.AddDays(1)))
	b.WriteString("SUMMARY:sembilan · Due date\r\n")
	b.WriteString("DESCRIPTION:Expected due date\r\n")
	b.WriteString("END:VEVENT\r\n")

	b.WriteString("END:VCALENDAR\r\n")
	return b.String()
}
