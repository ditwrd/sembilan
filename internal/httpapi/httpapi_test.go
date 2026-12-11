package httpapi

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github.com/ditwrd/sembilan/internal/config"
	"github.com/ditwrd/sembilan/internal/store"
)

const (
	testPassword = "s3cret-pass"
	testOrigin   = "https://sembilan.test"
)

type testEnv struct {
	server *Server
	store  *store.Store
	cfg    config.Config
}

func newTestEnv(t *testing.T) *testEnv {
	t.Helper()

	cfg := config.Config{
		Password:      testPassword,
		SessionSecret: strings.Repeat("k", 32),
		Origins:       []string{testOrigin},
		Addr:          ":0",
		DataDir:       t.TempDir(),
		Timezone:      time.UTC,
		TrustProxy:    true,
		CookieSecure:  true,
		LogLevel:      slog.LevelError,
	}

	settingsStore, err := store.Open(context.Background(), cfg.DataDir)
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	t.Cleanup(func() {
		if err := settingsStore.Close(); err != nil {
			t.Errorf("close store: %v", err)
		}
	})

	dist := fstest.MapFS{
		"index.html":           {Data: []byte("<!doctype html><title>sembilan</title>")},
		"assets/app-abc123.js": {Data: []byte("console.log('sembilan')")},
		"manifest.webmanifest": {Data: []byte(`{"name":"sembilan"}`)},
		"favicon.svg":          {Data: []byte("<svg></svg>")},
	}
	now := func() time.Time { return time.Date(2026, 6, 1, 12, 0, 0, 0, time.UTC) }

	server := New(Deps{
		Config:  cfg,
		Store:   settingsStore,
		Logger:  slog.New(slog.NewTextHandler(io.Discard, nil)),
		Now:     now,
		Version: "test-version",
		Commit:  "abcdef123456",
		Dist:    dist,
	})

	return &testEnv{server: server, store: settingsStore, cfg: cfg}
}

func (e *testEnv) do(t *testing.T, request *http.Request) *httptest.ResponseRecorder {
	t.Helper()
	recorder := httptest.NewRecorder()
	e.server.Handler().ServeHTTP(recorder, request)
	return recorder
}

func jsonRequest(method, path, body string) *http.Request {
	request := httptest.NewRequest(method, path, strings.NewReader(body))
	request.Header.Set("Content-Type", "application/json")
	return request
}

func (e *testEnv) login(t *testing.T) *http.Cookie {
	t.Helper()
	recorder := e.do(t, jsonRequest(http.MethodPost, "/api/login", `{"password":"`+testPassword+`"}`))
	if recorder.Code != http.StatusNoContent {
		t.Fatalf("login status = %d, want 204; body: %s", recorder.Code, recorder.Body.String())
	}
	for _, cookie := range recorder.Result().Cookies() {
		if cookie.Name == cookieName {
			return cookie
		}
	}
	t.Fatal("login response did not set a session cookie")
	return nil
}

func withCookie(request *http.Request, cookie *http.Cookie) *http.Request {
	request.AddCookie(cookie)
	return request
}

type errorPayload struct {
	Error struct {
		Code    string            `json:"code"`
		Message string            `json:"message"`
		Fields  map[string]string `json:"fields"`
	} `json:"error"`
}

func decodeBody[T any](t *testing.T, recorder *httptest.ResponseRecorder) T {
	t.Helper()
	var value T
	if err := json.Unmarshal(recorder.Body.Bytes(), &value); err != nil {
		t.Fatalf("decode body %q: %v", recorder.Body.String(), err)
	}
	return value
}

