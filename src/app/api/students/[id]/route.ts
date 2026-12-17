import { NextResponse } from "next/server";
import { isValidStaffRequest } from "@/lib/auth";
import {
  getSql,
  getStudentWithTodayPoints,
  isDatabaseConfigured,
} from "@/lib/db";
import type { AvatarId } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_AVATARS: AvatarId[] = ["gamer", "cyber", "robot", "ninja", "star"];

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL לא מוגדר" },
      { status: 503, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  try {
    const { id } = await context.params;
    const data = await getStudentWithTodayPoints(id);
    if (!data.student) {
      return NextResponse.json(
        { error: "תלמיד לא נמצא" },
        { status: 404, headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err) {
    console.error("GET /api/students/[id] error:", err);
    return NextResponse.json(
      { error: "שגיאה בטעינת נתונים" },
      { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!isValidStaffRequest(request)) {
    return NextResponse.json({ error: "נדרשת הרשאת צוות" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL לא מוגדר" }, { status: 503 });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      name?: unknown;
      avatar?: unknown;
      points_per_medal?: unknown;
    };

    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 50) {
      return NextResponse.json(
        { error: "יש להזין שם תלמיד תקין" },
        { status: 400 }
      );
    }

    const avatar: AvatarId =
      typeof body.avatar === "string" &&
      VALID_AVATARS.includes(body.avatar as AvatarId)
        ? (body.avatar as AvatarId)
        : "gamer";

    const rawPoints = Number(body.points_per_medal ?? 45);
    const pointsPerMedal =
      Number.isInteger(rawPoints) && rawPoints >= 3 && rawPoints <= 300
        ? rawPoints
        : 45;

    const sql = getSql();
    const rows = await sql`
      UPDATE students
      SET name = ${name},
          avatar = ${avatar},
          points_per_medal = ${pointsPerMedal}
      WHERE id = ${id}
      RETURNING id, name, avatar, total_points, points_per_medal, created_at
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: "תלמיד לא נמצא" }, { status: 404 });
    }

    return NextResponse.json({ student: rows[0] });
  } catch (err) {
    console.error("PATCH /api/students/[id] error:", err);
    return NextResponse.json({ error: "שגיאה בעדכון התלמיד" }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isValidStaffRequest(request)) {
    return NextResponse.json({ error: "נדרשת הרשאת צוות" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL לא מוגדר" }, { status: 503 });
  }

  try {
    const { id } = await context.params;
    const sql = getSql();
    const rows = await sql`
      DELETE FROM students
      WHERE id = ${id}
      RETURNING id
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: "תלמיד לא נמצא" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("DELETE /api/students/[id] error:", err);
    return NextResponse.json({ error: "שגיאה במחיקת התלמיד" }, { status: 500 });
  }
}
