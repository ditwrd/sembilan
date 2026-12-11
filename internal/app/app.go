// Package app wires configuration, storage, the HTTP API, and the SPA build
// into a runnable server.
package app

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"time"

	"github.com/ditwrd/sembilan/internal/config"
	"github.com/ditwrd/sembilan/internal/httpapi"
	"github.com/ditwrd/sembilan/internal/store"
	"github.com/ditwrd/sembilan/internal/web"
)

const (
	readHeaderTimeout = 5 * time.Second
	readTimeout       = 15 * time.Second
	writeTimeout      = 30 * time.Second
	idleTimeout       = 60 * time.Second
	shutdownTimeout   = 10 * time.Second
)

// Options are the process-level dependencies of the app.
type Options struct {
	Config  config.Config
	Logger  *slog.Logger
	Version string
	Commit  string
	Now     func() time.Time
}

// App is the assembled application.
type App struct {
	cfg     config.Config
	logger  *slog.Logger
	store   *store.Store
	handler http.Handler
}

// New opens the database, applies migrations, and builds the HTTP handler.
func New(opts Options) (*App, error) {
	logger := opts.Logger
	if logger == nil {
		logger = slog.Default()
	}

	settingsStore, err := store.Open(context.Background(), opts.Config.DataDir)
	if err != nil {
		return nil, err
	}

	server := httpapi.New(httpapi.Deps{
		Config:  opts.Config,
		Store:   settingsStore,
		Logger:  logger,
		Now:     opts.Now,
		Version: opts.Version,
		Commit:  opts.Commit,
		Dist:    web.Dist(),
	})

	return &App{
		cfg:     opts.Config,
		logger:  logger,
		store:   settingsStore,
		handler: server.Handler(),
	}, nil
}

// Handler returns the application's root HTTP handler.
func (a *App) Handler() http.Handler {
	return a.handler
}

// Run serves until ctx is cancelled, then shuts down gracefully.
func (a *App) Run(ctx context.Context) error {
	server := &http.Server{
		Addr:              a.cfg.Addr,
		Handler:           a.handler,
		ReadHeaderTimeout: readHeaderTimeout,
		ReadTimeout:       readTimeout,
		WriteTimeout:      writeTimeout,
		IdleTimeout:       idleTimeout,
	}

	errCh := make(chan error, 1)
	go func() {
		a.logger.Info("listening", "addr", a.cfg.Addr)
		errCh <- server.ListenAndServe()
	}()

	select {
	case err := <-errCh:
		if err != nil && !errors.Is(err, http.ErrServerClosed) {
			return err
		}
		return nil
	case <-ctx.Done():
		shutdownCtx, cancel := context.WithTimeout(context.Background(), shutdownTimeout)
		defer cancel()
		return server.Shutdown(shutdownCtx)
	}
}

// Close releases the database.
func (a *App) Close() error {
	return a.store.Close()
}
