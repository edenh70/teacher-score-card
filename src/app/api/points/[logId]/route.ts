import { NextResponse } from "next/server";
import { isValidStaffRequest } from "@/lib/auth";
import { getSql, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ logId: string }>;
};

export async function DELETE(request: Request, context: RouteContext) {
  if (!isValidStaffRequest(request)) {
    return NextResponse.json({ error: "נדרשת הרשאת צוות" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL לא מוגדר" }, { status: 503 });
  }

  try {
    const { logId } = await context.params;
    const idNum = Number(logId);
    if (!Number.isInteger(idNum) || idNum <= 0) {
      return NextResponse.json({ error: "מזהה רשומה לא תקין" }, { status: 400 });
    }

    const sql = getSql();
    const rows = await sql`
      WITH deleted_log AS (
        DELETE FROM point_logs
        WHERE id = ${idNum}
        RETURNING id, student_id, criteria_entry, criteria_focus, criteria_finish, total_added, created_at
      ),
      updated_student AS (
        UPDATE students s
        SET total_points = GREATEST(0, s.total_points - d.total_added)
        FROM deleted_log d
        WHERE s.id = d.student_id
        RETURNING s.id, s.name, s.avatar, s.total_points, s.points_per_medal, s.created_at
      )
      SELECT
        row_to_json(deleted_log.*) AS deleted_log,
        row_to_json(updated_student.*) AS student
      FROM deleted_log
      CROSS JOIN updated_student
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: "הרשומה לא נמצאה" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      deletedLog: rows[0].deleted_log,
      student: rows[0].student,
    });
  } catch (err) {
    console.error("DELETE /api/points/[logId] error:", err);
    return NextResponse.json(
      { error: "שגיאה בביטול הנקודות" },
      { status: 500 }
    );
  }
}