func TestSessionIsPublic(t *testing.T) {
	env := newTestEnv(t)

	recorder := env.do(t, httptest.NewRequest(http.MethodGet, "/api/session", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", recorder.Code)
	}
	body := decodeBody[struct {
		Authenticated bool   `json:"authenticated"`
		Version       string `json:"version"`
		Commit        string `json:"commit"`
	}](t, recorder)
	if body.Authenticated {
		t.Error("authenticated = true before login")
	}
	if body.Version != "test-version" || body.Commit != "abcdef123456" {
		t.Errorf("version/commit = %q/%q", body.Version, body.Commit)
	}

	cookie := env.login(t)
	recorder = env.do(t, withCookie(httptest.NewRequest(http.MethodGet, "/api/session", nil), cookie))
	body = decodeBody[struct {
		Authenticated bool   `json:"authenticated"`
		Version       string `json:"version"`
		Commit        string `json:"commit"`
	}](t, recorder)
	if !body.Authenticated {
		t.Error("authenticated = false after login")
	}
}

func TestLoginWrongPassword(t *testing.T) {
	env := newTestEnv(t)
	recorder := env.do(t, jsonRequest(http.MethodPost, "/api/login", `{"password":"wrong"}`))
	if recorder.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, want 401", recorder.Code)
	}
	body := decodeBody[errorPayload](t, recorder)
	if body.Error.Code != "invalid_credentials" {
		t.Errorf("code = %q, want invalid_credentials", body.Error.Code)
	}
}

func TestLoginRateLimit(t *testing.T) {
	env := newTestEnv(t)

	for i := range 10 {
		recorder := env.do(t, jsonRequest(http.MethodPost, "/api/login", `{"password":"wrong"}`))
		if recorder.Code != http.StatusUnauthorized {
			t.Fatalf("attempt %d status = %d, want 401", i+1, recorder.Code)
		}
	}

	recorder := env.do(t, jsonRequest(http.MethodPost, "/api/login", `{"password":"wrong"}`))
	if recorder.Code != http.StatusTooManyRequests {
		t.Fatalf("status = %d, want 429", recorder.Code)
	}
	if recorder.Header().Get("Retry-After") == "" {
		t.Error("missing Retry-After header")
	}
	body := decodeBody[errorPayload](t, recorder)
	if body.Error.Code != "rate_limited" {
		t.Errorf("code = %q, want rate_limited", body.Error.Code)
	}

	// The right password still works while guesses are throttled.
	recorder = env.do(t, jsonRequest(http.MethodPost, "/api/login", `{"password":"`+testPassword+`"}`))
	if recorder.Code != http.StatusNoContent {
		t.Fatalf("correct password status = %d, want 204", recorder.Code)
	}
}

func TestLoginSetsSecureCookie(t *testing.T) {
	env := newTestEnv(t)
	cookie := env.login(t)

	if cookie.Name != cookieName {
		t.Errorf("cookie name = %q, want %q", cookie.Name, cookieName)
	}
	if !cookie.HttpOnly {
		t.Error("cookie is not HttpOnly")
	}
	if !cookie.Secure {
		t.Error("cookie is not Secure")
	}
	if cookie.Path != "/" {
		t.Errorf("cookie path = %q, want /", cookie.Path)
	}
	if cookie.Domain != "" {
		t.Errorf("cookie domain = %q, want empty (host-only)", cookie.Domain)
	}
	if cookie.SameSite != http.SameSiteLaxMode {
		t.Errorf("cookie SameSite = %v, want Lax", cookie.SameSite)
	}
	if cookie.MaxAge != sessionMaxAge {
		t.Errorf("cookie MaxAge = %d, want %d", cookie.MaxAge, sessionMaxAge)
	}
}

func TestStateSettingsNull(t *testing.T) {
	env := newTestEnv(t)
	cookie := env.login(t)

	recorder := env.do(t, withCookie(httptest.NewRequest(http.MethodGet, "/api/state", nil), cookie))
	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", recorder.Code)
	}
	if got := recorder.Header().Get("Cache-Control"); got != "no-store" {
		t.Errorf("Cache-Control = %q, want no-store", got)
	}
	body := decodeBody[stateResponse](t, recorder)
	if body.Settings != nil {
		t.Errorf("settings = %+v, want null", body.Settings)
	}
	if body.Progress != nil {
		t.Errorf("progress = %+v, want null", body.Progress)
	}
	if body.Today != "2026-06-01" {
		t.Errorf("today = %q, want 2026-06-01", body.Today)
	}
	if body.Timezone != "UTC" {
		t.Errorf("timezone = %q, want UTC", body.Timezone)
	}
}

func TestTimelineRequiresSetup(t *testing.T) {
	env := newTestEnv(t)
	cookie := env.login(t)

	recorder := env.do(t, withCookie(httptest.NewRequest(http.MethodGet, "/api/timeline", nil), cookie))
	if recorder.Code != http.StatusConflict {
		t.Fatalf("status = %d, want 409", recorder.Code)
	}
	body := decodeBody[errorPayload](t, recorder)
	if body.Error.Code != "setup_required" {
		t.Errorf("code = %q, want setup_required", body.Error.Code)
	}
}

