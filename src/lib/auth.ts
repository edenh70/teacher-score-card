import crypto from "node:crypto";

export function getStaffPin(): string {
  const pin = process.env.STAFF_PIN?.trim();
  return pin && pin.length > 0 ? pin : "1234";
}

export function getExpectedStaffToken(): string {
  const pin = getStaffPin();
  return crypto
    .createHmac("sha256", "maslul-hahatzlachot-staff-v1")
    .update(pin)
    .digest("hex");
}

export function verifyStaffPin(candidatePin: string): boolean {
  const expected = getStaffPin();
  const a = Buffer.from(candidatePin.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isValidStaffToken(token: string | null | undefined): boolean {
  if (!token) return false;
  const expected = getExpectedStaffToken();
  const a = Buffer.from(token.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isValidStaffRequest(request: Request): boolean {
  const token = request.headers.get("x-staff-token");
  return isValidStaffToken(token);
}
