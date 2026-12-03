-- One row per verified contact-form submission. The three hashes are cleared after
-- about an hour. The remaining row only counts towards the daily and monthly caps.
CREATE TABLE inquiry_submissions (
  id INTEGER PRIMARY KEY,
  visitor_hash TEXT,
  sender_hash TEXT,
  content_hash TEXT,
  status TEXT NOT NULL CHECK (status IN ('sending','accepted','failed','uncertain')),
  created_at INTEGER NOT NULL
);
CREATE INDEX inquiry_submissions_created ON inquiry_submissions (created_at);
CREATE INDEX inquiry_submissions_hashed ON inquiry_submissions (created_at) WHERE visitor_hash IS NOT NULL;
