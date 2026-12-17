import { NextResponse } from "next/server";
import { isValidStaffRequest } from "@/lib/auth";
import {
  getSql,
  isDatabaseConfigured,
  isMissingTableError,
  listStudents,
} from "@/lib/db";
import type { AvatarId } from "@/lib/types";

const VALID_AVATARS: AvatarId[] = ["gamer", "cyber", "robot", "ninja", "star"];

function sanitizeSlug(input: string): string {
  const ascii = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ascii.slice(0, 32);
}

function generateStudentId(name: string): string {
  const base = sanitizeSlug(name);
  const rand = Math.random().toString(36).slice(2, 6);
  return base ? `${base}-${rand}` : `s-${rand}${Date.now().toString(36).slice(-3)}`;
}

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL לא מוגדר", students: [] },
      { status: 503 }
    );
  }

  try {
    const students = await listStudents();
    return NextResponse.json({ students });
  } catch (err) {
    if (isMissingTableError(err)) {
      return NextResponse.json({ students: [], needsInit: true });
    }
    console.error("GET /api/students error:", err);
    return NextResponse.json(
      { error: "שגיאה בטעינת התלמידים" },
      { status: 500 }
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
    const id = customId || generateStudentId(name);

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
