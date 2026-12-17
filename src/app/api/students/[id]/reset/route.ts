import { NextResponse } from "next/server";
import { isValidStaffRequest } from "@/lib/auth";
import { isDatabaseConfigured, resetStudentPoints } from "@/lib/db";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  if (!isValidStaffRequest(request)) {
    return NextResponse.json({ error: "נדרשת הרשאת צוות" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL לא מוגדר" }, { status: 503 });
  }

  try {
    const { id } = await context.params;
    const student = await resetStudentPoints(id);
    if (!student) {
      return NextResponse.json({ error: "תלמיד לא נמצא" }, { status: 404 });
    }

    return NextResponse.json(
      { ok: true, student },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("POST /api/students/[id]/reset error:", err);
    return NextResponse.json(
      { error: "שגיאה באיפוס הנקודות" },
      { status: 500 }
    );
  }
}
