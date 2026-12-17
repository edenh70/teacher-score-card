import { NextResponse } from "next/server";
import {
  getExpectedStaffToken,
  isValidStaffRequest,
  verifyStaffPin,
} from "@/lib/auth";

export async function GET(request: Request) {
  return NextResponse.json({
    valid: isValidStaffRequest(request),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { pin?: unknown };
    const pin = typeof body?.pin === "string" ? body.pin : "";

    if (!pin || !verifyStaffPin(pin)) {
      return NextResponse.json(
        { ok: false, error: "קוד צוות שגוי" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      ok: true,
      token: getExpectedStaffToken(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "בקשה לא תקינה" },
      { status: 400 }
    );
  }
}
