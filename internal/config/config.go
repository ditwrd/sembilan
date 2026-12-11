// Package config loads the process configuration from environment variables.
package config

import (
	"errors"
	"fmt"
	"log/slog"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
)

// Config is the complete runtime configuration.
type Config struct {
	Password      string
	SessionSecret string
	Origins       []string
	Addr          string
	DataDir       string
	Timezone      *time.Location
	TrustProxy    bool
	CookieSecure  bool
	LogLevel      slog.Level
}

// Load reads the environment once and validates it. It fails fast on a
// missing or invalid required value.
func Load() (Config, error) {
	cfg := Config{
		Password:      os.Getenv("APP_PASSWORD"),
		SessionSecret: os.Getenv("SESSION_SECRET"),
		Addr:          envOr("APP_ADDR", ":8080"),
		DataDir:       envOr("DATA_DIR", "./.data"),
	}

	if cfg.Password == "" {
		return Config{}, errors.New("APP_PASSWORD is required")
	}
	if len(cfg.SessionSecret) < 32 {
		return Config{}, fmt.Errorf("SESSION_SECRET must be at least 32 bytes, got %d", len(cfg.SessionSecret))
	}

	origins, err := parseOrigins(os.Getenv("APP_ORIGIN"))
	if err != nil {
		return Config{}, err
	}
	cfg.Origins = origins

	timezone := envOr("APP_TIMEZONE", "UTC")
	location, err := time.LoadLocation(timezone)
	if err != nil {
		return Config{}, fmt.Errorf("APP_TIMEZONE %q: %w", timezone, err)
	}
	cfg.Timezone = location

	cfg.TrustProxy, err = boolEnv("TRUST_PROXY", false)
	if err != nil {
		return Config{}, err
	}

	cfg.CookieSecure = hasHTTPSOrigin(cfg.Origins)
	cfg.CookieSecure, err = boolEnv("COOKIE_SECURE", cfg.CookieSecure)
	if err != nil {
		return Config{}, err
	}

	if value := strings.TrimSpace(os.Getenv("LOG_LEVEL")); value != "" {
		if err := cfg.LogLevel.UnmarshalText([]byte(value)); err != nil {
			return Config{}, fmt.Errorf("LOG_LEVEL %q: %w", value, err)
		}
	} else {
		cfg.LogLevel = slog.LevelInfo
	}

	return cfg, nil
}

// parseOrigins parses the comma-separated APP_ORIGIN value. Each entry must be
// an absolute http or https origin and is normalized to scheme://host.
func parseOrigins(raw string) ([]string, error) {
	if strings.TrimSpace(raw) == "" {
		return nil, errors.New("APP_ORIGIN is required")
	}

	parts := strings.Split(raw, ",")
	origins := make([]string, 0, len(parts))
	for _, part := range parts {
		value := strings.TrimSpace(part)
		if value == "" {
			return nil, errors.New("APP_ORIGIN contains an empty origin")
		}

		parsed, err := url.Parse(value)
		if err != nil {
			return nil, fmt.Errorf("APP_ORIGIN %q: %w", value, err)
		}
		scheme := strings.ToLower(parsed.Scheme)
		if scheme != "http" && scheme != "https" {
			return nil, fmt.Errorf("APP_ORIGIN %q: scheme must be http or https", value)
		}
		if parsed.Host == "" {
			return nil, fmt.Errorf("APP_ORIGIN %q: missing host", value)
		}
		if parsed.User != nil {
			return nil, fmt.Errorf("APP_ORIGIN %q: userinfo is not allowed", value)
		}
		if parsed.Path != "" && parsed.Path != "/" {
			return nil, fmt.Errorf("APP_ORIGIN %q: path is not allowed", value)
		}
		if parsed.RawQuery != "" || parsed.Fragment != "" {
			return nil, fmt.Errorf("APP_ORIGIN %q: query and fragment are not allowed", value)
		}

		origins = append(origins, scheme+"://"+parsed.Host)
	}
	return origins, nil
}

func hasHTTPSOrigin(origins []string) bool {
	for _, origin := range origins {
		if strings.HasPrefix(origin, "https://") {
			return true
		}
	}
	return false
}

func envOr(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func boolEnv(key string, fallback bool) (bool, error) {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback, nil
	}
	parsed, err := strconv.ParseBool(value)
	if err != nil {
		return false, fmt.Errorf("%s %q: %w", key, value, err)
	}
	return parsed, nil
}
