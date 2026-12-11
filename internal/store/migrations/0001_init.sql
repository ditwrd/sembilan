-- +goose Up
CREATE TABLE settings (
    id         INTEGER PRIMARY KEY CHECK (id = 1),
    due_date   TEXT NOT NULL,              -- YYYY-MM-DD
    created_at TEXT NOT NULL,              -- RFC3339 UTC
    updated_at TEXT NOT NULL
);

-- +goose Down
DROP TABLE settings;
