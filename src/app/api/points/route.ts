import { NextResponse } from "next/server";
import { isValidStaffRequest } from "@/lib/auth";
import { getSql, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

function isValidScore(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 3;
}

export async function POST(request: Request) {
  if (!isValidStaffRequest(request)) {
    return NextResponse.json({ error: "נדרשת הרשאת צוות" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL לא מוגדר" }, { status: 503 });
  }

  try {
    const body = (await request.json()) as {
      studentId?: unknown;
      entry?: unknown;
      focus?: unknown;
      finish?: unknown;
    };

    const studentId = typeof body.studentId === "string" ? body.studentId.trim() : "";
    const entry = Number(body.entry);
    const focus = Number(body.focus);
    const finish = Number(body.finish);

    if (
      !studentId ||
      !isValidScore(entry) ||
      !isValidScore(focus) ||
      !isValidScore(finish)
    ) {
      return NextResponse.json(
        { error: "נתוני הניקוד אינם תקינים" },
        { status: 400 }
      );
    }

    const totalAdded = entry + focus + finish;
    const sql = getSql();

    const rows = await sql`
      WITH inserted_log AS (
        INSERT INTO point_logs (student_id, criteria_entry, criteria_focus, criteria_finish, total_added)
        SELECT id, ${entry}, ${focus}, ${finish}, ${totalAdded}
        FROM students
        WHERE id = ${studentId}
        RETURNING id, student_id, criteria_entry, criteria_focus, criteria_finish, total_added, created_at
      ),
      updated_student AS (
        UPDATE students
        SET total_points = total_points + ${totalAdded}
        WHERE id IN (SELECT student_id FROM inserted_log)
        RETURNING id, name, avatar, total_points, points_per_medal, created_at
      )
      SELECT
        row_to_json(inserted_log.*) AS log,
        row_to_json(updated_student.*) AS student
      FROM inserted_log
      CROSS JOIN updated_student
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: "תלמיד לא נמצא" }, { status: 404 });
    }

    return NextResponse.json(
      {
        log: rows[0].log,
        student: rows[0].student,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/points error:", err);
    return NextResponse.json(
      { error: "שגיאה בשמירת הנקודות" },
      { status: 500 }
    );
  }
}
