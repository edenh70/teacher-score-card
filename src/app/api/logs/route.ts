import { NextResponse } from "next/server";
import { isValidStaffRequest } from "@/lib/auth";
import {
  isDatabaseConfigured,
  isMissingTableError,
  listRecentLogsWithStudent,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isValidStaffRequest(request)) {
    return NextResponse.json(
      { error: "נדרשת הרשאת צוות" },
      { status: 401, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL לא מוגדר", logs: [] },
      { status: 503, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  try {
    const logs = await listRecentLogsWithStudent(50);
    return NextResponse.json(
      { logs },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    if (isMissingTableError(err)) {
      return NextResponse.json(
        { logs: [], needsInit: true },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }
    console.error("GET /api/logs error:", err);
    return NextResponse.json(
      { error: "שגיאה בטעינת היסטוריה" },
      { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
