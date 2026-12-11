package httpapi

import (
	"crypto/sha256"
	"crypto/subtle"
	"net/http"
	"sync"
	"time"

	"github.com/gorilla/sessions"
	"github.com/labstack/echo/v5"
)

const (
	cookieName    = "sembilan_session"
	sessionMaxAge = 60 * 60 * 24 * 365 // one year
	renewAfter    = 30 * 24 * time.Hour

	sessionAuthKey = "auth"
	sessionIatKey  = "iat"
)

type sessionResponse struct {
	Authenticated bool   `json:"authenticated"`
	Version       string `json:"version"`
	Commit        string `json:"commit"`
}

// requireAuth protects every API route except the public session and login.
func (s *Server) requireAuth(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c *echo.Context) error {
		session, err := s.sessions.Get(c.Request(), cookieName)
		if err != nil {
			return s.unauthorized(c)
		}
		authenticated, _ := session.Values[sessionAuthKey].(bool)
		if !authenticated {
			return s.unauthorized(c)
		}
		s.renewSession(c, session)
		return next(c)
	}
}

// authenticated reports whether the request carries a valid session.
func (s *Server) authenticated(c *echo.Context) bool {
	session, err := s.sessions.Get(c.Request(), cookieName)
	if err != nil {
		return false
	}
	authenticated, _ := session.Values[sessionAuthKey].(bool)
	return authenticated
}

// renewSession implements the sliding renewal: a session older than 30 days
// is re-saved with a fresh iat so a daily user never has to type the password
// again within the cookie's one-year lifetime.
func (s *Server) renewSession(c *echo.Context, session *sessions.Session) {
	now := s.now()
	if iat, ok := int64Value(session.Values[sessionIatKey]); ok {
		if now.Sub(time.Unix(iat, 0)) <= renewAfter {
			return
		}
	}
	session.Values[sessionIatKey] = now.Unix()
	if err := session.Save(c.Request(), c.Response()); err != nil {
		s.logger.Warn("session renewal failed", "error", err, "request_id", requestID(c))
	}
}

func (s *Server) getSession(c *echo.Context) error {
	authenticated := false
	session, err := s.sessions.Get(c.Request(), cookieName)
	if err == nil {
		authenticated, _ = session.Values[sessionAuthKey].(bool)
		if authenticated {
			s.renewSession(c, session)
		}
	}
	return c.JSON(http.StatusOK, sessionResponse{
		Authenticated: authenticated,
		Version:       s.version,
		Commit:        s.commit,
	})
}

func (s *Server) login(c *echo.Context) error {
	var request struct {
		Password string `json:"password"`
	}
	if err := s.decodeJSON(c, &request); err != nil {
		return s.validationError(c, err)
	}

	ip := s.clientIP(c.Request())

	// The correct password always works. The limiter only stops further
	// guesses, so a locked-out couple is never locked out of their own data.
	if !passwordMatches(s.cfg.Password, request.Password) {
		if retryAfter, ok := s.limiter.allow(ip, s.now()); !ok {
			c.Response().Header().Set("Retry-After", retryAfterHeader(retryAfter))
			return s.writeError(c, http.StatusTooManyRequests, "rate_limited", "Too many attempts. Try again later.", nil)
		}
		s.limiter.fail(ip, s.now())
		return s.writeError(c, http.StatusUnauthorized, "invalid_credentials", "Incorrect password.", nil)
	}
	s.limiter.clear(ip)

	session, _ := s.sessions.New(c.Request(), cookieName)
	session.Values = map[any]any{
		sessionAuthKey: true,
		sessionIatKey:  s.now().Unix(),
	}
	if err := session.Save(c.Request(), c.Response()); err != nil {
		return s.internalError(c, err)
	}
	return c.NoContent(http.StatusNoContent)
}

func (s *Server) logout(c *echo.Context) error {
	session, err := s.sessions.Get(c.Request(), cookieName)
	if err != nil {
		// A broken cookie still needs to be cleared.
		session, _ = s.sessions.New(c.Request(), cookieName)
	}
	session.Values = map[any]any{}
	session.Options.MaxAge = -1
	if err := session.Save(c.Request(), c.Response()); err != nil {
		return s.internalError(c, err)
	}
	return c.NoContent(http.StatusNoContent)
}

// passwordMatches hashes both sides and compares in constant time. It does not
// trim or otherwise normalize the password.
func passwordMatches(expected, given string) bool {
	left := sha256.Sum256([]byte(expected))
	right := sha256.Sum256([]byte(given))
	return subtle.ConstantTimeCompare(left[:], right[:]) == 1
}

func int64Value(value any) (int64, bool) {
	switch v := value.(type) {
	case int64:
		return v, true
	case int:
		return int64(v), true
	case int32:
		return int64(v), true
	case float64:
		return int64(v), true
	default:
		return 0, false
	}
}

// ---------------------------------------------------------------------------
// Login rate limiting

const (
	loginWindow      = 15 * time.Minute
	loginMaxFailures = 10
)

// loginLimiter keeps a sliding 15-minute window of failed logins per IP.
// The tenth stored failure blocks the next attempt; a success clears the key.
type loginLimiter struct {
	mu      sync.Mutex
	entries map[string][]time.Time
}

func newLoginLimiter() *loginLimiter {
	return &loginLimiter{entries: make(map[string][]time.Time)}
}

// allow returns (retryAfterSeconds, true) when an attempt is permitted.
func (l *loginLimiter) allow(ip string, now time.Time) (int, bool) {
	l.mu.Lock()
	defer l.mu.Unlock()

	failures := pruneFailures(l.entries[ip], now)
	if len(failures) == 0 {
		delete(l.entries, ip)
	} else {
		l.entries[ip] = failures
	}
	if len(failures) < loginMaxFailures {
		return 0, true
	}

	retry := int(failures[0].Add(loginWindow).Sub(now).Seconds())
	if retry < 1 {
		retry = 1
	}
	return retry, false
}

func (l *loginLimiter) fail(ip string, now time.Time) {
	l.mu.Lock()
	defer l.mu.Unlock()

	failures := append(pruneFailures(l.entries[ip], now), now)
	l.entries[ip] = failures
}

func (l *loginLimiter) clear(ip string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.entries, ip)
}

func pruneFailures(failures []time.Time, now time.Time) []time.Time {
	cutoff := now.Add(-loginWindow)
	kept := failures[:0]
	for _, at := range failures {
		if at.After(cutoff) {
			kept = append(kept, at)
		}
	}
	return kept
}
