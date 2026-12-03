CREATE TABLE newsletter_subscribers (
  email TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('pending','confirming','active','unsubscribed','bounced','complained')),
  token_hash TEXT UNIQUE,
  expires_at INTEGER,
  requested_at INTEGER NOT NULL,
  consent_at INTEGER,
  updated_at INTEGER NOT NULL,
  suppression_pending INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE newsletter_rate_limits (
  key TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE newsletter_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE newsletter_notifications (
  interview_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  broadcast_id TEXT UNIQUE,
  updated_at INTEGER NOT NULL
);

CREATE TABLE newsletter_delivery_events (
  event_id TEXT PRIMARY KEY,
  broadcast_id TEXT,
  event_type TEXT NOT NULL,
  recorded_at INTEGER NOT NULL
);
