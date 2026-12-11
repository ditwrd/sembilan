// Package httpapi exposes the sembilan HTTP API and serves the embedded SPA.
package httpapi

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"io/fs"
	"log/slog"
	"mime"
	"net"
	"net/http"
	"strings"
	"time"

	"github.com/gorilla/sessions"
	"github.com/labstack/echo/v5"

	"github.com/ditwrd/sembilan/internal/config"
	"github.com/ditwrd/sembilan/internal/domain"
	"github.com/ditwrd/sembilan/internal/store"
	"github.com/ditwrd/sembilan/internal/web"
)

const (
	bodyLimitBytes = 16 * 1024
	requestIDKey   = "request_id"
)

// Deps are the process-level dependencies of the HTTP API.
type Deps struct {
	Config  config.Config
	Store   *store.Store
	Logger  *slog.Logger
	Now     func() time.Time
	Version string
	Commit  string
	Dist    fs.FS
}

// Server owns the routing table and every HTTP behaviour.
type Server struct {
	cfg      config.Config
	store    *store.Store
	logger   *slog.Logger
	now      func() time.Time
	version  string
	commit   string
	dist     fs.FS
	sessions *sessions.CookieStore
	limiter  *loginLimiter
	origins  map[string]struct{}
	e        *echo.Echo
}

// New builds the Echo instance and registers every route.
func New(deps Deps) *Server {
	logger := deps.Logger
	if logger == nil {
		logger = slog.Default()
	}
	now := deps.Now
	if now == nil {
		now = time.Now
	}
	dist := deps.Dist
	if dist == nil {
		dist = web.Dist()
	}

	sessionStore := sessions.NewCookieStore([]byte(deps.Config.SessionSecret))
	sessionStore.Options = &sessions.Options{
		Path:     "/",
		MaxAge:   sessionMaxAge,
		HttpOnly: true,
		Secure:   deps.Config.CookieSecure,
		SameSite: http.SameSiteLaxMode,
	}
	// MaxAge also sets the securecookie codec's own expiry; without this the
	// signed value would still expire after the store's 30-day default.
	sessionStore.MaxAge(sessionMaxAge)

	origins := make(map[string]struct{}, len(deps.Config.Origins))
	for _, origin := range deps.Config.Origins {
		origins[origin] = struct{}{}
	}

	s := &Server{
		cfg:      deps.Config,
		store:    deps.Store,
		logger:   logger,
		now:      now,
		version:  deps.Version,
		commit:   deps.Commit,
		dist:     dist,
		sessions: sessionStore,
		limiter:  newLoginLimiter(),
		origins:  origins,
	}

	e := echo.New()
	e.Logger = logger
	e.HTTPErrorHandler = s.handleError
	e.Use(
		s.requestID,
		s.logRequests,
		s.recoverPanics,
		s.securityHeaders,
		s.cacheControl,
		s.bodyLimit,
		s.originCheck,
	)
	s.register(e)
	s.e = e
	return s
}

// Handler returns the root HTTP handler, including all middleware.
func (s *Server) Handler() http.Handler {
	return s.e
}

func (s *Server) register(e *echo.Echo) {
	e.GET("/healthz", s.health)
	e.GET("/readyz", s.ready)

	e.GET("/api/session", s.getSession)
	e.POST("/api/login", s.login)
	e.POST("/api/logout", s.logout, s.requireAuth)

	e.GET("/api/settings", s.getSettings, s.requireAuth)
	e.PUT("/api/settings", s.putSettings, s.requireAuth)
	e.DELETE("/api/settings", s.deleteSettings, s.requireAuth)
	e.GET("/api/state", s.getState, s.requireAuth)
	e.GET("/api/timeline", s.getTimeline, s.requireAuth)
	e.GET("/api/calendar.ics", s.getCalendar, s.requireAuth)

	e.POST("/api/tools/ovulation", tool(s, domain.Ovulation), s.requireAuth)
	e.POST("/api/tools/conception", tool(s, domain.Conception), s.requireAuth)
	e.POST("/api/tools/due-date", tool(s, domain.DueDateTool), s.requireAuth)
	e.POST("/api/tools/ivf", tool(s, domain.IVF), s.requireAuth)
	e.POST("/api/tools/crl", tool(s, domain.CRL), s.requireAuth)
	e.POST("/api/tools/week", s.weekCalculator, s.requireAuth)
	e.POST("/api/tools/date-lookup", s.dateLookup, s.requireAuth)
	e.POST("/api/tools/weeks-to-months", s.weeksToMonths, s.requireAuth)
	e.POST("/api/tools/baby-size", s.babySize, s.requireAuth)
	e.POST("/api/tools/milestones", s.milestones, s.requireAuth)
	e.POST("/api/tools/bmi", tool(s, domain.BMI), s.requireAuth)
	e.POST("/api/tools/weight-gain", tool(s, domain.WeightGain), s.requireAuth)

	// Unknown API paths stay JSON, never the SPA, and still require auth.
	e.GET("/api/*", s.apiNotFound, s.requireAuth)
	// Static files and the SPA fallback.
	e.GET("/*", s.serveStatic)
	e.RouteNotFound("/*", s.routeNotFound)
}

