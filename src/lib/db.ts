import { neon } from "@neondatabase/serverless";
import type { AvatarId, PointLog, PointLogWithStudent, Student } from "./types";

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured");
  }
  return neon(url);
}

export function isMissingTableError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; message?: string };
  return (
    e.code === "42P01" ||
    (typeof e.message === "string" && e.message.includes("does not exist"))
  );
}

const VALID_AVATARS: AvatarId[] = ["gamer", "cyber", "robot", "ninja", "star"];

function normalizeAvatar(val: unknown): AvatarId {
  if (typeof val === "string" && VALID_AVATARS.includes(val as AvatarId)) {
    return val as AvatarId;
  }
  return "gamer";
}

function mapStudent(row: Record<string, unknown>): Student {
  return {
    id: String(row.id),
    name: String(row.name),
    avatar: normalizeAvatar(row.avatar),
    total_points: Number(row.total_points ?? 0),
    points_per_medal: Number(row.points_per_medal ?? 45),
    created_at: new Date(String(row.created_at ?? Date.now())).toISOString(),
  };
}

function mapLog(row: Record<string, unknown>): PointLog {
  return {
    id: Number(row.id),
    student_id: String(row.student_id),
    criteria_entry: Number(row.criteria_entry),
    criteria_focus: Number(row.criteria_focus),
    criteria_finish: Number(row.criteria_finish),
    total_added: Number(row.total_added),
    created_at: new Date(String(row.created_at ?? Date.now())).toISOString(),
  };
}

export async function initializeDatabase(): Promise<{
  seeded: boolean;
  students: Student[];
}> {
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      avatar TEXT NOT NULL DEFAULT 'gamer',
      total_points INTEGER NOT NULL DEFAULT 0 CHECK (total_points >= 0),
      points_per_medal INTEGER NOT NULL DEFAULT 45 CHECK (points_per_medal >= 3),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS point_logs (
      id SERIAL PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      criteria_entry INTEGER NOT NULL CHECK (criteria_entry BETWEEN 0 AND 3),
      criteria_focus INTEGER NOT NULL CHECK (criteria_focus BETWEEN 0 AND 3),
      criteria_finish INTEGER NOT NULL CHECK (criteria_finish BETWEEN 0 AND 3),
      total_added INTEGER NOT NULL CHECK (total_added BETWEEN 0 AND 9),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_point_logs_student_created
      ON point_logs (student_id, created_at DESC)
  `;

  const existing = await sql`SELECT COUNT(*)::int AS cnt FROM students`;
  const count = Number(existing[0]?.cnt ?? 0);
  let seeded = false;

  if (count === 0) {
    await sql`
      INSERT INTO students (id, name, avatar, total_points, points_per_medal)
      VALUES ('daniel-10', 'דניאל', 'gamer', 18, 45)
      ON CONFLICT (id) DO NOTHING
    `;
    await sql`
      INSERT INTO point_logs (student_id, criteria_entry, criteria_focus, criteria_finish, total_added)
      VALUES
        ('daniel-10', 3, 3, 3, 9),
        ('daniel-10', 3, 3, 3, 9)
    `;
    seeded = true;
  }

  const students = await listStudents();
  return { seeded, students };
}

export async function listStudents(): Promise<Student[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, avatar, total_points, points_per_medal, created_at
    FROM students
    ORDER BY created_at ASC
  `;
  return rows.map((r) => mapStudent(r as Record<string, unknown>));
}

export async function getStudentWithTodayPoints(studentId: string): Promise<{
  student: Student | null;
  todayPoints: number;
  recentLogs: PointLog[];
}> {
  const sql = getSql();
  const studentRows = await sql`
    SELECT id, name, avatar, total_points, points_per_medal, created_at
    FROM students
    WHERE id = ${studentId}
    LIMIT 1
  `;

  if (studentRows.length === 0) {
    return { student: null, todayPoints: 0, recentLogs: [] };
  }

  const todayRows = await sql`
    SELECT COALESCE(SUM(total_added), 0)::int AS today_points
    FROM point_logs
    WHERE student_id = ${studentId}
      AND created_at >= date_trunc('day', NOW() AT TIME ZONE 'Asia/Jerusalem') AT TIME ZONE 'Asia/Jerusalem'
  `;

  const logRows = await sql`
    SELECT id, student_id, criteria_entry, criteria_focus, criteria_finish, total_added, created_at
    FROM point_logs
    WHERE student_id = ${studentId}
    ORDER BY created_at DESC, id DESC
    LIMIT 15
  `;

  return {
    student: mapStudent(studentRows[0] as Record<string, unknown>),
    todayPoints: Number(todayRows[0]?.today_points ?? 0),
    recentLogs: logRows.map((r) => mapLog(r as Record<string, unknown>)),
  };
}

export async function listRecentLogsWithStudent(
  limit: number = 50
): Promise<PointLogWithStudent[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      l.id,
      l.student_id,
      l.criteria_entry,
      l.criteria_focus,
      l.criteria_finish,
      l.total_added,
      l.created_at,
      s.name AS student_name,
      s.avatar AS student_avatar
    FROM point_logs l
    INNER JOIN students s ON s.id = l.student_id
    ORDER BY l.created_at DESC, l.id DESC
    LIMIT ${limit}
  `;

  return rows.map((r) => {
    const row = r as Record<string, unknown>;
    return {
      ...mapLog(row),
      student_name: String(row.student_name),
      student_avatar: normalizeAvatar(row.student_avatar),
    };
  });
}
