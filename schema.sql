CREATE TABLE IF NOT EXISTS internships (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  domain TEXT NOT NULL,
  mode TEXT NOT NULL,
  location TEXT NOT NULL,
  skills TEXT NOT NULL,
  openings INTEGER NOT NULL CHECK (openings >= 0)
);