// today returns the civil date of the injected clock in APP_TIMEZONE.
func (s *Server) today() domain.Date {
	t := s.now().In(s.cfg.Timezone)
	return domain.Date{Time: time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, time.UTC)}
}

// ---------------------------------------------------------------------------
// Health

func (s *Server) health(c *echo.Context) error {
	return c.String(http.StatusOK, "ok")
}

func (s *Server) ready(c *echo.Context) error {
	if err := s.store.Ping(c.Request().Context()); err != nil {
		s.logger.Error("readiness check failed", "error", err)
		return c.String(http.StatusServiceUnavailable, "unavailable")
	}
	return c.String(http.StatusOK, "ok")
}

// ---------------------------------------------------------------------------
// Error envelope

type errorBody struct {
	Code    string            `json:"code"`
	Message string            `json:"message"`
	Fields  map[string]string `json:"fields,omitempty"`
}

type errorEnvelope struct {
	Error errorBody `json:"error"`
}

func (s *Server) writeError(c *echo.Context, status int, code, message string, fields map[string]string) error {
	return c.JSON(status, errorEnvelope{Error: errorBody{
		Code:    code,
		Message: message,
		Fields:  fields,
	}})
}

func (s *Server) validationError(c *echo.Context, err error) error {
	var ve *domain.ValidationError
	if errors.As(err, &ve) {
		return s.writeError(c, http.StatusBadRequest, "validation", "Check the highlighted fields.", ve.Fields)
	}
	return s.internalError(c, err)
}

func (s *Server) domainError(c *echo.Context, err error) error {
	var ve *domain.ValidationError
	if errors.As(err, &ve) {
		return s.writeError(c, http.StatusBadRequest, "validation", "Check the highlighted fields.", ve.Fields)
	}
	return s.internalError(c, err)
}

func (s *Server) internalError(c *echo.Context, err error) error {
	s.logger.Error("request failed",
		"error", err,
		"request_id", requestID(c),
		"method", c.Request().Method,
		"path", c.Request().URL.Path,
	)
	return s.writeError(c, http.StatusInternalServerError, "internal", "Something went wrong.", nil)
}

func (s *Server) unauthorized(c *echo.Context) error {
	return s.writeError(c, http.StatusUnauthorized, "unauthorized", "Authentication required.", nil)
}

func (s *Server) setupRequired(c *echo.Context) error {
	return s.writeError(c, http.StatusConflict, "setup_required", "Set your due date first.", nil)
}

func (s *Server) apiNotFound(c *echo.Context) error {
	return s.writeError(c, http.StatusNotFound, "not_found", "Not found.", nil)
}

func (s *Server) routeNotFound(c *echo.Context) error {
	path := c.Request().URL.Path
	if path == "/api" || strings.HasPrefix(path, "/api/") {
		if !s.authenticated(c) {
			return s.unauthorized(c)
		}
		return s.apiNotFound(c)
	}
	return s.serveStatic(c)
}

