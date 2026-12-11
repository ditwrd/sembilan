package httpapi

import (
	"io/fs"
	"net/http"
	"strings"

	"github.com/labstack/echo/v5"
)

// isPublicFile reports whether a path may be served without authentication.
func isPublicFile(path string) bool {
	if strings.HasPrefix(path, "/assets/") || strings.HasPrefix(path, "/icons/") {
		return true
	}
	switch path {
	case "/manifest.webmanifest", "/sw.js", "/favicon.svg", "/og.png", "/theme-init.js":
		return true
	default:
		return false
	}
}

func (s *Server) serveStatic(c *echo.Context) error {
	path := c.Request().URL.Path

	if path == "/login" {
		if s.authenticated(c) {
			return c.Redirect(http.StatusFound, "/")
		}
		return s.serveIndex(c)
	}

	if isPublicFile(path) {
		return s.servePublicFile(c, path)
	}

	if s.authenticated(c) {
		return s.serveIndex(c)
	}
	if acceptsHTML(c.Request()) {
		return c.Redirect(http.StatusFound, "/login")
	}
	return s.serveIndex(c)
}

func (s *Server) serveIndex(c *echo.Context) error {
	data, err := fs.ReadFile(s.dist, "index.html")
	if err != nil {
		return c.String(http.StatusNotFound, "not found")
	}
	c.Response().Header().Set("Cache-Control", "no-store")
	return c.Blob(http.StatusOK, "text/html; charset=utf-8", data)
}

func (s *Server) servePublicFile(c *echo.Context, path string) error {
	name := strings.TrimPrefix(path, "/")
	data, err := fs.ReadFile(s.dist, name)
	if err != nil {
		return c.String(http.StatusNotFound, "not found")
	}

	c.Response().Header().Set("Cache-Control", publicCacheControl(path))
	return c.Blob(http.StatusOK, contentTypeFor(name), data)
}

func publicCacheControl(path string) string {
	switch {
	case strings.HasPrefix(path, "/assets/"):
		return "public, max-age=31536000, immutable"
	case strings.HasPrefix(path, "/icons/"):
		return "public, max-age=604800"
	default:
		return "public, max-age=0, must-revalidate"
	}
}

func contentTypeFor(name string) string {
	lower := strings.ToLower(name)
	switch {
	case strings.HasSuffix(lower, ".html"):
		return "text/html; charset=utf-8"
	case strings.HasSuffix(lower, ".js"), strings.HasSuffix(lower, ".mjs"):
		return "text/javascript; charset=utf-8"
	case strings.HasSuffix(lower, ".css"):
		return "text/css; charset=utf-8"
	case strings.HasSuffix(lower, ".json"):
		return "application/json"
	case strings.HasSuffix(lower, ".webmanifest"):
		return "application/manifest+json"
	case strings.HasSuffix(lower, ".svg"):
		return "image/svg+xml"
	case strings.HasSuffix(lower, ".png"):
		return "image/png"
	case strings.HasSuffix(lower, ".ico"):
		return "image/x-icon"
	case strings.HasSuffix(lower, ".woff2"):
		return "font/woff2"
	case strings.HasSuffix(lower, ".woff"):
		return "font/woff"
	default:
		return "application/octet-stream"
	}
}

func acceptsHTML(r *http.Request) bool {
	return strings.Contains(strings.ToLower(r.Header.Get("Accept")), "text/html")
}
