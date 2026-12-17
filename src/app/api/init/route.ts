import { NextResponse } from "next/server";
import { initializeDatabase, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

async function handleInit() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: "משתנה הסביבה DATABASE_URL אינו מוגדר. יש לחבר מסד נתונים Neon בהגדרות הפרויקט.",
      },
      { status: 503 }
    );
  }

  try {
    const result = await initializeDatabase();
    return NextResponse.json({
      ok: true,
      seeded: result.seeded,
      students: result.students,
    });
  } catch (err) {
    console.error("DB init error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: "אירעה שגיאה באתחול מסד הנתונים.",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return handleInit();
}

export async function POST() {
  return handleInit();
}