// handleError is the centralized Echo error handler. It never exposes internal
// errors, SQL, or stack traces.
func (s *Server) handleError(c *echo.Context, err error) {
	if response, err := echo.UnwrapResponse(c.Response()); err == nil && response.Committed {
		return
	}
	status := http.StatusInternalServerError
	code := "internal"
	message := "Something went wrong."

	var he *echo.HTTPError
	if errors.As(err, &he) {
		status = he.Code
		switch status {
		case http.StatusBadRequest:
			code, message = "validation", "Check the request."
		case http.StatusUnauthorized:
			code, message = "unauthorized", "Authentication required."
		case http.StatusForbidden:
			code, message = "forbidden", "Request origin is not allowed."
		case http.StatusNotFound:
			code, message = "not_found", "Not found."
		case http.StatusMethodNotAllowed:
			code, message = "not_found", "Not found."
		case http.StatusRequestEntityTooLarge:
			code, message = "validation", "Request body is too large."
		case http.StatusTooManyRequests:
			code, message = "rate_limited", "Too many attempts. Try again later."
		default:
			if status < 500 {
				code, message = "validation", "Bad request."
			} else {
				status = http.StatusInternalServerError
			}
		}
	}

	if status >= 500 {
		s.logger.Error("request failed",
			"error", err,
			"request_id", requestID(c),
			"method", c.Request().Method,
			"path", c.Request().URL.Path,
		)
	}
	_ = s.writeError(c, status, code, message, nil)
}

// ---------------------------------------------------------------------------
// Request decoding

// decodeJSON enforces a single JSON value, a JSON content type, a 16 KiB body,
// and unknown-field rejection.
func (s *Server) decodeJSON(c *echo.Context, dst any) error {
	mediaType, _, err := mime.ParseMediaType(c.Request().Header.Get("Content-Type"))
	if err != nil || !strings.EqualFold(mediaType, "application/json") {
		return &domain.ValidationError{Fields: map[string]string{
			"body": "Content-Type must be application/json.",
		}}
	}

	body := http.MaxBytesReader(c.Response(), c.Request().Body, bodyLimitBytes)
	decoder := json.NewDecoder(body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(dst); err != nil {
		message := "Request body must be valid JSON."
		if errors.Is(err, io.EOF) {
			message = "Request body is required."
		}
		return &domain.ValidationError{Fields: map[string]string{"body": message}}
	}

	var extra json.RawMessage
	if err := decoder.Decode(&extra); !errors.Is(err, io.EOF) {
		return &domain.ValidationError{Fields: map[string]string{
			"body": "Request body must contain a single JSON value.",
		}}
	}
	return nil
}

func requestID(c *echo.Context) string {
	value, _ := c.Get(requestIDKey).(string)
	return value
}

// clientIP resolves the client address per §8: proxy headers only when
// TRUST_PROXY is set, otherwise the direct peer.
func (s *Server) clientIP(r *http.Request) string {
	if s.cfg.TrustProxy {
		if ip := strings.TrimSpace(r.Header.Get("CF-Connecting-IP")); ip != "" {
			return ip
		}
		if forwarded := r.Header.Get("X-Forwarded-For"); forwarded != "" {
			parts := strings.Split(forwarded, ",")
			if ip := strings.TrimSpace(parts[len(parts)-1]); ip != "" {
				return ip
			}
		}
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

func newRequestID() string {
	var buf [16]byte
	if _, err := rand.Read(buf[:]); err != nil {
		return "unknown"
	}
	return hex.EncodeToString(buf[:])
}

// ---------------------------------------------------------------------------
// Shared state

type settingsResponse struct {
	DueDate   string    `json:"dueDate"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type stateResponse struct {
	Settings *settingsResponse `json:"settings"`
	Today    string            `json:"today"`
	Timezone string            `json:"timezone"`
	Progress *domain.Progress  `json:"progress"`
}

func (s *Server) loadState(ctx context.Context) (stateResponse, error) {
	today := s.today()
	resp := stateResponse{
		Today:    today.String(),
		Timezone: s.cfg.Timezone.String(),
	}

	settings, err := s.store.Get(ctx)
	if err != nil {
		return resp, err
	}
	if settings == nil {
		return resp, nil
	}

	dueDate, err := domain.ParseDate(settings.DueDate)
	if err != nil {
		return resp, err
	}
	progress := domain.ComputeProgress(dueDate, today)
	resp.Settings = &settingsResponse{
		DueDate:   settings.DueDate,
		UpdatedAt: settings.UpdatedAt.UTC(),
	}
	resp.Progress = &progress
	return resp, nil
}