func TestPutSettingsDueDateVector(t *testing.T) {
	env := newTestEnv(t)
	cookie := env.login(t)

	recorder := env.do(t, withCookie(jsonRequest(http.MethodPut, "/api/settings", `{"mode":"due_date","dueDate":"2026-10-08"}`), cookie))
	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200; body: %s", recorder.Code, recorder.Body.String())
	}
	state := decodeBody[stateResponse](t, recorder)
	if state.Settings == nil || state.Settings.DueDate != "2026-10-08" {
		t.Fatalf("settings = %+v", state.Settings)
	}
	if state.Progress == nil {
		t.Fatal("progress is null")
	}
	if state.Progress.WeekDisplay != 21 || state.Progress.Day != 4 || state.Progress.MedicalWeek != 22 {
		t.Errorf("week/day/medical = %d/%d/%d, want 21/4/22",
			state.Progress.WeekDisplay, state.Progress.Day, state.Progress.MedicalWeek)
	}
	if state.Progress.Trimester.Index != 2 || state.Progress.TrimesterProgress != 57.1 {
		t.Errorf("trimester = %+v, progress %v", state.Progress.Trimester, state.Progress.TrimesterProgress)
	}
	if state.Progress.Percent != 54 || state.Progress.DaysElapsed != 151 {
		t.Errorf("percent/daysElapsed = %d/%d, want 54/151", state.Progress.Percent, state.Progress.DaysElapsed)
	}
	if state.Progress.LMP.String() != "2026-01-01" {
		t.Errorf("lmp = %s, want 2026-01-01", state.Progress.LMP)
	}

	// GET /api/state must agree with the PUT response.
	recorder = env.do(t, withCookie(httptest.NewRequest(http.MethodGet, "/api/state", nil), cookie))
	state = decodeBody[stateResponse](t, recorder)
	if state.Settings == nil || state.Settings.DueDate != "2026-10-08" {
		t.Fatalf("state after put = %+v", state.Settings)
	}
	if state.Settings.UpdatedAt.IsZero() {
		t.Error("updatedAt is zero")
	}
}

func TestPutSettingsWeekVector(t *testing.T) {
	env := newTestEnv(t)
	cookie := env.login(t)

	recorder := env.do(t, withCookie(jsonRequest(http.MethodPut, "/api/settings", `{"mode":"weeks","weeks":21,"days":4}`), cookie))
	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200; body: %s", recorder.Code, recorder.Body.String())
	}
	state := decodeBody[stateResponse](t, recorder)
	if state.Settings == nil || state.Settings.DueDate != "2026-10-08" {
		t.Fatalf("dueDate = %+v, want 2026-10-08", state.Settings)
	}
	if state.Progress == nil || state.Progress.LMP.String() != "2026-01-01" {
		t.Fatalf("lmp = %+v, want 2026-01-01", state.Progress)
	}

	recorder = env.do(t, withCookie(jsonRequest(http.MethodPut, "/api/settings", `{"mode":"lmp","lmp":"2026-01-01"}`), cookie))
	if recorder.Code != http.StatusOK {
		t.Fatalf("lmp status = %d, want 200; body: %s", recorder.Code, recorder.Body.String())
	}
	state = decodeBody[stateResponse](t, recorder)
	if state.Settings == nil || state.Settings.DueDate != "2026-10-08" {
		t.Fatalf("lmp dueDate = %+v, want 2026-10-08", state.Settings)
	}
}

func TestResetSettings(t *testing.T) {
	env := newTestEnv(t)
	cookie := env.login(t)

	recorder := env.do(t, withCookie(jsonRequest(http.MethodPut, "/api/settings", `{"mode":"due_date","dueDate":"2026-10-08"}`), cookie))
	if recorder.Code != http.StatusOK {
		t.Fatalf("put status = %d", recorder.Code)
	}

	recorder = env.do(t, withCookie(httptest.NewRequest(http.MethodDelete, "/api/settings", nil), cookie))
	if recorder.Code != http.StatusNoContent {
		t.Fatalf("delete status = %d, want 204", recorder.Code)
	}

	recorder = env.do(t, withCookie(httptest.NewRequest(http.MethodGet, "/api/state", nil), cookie))
	state := decodeBody[stateResponse](t, recorder)
	if state.Settings != nil || state.Progress != nil {
		t.Errorf("state after reset = %+v", state)
	}
}

