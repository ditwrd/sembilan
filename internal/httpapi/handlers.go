package httpapi

import (
	"fmt"
	"net/http"
	"time"

	"github.com/labstack/echo/v5"

	"github.com/ditwrd/sembilan/internal/domain"
)

// demoDaysAhead is how far from today the read-only demo due date sits.
const demoDaysAhead = 168

// demoRequested reports whether the request asked for the read-only demo
// payload. Only the exact value "1" enables it; every other value behaves
// exactly like a normal request.
func demoRequested(c *echo.Context) bool {
	return c.QueryParam("demo") == "1"
}

// demoDueDate returns the sample due date for the read-only demo.
func demoDueDate(today domain.Date) domain.Date {
	return today.AddDays(demoDaysAhead)
}

func (s *Server) getState(c *echo.Context) error {
	if demoRequested(c) {
		return c.JSON(http.StatusOK, s.demoState())
	}
	state, err := s.loadState(c.Request().Context())
	if err != nil {
		return s.internalError(c, err)
	}
	return c.JSON(http.StatusOK, state)
}

// demoState builds the demo state reply without touching the store. It has the
// real state shape; the settings object additionally names the demo mode.
func (s *Server) demoState() demoStateResponse {
	today := s.today()
	dueDate := demoDueDate(today)
	progress := domain.ComputeProgress(dueDate, today)
	return demoStateResponse{
		Settings: demoSettingsResponse{
			DueDate:   dueDate.String(),
			UpdatedAt: s.now().UTC(),
			Mode:      "due_date",
		},
		Today:    today.String(),
		Timezone: s.cfg.Timezone.String(),
		Progress: &progress,
	}
}

// demoSettingsResponse mirrors the real settings shape and names the demo mode.
type demoSettingsResponse struct {
	DueDate   string    `json:"dueDate"`
	UpdatedAt time.Time `json:"updatedAt"`
	Mode      string    `json:"mode"`
}

// demoStateResponse mirrors stateResponse for the read-only demo.
type demoStateResponse struct {
	Settings demoSettingsResponse `json:"settings"`
	Today    string               `json:"today"`
	Timezone string               `json:"timezone"`
	Progress *domain.Progress     `json:"progress"`
}

func (s *Server) getSettings(c *echo.Context) error {
	settings, err := s.store.Get(c.Request().Context())
	if err != nil {
		return s.internalError(c, err)
	}
	response := struct {
		Settings *settingsResponse `json:"settings"`
	}{}
	if settings != nil {
		response.Settings = &settingsResponse{
			DueDate:   settings.DueDate,
			UpdatedAt: settings.UpdatedAt.UTC(),
		}
	}
	return c.JSON(http.StatusOK, response)
}

type settingsRequest struct {
	Mode    string `json:"mode"`
	DueDate string `json:"dueDate"`
	LMP     string `json:"lmp"`
	Weeks   int    `json:"weeks"`
	Days    int    `json:"days"`
}

// putSettings accepts exactly one mode and stores only the computed due date.
func (s *Server) putSettings(c *echo.Context) error {
	var request settingsRequest
	if err := s.decodeJSON(c, &request); err != nil {
		return s.validationError(c, err)
	}

	today := s.today()
	var dueDate domain.Date

	switch request.Mode {
	case "due_date":
		fields := map[string]string{}
		if request.DueDate == "" {
			fields["dueDate"] = "Due date is required."
		} else if parsed, err := domain.ParseDate(request.DueDate); err != nil {
			fields["dueDate"] = "Due date must be a valid YYYY-MM-DD date."
		} else if minDate, maxDate := today.AddDays(-280), today.AddDays(280); parsed.Before(minDate.Time) || parsed.After(maxDate.Time) {
			fields["dueDate"] = fmt.Sprintf("Due date must be between %s and %s.", minDate, maxDate)
		} else {
			dueDate = parsed
		}
		if len(fields) > 0 {
			return s.writeError(c, http.StatusBadRequest, "validation", "Check the highlighted fields.", fields)
		}
	case "lmp", "weeks":
		input := domain.DueDateInput{Mode: request.Mode, Weeks: request.Weeks, Days: request.Days}
		if request.Mode == "lmp" {
			if request.LMP == "" {
				return s.writeError(c, http.StatusBadRequest, "validation", "Check the highlighted fields.", map[string]string{
					"lmp": "LMP date is required.",
				})
			}
			parsed, err := domain.ParseDate(request.LMP)
			if err != nil {
				return s.writeError(c, http.StatusBadRequest, "validation", "Check the highlighted fields.", map[string]string{
					"lmp": "LMP date must be a valid YYYY-MM-DD date.",
				})
			}
			input.LMP = parsed
		}
		result, err := domain.DueDateTool(input, today)
		if err != nil {
			return s.domainError(c, err)
		}
		dueDate = result.DueDate
	default:
		return s.writeError(c, http.StatusBadRequest, "validation", "Check the highlighted fields.", map[string]string{
			"mode": `Mode must be "due_date", "lmp", or "weeks".`,
		})
	}

	if _, err := s.store.Upsert(c.Request().Context(), dueDate.String(), s.now()); err != nil {
		return s.internalError(c, err)
	}

	state, err := s.loadState(c.Request().Context())
	if err != nil {
		return s.internalError(c, err)
	}
	return c.JSON(http.StatusOK, state)
}

func (s *Server) deleteSettings(c *echo.Context) error {
	if err := s.store.Reset(c.Request().Context()); err != nil {
		return s.internalError(c, err)
	}
	return c.NoContent(http.StatusNoContent)
}

func (s *Server) getTimeline(c *echo.Context) error {
	if demoRequested(c) {
		today := s.today()
		return c.JSON(http.StatusOK, domain.BuildTimeline(demoDueDate(today), today))
	}
	settings, err := s.store.Get(c.Request().Context())
	if err != nil {
		return s.internalError(c, err)
	}
	if settings == nil {
		return s.setupRequired(c)
	}
	dueDate, err := domain.ParseDate(settings.DueDate)
	if err != nil {
		return s.internalError(c, err)
	}
	return c.JSON(http.StatusOK, domain.BuildTimeline(dueDate, s.today()))
}
