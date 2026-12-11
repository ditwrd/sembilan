package httpapi

import (
	"net/http"
	"runtime/debug"
	"strconv"
	"strings"
	"time"

	"github.com/labstack/echo/v5"
)

const contentSecurityPolicy = "default-src 'self'; base-uri 'none'; form-action 'self'; " +
	"frame-ancestors 'none'; object-src 'none'; script-src 'self'; " +
	"style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; " +
	"connect-src 'self'; manifest-src 'self'; worker-src 'self'"

func (s *Server) requestID(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c *echo.Context) error {
		id := c.Request().Header.Get("X-Request-Id")
		if id == "" {
			id = newRequestID()
		}
		c.Response().Header().Set("X-Request-Id", id)
		c.Set(requestIDKey, id)
		return next(c)
	}
}

// logRequests writes one structured line per request. It logs the resolved IP
// on login attempts and never logs passwords, cookies, headers, or bodies.
func (s *Server) logRequests(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c *echo.Context) error {
		start := time.Now()
		err := next(c)
		_, status := echo.ResolveResponseStatus(c.Response(), err)

		req := c.Request()
		attrs := []any{
			"method", req.Method,
			"path", req.URL.Path,
			"status", status,
			"duration", time.Since(start),
			"request_id", requestID(c),
		}
		if req.URL.Path == "/api/login" {
			attrs = append(attrs, "ip", s.clientIP(req), "user_agent", req.UserAgent())
		}
		if status >= 500 {
			attrs = append(attrs, "error", err)
		}
		s.logger.Info("request", attrs...)
		return err
	}
}

func (s *Server) securityHeaders(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c *echo.Context) error {
		h := c.Response().Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
		h.Set("Cross-Origin-Opener-Policy", "same-origin")
		h.Set("Cross-Origin-Resource-Policy", "same-origin")
		h.Set("Content-Security-Policy", contentSecurityPolicy)
		if s.cfg.CookieSecure {
			h.Set("Strict-Transport-Security", "max-age=31536000")
		}
		return next(c)
	}
}

func (s *Server) cacheControl(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c *echo.Context) error {
		path := c.Request().URL.Path
		if path == "/api" || strings.HasPrefix(path, "/api/") {
			c.Response().Header().Set("Cache-Control", "no-store")
		}
		return next(c)
	}
}

// originCheck rejects cross-origin mutations when the browser sends an Origin
// header. An absent Origin is allowed (curl, same-origin form-less POST).
func (s *Server) originCheck(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c *echo.Context) error {
		switch c.Request().Method {
		case http.MethodPost, http.MethodPut, http.MethodDelete:
		default:
			return next(c)
		}

		origin := c.Request().Header.Get("Origin")
		if origin == "" {
			return next(c)
		}
		if _, ok := s.origins[origin]; !ok {
			return s.writeError(c, http.StatusForbidden, "forbidden", "Request origin is not allowed.", nil)
		}
		return next(c)
	}
}

// recoverPanics converts a panic into a sanitized 500 response.
func (s *Server) recoverPanics(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c *echo.Context) (err error) {
		defer func() {
			if recovered := recover(); recovered != nil {
				s.logger.Error("panic recovered",
					"panic", recovered,
					"stack", string(debug.Stack()),
					"request_id", requestID(c),
					"method", c.Request().Method,
					"path", c.Request().URL.Path,
				)
				err = echo.NewHTTPError(http.StatusInternalServerError, "internal")
			}
		}()
		return next(c)
	}
}

// bodyLimit rejects oversized bodies before they are read.
func (s *Server) bodyLimit(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c *echo.Context) error {
		if c.Request().ContentLength > bodyLimitBytes {
			return echo.NewHTTPError(http.StatusRequestEntityTooLarge, "request body too large")
		}
		c.Request().Body = http.MaxBytesReader(c.Response(), c.Request().Body, bodyLimitBytes)
		return next(c)
	}
}

// retryAfterHeader formats a positive number of seconds.
func retryAfterHeader(seconds int) string {
	if seconds < 1 {
		seconds = 1
	}
	return strconv.Itoa(seconds)
}
