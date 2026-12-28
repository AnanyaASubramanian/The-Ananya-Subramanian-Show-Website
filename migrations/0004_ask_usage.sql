-- One row per AI answer requested on Ask the Show. It never holds the question. The visitor hash is
-- cleared after an hour. The remaining row only counts towards the daily and monthly caps.
CREATE TABLE ask_usage (
  id INTEGER PRIMARY KEY,
  visitor_hash TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX ask_usage_created ON ask_usage (created_at);
