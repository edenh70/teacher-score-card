import { NextResponse } from "next/server";
import { isValidStaffRequest } from "@/lib/auth";
import {
  isDatabaseConfigured,
  isMissingTableError,
  listRecentLogsWithStudent,
} from "@/lib/db";

export async function GET(request: Request) {
  if (!isValidStaffRequest(request)) {
    return NextResponse.json({ error: "נדרשת הרשאת צוות" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL לא מוגדר", logs: [] }, { status: 503 });
  }

  try {
    const logs = await listRecentLogsWithStudent(50);
    return NextResponse.json({ logs });
  } catch (err) {
    if (isMissingTableError(err)) {
      return NextResponse.json({ logs: [], needsInit: true });
    }
    console.error("GET /api/logs error:", err);
    return NextResponse.json({ error: "שגיאה בטעינת היסטוריה" }, { status: 500 });
  }
}
