CREATE TABLE IF NOT EXISTS bids (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  contact TEXT NOT NULL,
  email TEXT NOT NULL,
  category TEXT NOT NULL,
  amount_inr INTEGER NOT NULL,
  proposal TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS bids_created_at_idx ON bids(created_at);

CREATE TABLE IF NOT EXISTS strava_tokens (
  athlete_id TEXT PRIMARY KEY,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  scope TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS strava_oauth_states (
  state TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
