import { NextResponse } from "next/server";
import { isValidStaffRequest } from "@/lib/auth";
import {
  generateShortStudentSlug,
  getSql,
  isDatabaseConfigured,
  listStudents,
  sanitizeSlug,
} from "@/lib/db";
import type { AvatarId } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_AVATARS: AvatarId[] = ["gamer", "cyber", "robot", "ninja", "star"];

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL לא מוגדר", students: [] },
      { status: 503, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  try {
    const students = await listStudents();
    return NextResponse.json(
      { students },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("GET /api/students error:", err);
    return NextResponse.json(
      { error: "שגיאה בטעינת התלמידים" },
      { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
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
      id?: unknown;
      name?: unknown;
      avatar?: unknown;
      points_per_medal?: unknown;
    };

    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 50) {
      return NextResponse.json(
        { error: "יש להזין שם תלמיד תקין (עד 50 תווים)" },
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

    const customId =
      typeof body.id === "string" && body.id.trim().length > 0
        ? sanitizeSlug(body.id)
        : "";
    const id = customId || (await generateShortStudentSlug(name));

    const sql = getSql();
    const rows = await sql`
      INSERT INTO students (id, name, avatar, total_points, points_per_medal)
      VALUES (${id}, ${name}, ${avatar}, 0, ${pointsPerMedal})
      RETURNING id, name, avatar, total_points, points_per_medal, created_at
    `;

    return NextResponse.json({ student: rows[0] }, { status: 201 });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr?.code === "23505") {
      return NextResponse.json(
        { error: "מזהה התלמיד (URL) כבר קיים במערכת" },
        { status: 409 }
      );
    }
    console.error("POST /api/students error:", err);
    return NextResponse.json(
      { error: "שגיאה ביצירת התלמיד" },
      { status: 500 }
    );
  }
}
