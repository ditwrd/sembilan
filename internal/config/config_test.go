package config

import (
	"log/slog"
	"strings"
	"testing"
)

var envKeys = []string{
	"APP_PASSWORD",
	"SESSION_SECRET",
	"APP_ORIGIN",
	"APP_ADDR",
	"DATA_DIR",
	"APP_TIMEZONE",
	"TRUST_PROXY",
	"COOKIE_SECURE",
	"LOG_LEVEL",
}

func setEnv(t *testing.T, values map[string]string) {
	t.Helper()
	for _, key := range envKeys {
		t.Setenv(key, values[key])
	}
}

func validEnv() map[string]string {
	return map[string]string{
		"APP_PASSWORD":   "correct horse battery staple",
		"SESSION_SECRET": strings.Repeat("s", 32),
		"APP_ORIGIN":     "https://example.test",
	}
}

func TestLoadDefaults(t *testing.T) {
	setEnv(t, validEnv())

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}

	if cfg.Addr != ":8080" {
		t.Errorf("Addr = %q, want :8080", cfg.Addr)
	}
	if cfg.DataDir != "./.data" {
		t.Errorf("DataDir = %q, want ./.data", cfg.DataDir)
	}
	if got := cfg.Timezone.String(); got != "UTC" {
		t.Errorf("Timezone = %q, want UTC", got)
	}
	if cfg.TrustProxy {
		t.Error("TrustProxy = true, want false")
	}
	if cfg.LogLevel != slog.LevelInfo {
		t.Errorf("LogLevel = %v, want info", cfg.LogLevel)
	}
	if !cfg.CookieSecure {
		t.Error("CookieSecure = false, want true from https origin")
	}
	if len(cfg.Origins) != 1 || cfg.Origins[0] != "https://example.test" {
		t.Errorf("Origins = %v", cfg.Origins)
	}
}

func TestLoadOverrides(t *testing.T) {
	env := validEnv()
	env["APP_ADDR"] = "127.0.0.1:9000"
	env["DATA_DIR"] = "/var/lib/sembilan"
	env["APP_TIMEZONE"] = "Asia/Jakarta"
	env["TRUST_PROXY"] = "true"
	env["COOKIE_SECURE"] = "false"
	env["LOG_LEVEL"] = "debug"
	setEnv(t, env)

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}

	if cfg.Addr != "127.0.0.1:9000" {
		t.Errorf("Addr = %q", cfg.Addr)
	}
	if cfg.DataDir != "/var/lib/sembilan" {
		t.Errorf("DataDir = %q", cfg.DataDir)
	}
	if cfg.Timezone.String() != "Asia/Jakarta" {
		t.Errorf("Timezone = %q", cfg.Timezone)
	}
	if !cfg.TrustProxy {
		t.Error("TrustProxy = false, want true")
	}
	if cfg.CookieSecure {
		t.Error("CookieSecure = true, want explicit false")
	}
	if cfg.LogLevel != slog.LevelDebug {
		t.Errorf("LogLevel = %v, want debug", cfg.LogLevel)
	}
}

