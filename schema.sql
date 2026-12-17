-- מסלול ההצלחות - Neon Serverless Postgres Schema

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT 'gamer',
  total_points INTEGER NOT NULL DEFAULT 0 CHECK (total_points >= 0),
  points_per_medal INTEGER NOT NULL DEFAULT 45 CHECK (points_per_medal >= 3),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS point_logs (
  id SERIAL PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  criteria_entry INTEGER NOT NULL CHECK (criteria_entry BETWEEN 0 AND 3),
  criteria_focus INTEGER NOT NULL CHECK (criteria_focus BETWEEN 0 AND 3),
  criteria_finish INTEGER NOT NULL CHECK (criteria_finish BETWEEN 0 AND 3),
  total_added INTEGER NOT NULL CHECK (total_added BETWEEN 0 AND 9),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_point_logs_student_created
  ON point_logs (student_id, created_at DESC);
