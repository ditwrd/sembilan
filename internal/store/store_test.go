package store

import (
	"context"
	"path/filepath"
	"testing"
	"time"
)

func openTestStore(t *testing.T) (*Store, string) {
	t.Helper()
	dir := t.TempDir()
	s, err := Open(context.Background(), dir)
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	t.Cleanup(func() {
		if err := s.Close(); err != nil {
			t.Errorf("Close: %v", err)
		}
	})
	return s, dir
}

func TestOpenCreatesDatabase(t *testing.T) {
	dir := t.TempDir()
	// Remove the temp directory so Open must create it itself.
	dataDir := filepath.Join(dir, "nested", "data")

	s, err := Open(context.Background(), dataDir)
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	t.Cleanup(func() { _ = s.Close() })

	if _, err := s.db.Exec("SELECT 1"); err != nil {
		t.Fatalf("database not usable: %v", err)
	}
}

func TestGetEmptyReturnsNil(t *testing.T) {
	s, _ := openTestStore(t)

	settings, err := s.Get(context.Background())
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	if settings != nil {
		t.Fatalf("Get = %+v, want nil", settings)
	}
}

func TestUpsertGetRoundTrip(t *testing.T) {
	s, _ := openTestStore(t)
	created := time.Date(2026, time.March, 2, 10, 30, 15, 0, time.UTC)

	if _, err := s.Upsert(context.Background(), "2026-12-01", created); err != nil {
		t.Fatalf("Upsert: %v", err)
	}

	settings, err := s.Get(context.Background())
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	if settings == nil {
		t.Fatal("Get = nil, want settings")
	}
	if settings.DueDate != "2026-12-01" {
		t.Errorf("DueDate = %q", settings.DueDate)
	}
	if !settings.CreatedAt.Equal(created) {
		t.Errorf("CreatedAt = %v, want %v", settings.CreatedAt, created)
	}
	if !settings.UpdatedAt.Equal(created) {
		t.Errorf("UpdatedAt = %v, want %v", settings.UpdatedAt, created)
	}
}

func TestUpsertPreservesCreatedAt(t *testing.T) {
	s, _ := openTestStore(t)
	first := time.Date(2026, time.March, 2, 10, 30, 15, 0, time.UTC)
	second := time.Date(2026, time.April, 3, 11, 45, 0, 0, time.UTC)
	ctx := context.Background()

	if _, err := s.Upsert(ctx, "2026-12-01", first); err != nil {
		t.Fatalf("first Upsert: %v", err)
	}
	settings, err := s.Upsert(ctx, "2026-12-08", second)
	if err != nil {
		t.Fatalf("second Upsert: %v", err)
	}

	if !settings.CreatedAt.Equal(first) {
		t.Errorf("CreatedAt = %v, want preserved %v", settings.CreatedAt, first)
	}
	if !settings.UpdatedAt.Equal(second) {
		t.Errorf("UpdatedAt = %v, want %v", settings.UpdatedAt, second)
	}
	if settings.DueDate != "2026-12-08" {
		t.Errorf("DueDate = %q, want 2026-12-08", settings.DueDate)
	}

	stored, err := s.Get(ctx)
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	if !stored.CreatedAt.Equal(first) {
		t.Errorf("stored CreatedAt = %v, want %v", stored.CreatedAt, first)
	}
	if !stored.UpdatedAt.Equal(second) {
		t.Errorf("stored UpdatedAt = %v, want %v", stored.UpdatedAt, second)
	}
}

func TestResetRemovesSettings(t *testing.T) {
	s, _ := openTestStore(t)
	ctx := context.Background()
	now := time.Date(2026, time.March, 2, 10, 30, 15, 0, time.UTC)

	if _, err := s.Upsert(ctx, "2026-12-01", now); err != nil {
		t.Fatalf("Upsert: %v", err)
	}
	if err := s.Reset(ctx); err != nil {
		t.Fatalf("Reset: %v", err)
	}

	settings, err := s.Get(ctx)
	if err != nil {
		t.Fatalf("Get after Reset: %v", err)
	}
	if settings != nil {
		t.Fatalf("Get after Reset = %+v, want nil", settings)
	}

	// Reset is idempotent.
	if err := s.Reset(ctx); err != nil {
		t.Fatalf("second Reset: %v", err)
	}
}

func TestPing(t *testing.T) {
	s, _ := openTestStore(t)
	if err := s.Ping(context.Background()); err != nil {
		t.Fatalf("Ping: %v", err)
	}
}

func TestReopenPersists(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	created := time.Date(2026, time.March, 2, 10, 30, 15, 0, time.UTC)

	s, err := Open(ctx, dir)
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	if _, err := s.Upsert(ctx, "2026-12-01", created); err != nil {
		t.Fatalf("Upsert: %v", err)
	}
	if err := s.Close(); err != nil {
		t.Fatalf("Close: %v", err)
	}

	reopened, err := Open(ctx, dir)
	if err != nil {
		t.Fatalf("reopen: %v", err)
	}
	t.Cleanup(func() { _ = reopened.Close() })

	settings, err := reopened.Get(ctx)
	if err != nil {
		t.Fatalf("Get after reopen: %v", err)
	}
	if settings == nil {
		t.Fatal("Get after reopen = nil")
	}
	if settings.DueDate != "2026-12-01" {
		t.Errorf("DueDate = %q", settings.DueDate)
	}
	if !settings.CreatedAt.Equal(created) {
		t.Errorf("CreatedAt = %v, want %v", settings.CreatedAt, created)
	}
}
