package httpapi

import (
	"net/http"

	"github.com/labstack/echo/v5"

	"github.com/ditwrd/sembilan/internal/domain"
)

func (s *Server) getCalendar(c *echo.Context) error {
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

	body := []byte(domain.BuildCalendar(dueDate))
	header := c.Response().Header()
	header.Set("Content-Disposition", `attachment; filename="sembilan.ics"`)
	header.Set("Cache-Control", "no-store")
	return c.Blob(http.StatusOK, "text/calendar; charset=utf-8", body)
}