func TestCalendarICS(t *testing.T) {
	env := newTestEnv(t)
	cookie := env.login(t)

	recorder := env.do(t, withCookie(jsonRequest(http.MethodPut, "/api/settings", `{"mode":"due_date","dueDate":"2026-10-08"}`), cookie))
	if recorder.Code != http.StatusOK {
		t.Fatalf("put status = %d", recorder.Code)
	}

	recorder = env.do(t, withCookie(httptest.NewRequest(http.MethodGet, "/api/calendar.ics", nil), cookie))
	if recorder.Code != http.StatusOK {
		t.Fatalf("ics status = %d, want 200", recorder.Code)
	}
	if got := recorder.Header().Get("Content-Type"); got != "text/calendar; charset=utf-8" {
		t.Errorf("Content-Type = %q", got)
	}
	if got := recorder.Header().Get("Content-Disposition"); got != `attachment; filename="sembilan.ics"` {
		t.Errorf("Content-Disposition = %q", got)
	}
	if got := recorder.Header().Get("Cache-Control"); got != "no-store" {
		t.Errorf("Cache-Control = %q", got)
	}
	body := recorder.Body.String()
	if count := strings.Count(body, "BEGIN:VEVENT"); count != 41 {
		t.Errorf("event count = %d, want 41", count)
	}
	for _, want := range []string{"UID:week-1@sembilan", "UID:week-40@sembilan", "UID:due-date@sembilan"} {
		if !strings.Contains(body, want) {
			t.Errorf("calendar missing %q", want)
		}
	}
}

func TestOriginCheck(t *testing.T) {
	env := newTestEnv(t)

	request := jsonRequest(http.MethodPost, "/api/login", `{"password":"`+testPassword+`"}`)
	request.Header.Set("Origin", "https://evil.example")
	recorder := env.do(t, request)
	if recorder.Code != http.StatusForbidden {
		t.Fatalf("foreign origin status = %d, want 403", recorder.Code)
	}

	cookie := env.login(t)

	request = withCookie(jsonRequest(http.MethodPut, "/api/settings", `{"mode":"due_date","dueDate":"2026-10-08"}`), cookie)
	request.Header.Set("Origin", "https://evil.example")
	recorder = env.do(t, request)
	if recorder.Code != http.StatusForbidden {
		t.Fatalf("foreign origin put status = %d, want 403", recorder.Code)
	}

	// Exact allowed origin is accepted.
	request = withCookie(jsonRequest(http.MethodPut, "/api/settings", `{"mode":"due_date","dueDate":"2026-10-08"}`), cookie)
	request.Header.Set("Origin", testOrigin)
	recorder = env.do(t, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("allowed origin status = %d, want 200; body: %s", recorder.Code, recorder.Body.String())
	}

	// Absent Origin is allowed.
	request = withCookie(jsonRequest(http.MethodPut, "/api/settings", `{"mode":"due_date","dueDate":"2026-10-08"}`), cookie)
	recorder = env.do(t, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("absent origin status = %d, want 200; body: %s", recorder.Code, recorder.Body.String())
	}
}

func TestUnauthenticatedAPIIsJSON(t *testing.T) {
	env := newTestEnv(t)
	request := httptest.NewRequest(http.MethodGet, "/api/state", nil)
	request.Header.Set("Accept", "text/html")
	recorder := env.do(t, request)

	if recorder.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, want 401", recorder.Code)
	}
	if got := recorder.Header().Get("Content-Type"); !strings.HasPrefix(got, "application/json") {
		t.Errorf("Content-Type = %q, want application/json", got)
	}
	body := decodeBody[errorPayload](t, recorder)
	if body.Error.Code != "unauthorized" {
		t.Errorf("code = %q, want unauthorized", body.Error.Code)
	}
}