func TestLoadRequiresValues(t *testing.T) {
	tests := []struct {
		name   string
		mutate func(map[string]string)
		want   string
	}{
		{"missing password", func(m map[string]string) { m["APP_PASSWORD"] = "" }, "APP_PASSWORD"},
		{"missing secret", func(m map[string]string) { m["SESSION_SECRET"] = "" }, "SESSION_SECRET"},
		{"short secret", func(m map[string]string) { m["SESSION_SECRET"] = strings.Repeat("s", 31) }, "SESSION_SECRET"},
		{"missing origin", func(m map[string]string) { m["APP_ORIGIN"] = "" }, "APP_ORIGIN"},
		{"relative origin", func(m map[string]string) { m["APP_ORIGIN"] = "/login" }, "APP_ORIGIN"},
		{"unsupported scheme", func(m map[string]string) { m["APP_ORIGIN"] = "ftp://example.test" }, "APP_ORIGIN"},
		{"origin with path", func(m map[string]string) { m["APP_ORIGIN"] = "https://example.test/login" }, "APP_ORIGIN"},
		{"origin with query", func(m map[string]string) { m["APP_ORIGIN"] = "https://example.test?x=1" }, "APP_ORIGIN"},
		{"empty origin item", func(m map[string]string) { m["APP_ORIGIN"] = "https://example.test,," }, "APP_ORIGIN"},
		{"bad timezone", func(m map[string]string) { m["APP_TIMEZONE"] = "Not/AZone" }, "APP_TIMEZONE"},
		{"bad trust proxy", func(m map[string]string) { m["TRUST_PROXY"] = "yes-please" }, "TRUST_PROXY"},
		{"bad cookie secure", func(m map[string]string) { m["COOKIE_SECURE"] = "sometimes" }, "COOKIE_SECURE"},
		{"bad log level", func(m map[string]string) { m["LOG_LEVEL"] = "verbose" }, "LOG_LEVEL"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			env := validEnv()
			tt.mutate(env)
			setEnv(t, env)

			_, err := Load()
			if err == nil {
				t.Fatalf("Load succeeded, want error containing %q", tt.want)
			}
			if !strings.Contains(err.Error(), tt.want) {
				t.Errorf("error = %q, want it to mention %q", err, tt.want)
			}
		})
	}
}

func TestLoadCookieSecureDerivation(t *testing.T) {
	tests := []struct {
		name   string
		origin string
		secure string
		want   bool
	}{
		{"http origin", "http://localhost:8080", "", false},
		{"https origin", "https://example.test", "", true},
		{"mixed origins", "http://localhost:8080,https://example.test", "", true},
		{"override true", "http://localhost:8080", "true", true},
		{"override false", "https://example.test", "false", false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			env := validEnv()
			env["APP_ORIGIN"] = tt.origin
			env["COOKIE_SECURE"] = tt.secure
			setEnv(t, env)

			cfg, err := Load()
			if err != nil {
				t.Fatalf("Load: %v", err)
			}
			if cfg.CookieSecure != tt.want {
				t.Errorf("CookieSecure = %v, want %v", cfg.CookieSecure, tt.want)
			}
		})
	}
}

func TestLoadOrigins(t *testing.T) {
	env := validEnv()
	env["APP_ORIGIN"] = " https://example.test/ , http://localhost:5173 "
	setEnv(t, env)

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}

	want := []string{"https://example.test", "http://localhost:5173"}
	if len(cfg.Origins) != len(want) {
		t.Fatalf("Origins = %v, want %v", cfg.Origins, want)
	}
	for i := range want {
		if cfg.Origins[i] != want[i] {
			t.Errorf("Origins[%d] = %q, want %q", i, cfg.Origins[i], want[i])
		}
	}
}

func TestLoadPasswordIsNotTrimmed(t *testing.T) {
	env := validEnv()
	env["APP_PASSWORD"] = "  spaced password  "
	setEnv(t, env)

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if cfg.Password != "  spaced password  " {
		t.Errorf("Password = %q, want whitespace preserved", cfg.Password)
	}
}

func TestLoadLogLevels(t *testing.T) {
	tests := []struct {
		in   string
		want slog.Level
	}{
		{"debug", slog.LevelDebug},
		{"info", slog.LevelInfo},
		{"warn", slog.LevelWarn},
		{"error", slog.LevelError},
		{"WARN", slog.LevelWarn},
	}

	for _, tt := range tests {
		t.Run(tt.in, func(t *testing.T) {
			env := validEnv()
			env["LOG_LEVEL"] = tt.in
			setEnv(t, env)

			cfg, err := Load()
			if err != nil {
				t.Fatalf("Load: %v", err)
			}
			if cfg.LogLevel != tt.want {
				t.Errorf("LogLevel = %v, want %v", cfg.LogLevel, tt.want)
			}
		})
	}
}
