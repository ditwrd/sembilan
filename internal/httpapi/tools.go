package httpapi

import (
	"net/http"

	"github.com/labstack/echo/v5"

	"github.com/ditwrd/sembilan/internal/domain"
)

// tool adapts a pure domain function to a POST handler with strict JSON input.
func tool[In any, Out any](s *Server, fn func(In, domain.Date) (Out, error)) echo.HandlerFunc {
	return func(c *echo.Context) error {
		var input In
		if err := s.decodeJSON(c, &input); err != nil {
			return s.validationError(c, err)
		}
		result, err := fn(input, s.today())
		if err != nil {
			return s.domainError(c, err)
		}
		return c.JSON(http.StatusOK, result)
	}
}

func (s *Server) weekCalculator(c *echo.Context) error {
	var request struct {
		DueDate domain.Date `json:"dueDate"`
	}
	if err := s.decodeJSON(c, &request); err != nil {
		return s.validationError(c, err)
	}
	result, err := domain.WeekCalculator(request.DueDate, s.today())
	if err != nil {
		return s.domainError(c, err)
	}
	return c.JSON(http.StatusOK, result)
}

func (s *Server) dateLookup(c *echo.Context) error {
	var request struct {
		DueDate     domain.Date `json:"dueDate"`
		DateToCheck domain.Date `json:"dateToCheck"`
	}
	if err := s.decodeJSON(c, &request); err != nil {
		return s.validationError(c, err)
	}
	result, err := domain.DateLookup(request.DueDate, request.DateToCheck, s.today())
	if err != nil {
		return s.domainError(c, err)
	}
	return c.JSON(http.StatusOK, result)
}

func (s *Server) weeksToMonths(c *echo.Context) error {
	var request struct {
		Week int `json:"week"`
	}
	if err := s.decodeJSON(c, &request); err != nil {
		return s.validationError(c, err)
	}
	result, err := domain.WeeksToMonths(request.Week)
	if err != nil {
		return s.domainError(c, err)
	}
	return c.JSON(http.StatusOK, result)
}

func (s *Server) babySize(c *echo.Context) error {
	var request struct {
		Week    int          `json:"week"`
		DueDate *domain.Date `json:"dueDate"`
	}
	if err := s.decodeJSON(c, &request); err != nil {
		return s.validationError(c, err)
	}
	result, err := domain.BabySizeTool(request.Week, request.DueDate, s.today())
	if err != nil {
		return s.domainError(c, err)
	}
	return c.JSON(http.StatusOK, result)
}

func (s *Server) milestones(c *echo.Context) error {
	var request struct {
		DueDate domain.Date `json:"dueDate"`
	}
	if err := s.decodeJSON(c, &request); err != nil {
		return s.validationError(c, err)
	}
	result, err := domain.MilestoneTool(request.DueDate, s.today())
	if err != nil {
		return s.domainError(c, err)
	}
	return c.JSON(http.StatusOK, result)
}