func TestSPAFallback(t *testing.T) {
	env := newTestEnv(t)

	// Unauthenticated HTML request to the app shell redirects to /login.
	request := httptest.NewRequest(http.MethodGet, "/", nil)
	request.Header.Set("Accept", "text/html")
	recorder := env.do(t, request)
	if recorder.Code != http.StatusFound {
		t.Fatalf("root status = %d, want 302", recorder.Code)
	}
	if location := recorder.Header().Get("Location"); location != "/login" {
		t.Errorf("Location = %q, want /login", location)
	}

	// /login serves the SPA without redirecting.
	request = httptest.NewRequest(http.MethodGet, "/login", nil)
	request.Header.Set("Accept", "text/html")
	recorder = env.do(t, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("/login status = %d, want 200", recorder.Code)
	}
	if !strings.Contains(recorder.Body.String(), "<!doctype html>") {
		t.Error("/login did not serve index.html")
	}
	if got := recorder.Header().Get("Cache-Control"); got != "no-store" {
		t.Errorf("/login Cache-Control = %q, want no-store", got)
	}

	// Public assets are served without authentication and cached.
	recorder = env.do(t, httptest.NewRequest(http.MethodGet, "/assets/app-abc123.js", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("asset status = %d, want 200", recorder.Code)
	}
	if got := recorder.Header().Get("Cache-Control"); !strings.Contains(got, "immutable") {
		t.Errorf("asset Cache-Control = %q", got)
	}

	cookie := env.login(t)

	// Authenticated /login redirects home.
	recorder = env.do(t, withCookie(httptest.NewRequest(http.MethodGet, "/login", nil), cookie))
	if recorder.Code != http.StatusFound {
		t.Fatalf("authenticated /login status = %d, want 302", recorder.Code)
	}
	if location := recorder.Header().Get("Location"); location != "/" {
		t.Errorf("Location = %q, want /", location)
	}

	// Authenticated deep links serve the SPA shell.
	request = withCookie(httptest.NewRequest(http.MethodGet, "/timeline", nil), cookie)
	request.Header.Set("Accept", "text/html")
	recorder = env.do(t, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("deep link status = %d, want 200", recorder.Code)
	}
	if !strings.Contains(recorder.Body.String(), "<!doctype html>") {
		t.Error("deep link did not serve index.html")
	}

	// Unknown API paths stay JSON even for GET, and require auth like the rest.
	recorder = env.do(t, httptest.NewRequest(http.MethodGet, "/api/nope", nil))
	if recorder.Code != http.StatusUnauthorized {
		t.Fatalf("unauthenticated api 404 status = %d, want 401", recorder.Code)
	}
	recorder = env.do(t, withCookie(httptest.NewRequest(http.MethodGet, "/api/nope", nil), cookie))
	if recorder.Code != http.StatusNotFound {
		t.Fatalf("api 404 status = %d, want 404", recorder.Code)
	}
	if got := recorder.Header().Get("Content-Type"); !strings.HasPrefix(got, "application/json") {
		t.Errorf("api 404 Content-Type = %q", got)
	}
}

func TestStrictJSONDecoding(t *testing.T) {
	env := newTestEnv(t)
	cookie := env.login(t)

	recorder := env.do(t, withCookie(jsonRequest(http.MethodPut, "/api/settings", `{"mode":"due_date","dueDate":"2026-10-08","extra":true}`), cookie))
	if recorder.Code != http.StatusBadRequest {
		t.Fatalf("unknown field status = %d, want 400", recorder.Code)
	}
	body := decodeBody[errorPayload](t, recorder)
	if body.Error.Code != "validation" {
		t.Errorf("code = %q, want validation", body.Error.Code)
	}

	request := withCookie(httptest.NewRequest(http.MethodPut, "/api/settings", strings.NewReader(`{"mode":"due_date","dueDate":"2026-10-08"}`)), cookie)
	request.Header.Set("Content-Type", "text/plain")
	recorder = env.do(t, request)
	if recorder.Code != http.StatusBadRequest {
		t.Fatalf("wrong content type status = %d, want 400", recorder.Code)
	}

	// Domain validation errors carry field messages.
	request = withCookie(jsonRequest(http.MethodPut, "/api/settings", `{"mode":"due_date","dueDate":"2030-01-01"}`), cookie)
	recorder = env.do(t, request)
	if recorder.Code != http.StatusBadRequest {
		t.Fatalf("out of range status = %d, want 400", recorder.Code)
	}
	body = decodeBody[errorPayload](t, recorder)
	if body.Error.Fields["dueDate"] == "" {
		t.Errorf("fields = %+v, want a dueDate message", body.Error.Fields)
	}
}
