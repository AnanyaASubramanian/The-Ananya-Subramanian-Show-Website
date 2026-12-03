CREATE TABLE newsletter_quota_alerts (
  threshold INTEGER PRIMARY KEY CHECK (threshold IN (500,800,900,950,1000)),
  status TEXT NOT NULL CHECK (status IN ('pending','sending','accepted','uncertain')),
  provider_id TEXT,
  updated_at INTEGER NOT NULL
);
