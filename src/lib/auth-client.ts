export const STAFF_AUTH_KEY = "staff_auth";

export function getStaffToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STAFF_AUTH_KEY);
  } catch {
    return null;
  }
}

export function setStaffToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STAFF_AUTH_KEY, token);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearStaffToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STAFF_AUTH_KEY);
  } catch {
    // Ignore
  }
}

export function getStaffHeaders(): Record<string, string> {
  const token = getStaffToken();
  return token ? { "x-staff-token": token } : {};
}
