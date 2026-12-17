import { HomeClient } from "@/components/HomeClient";
import {
  isDatabaseConfigured,
  isMissingTableError,
  listStudents,
} from "@/lib/db";
import type { Student } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const dbConfigured = isDatabaseConfigured();
  let students: Student[] = [];
  let needsInit = false;

  if (dbConfigured) {
    try {
      students = await listStudents();
    } catch (err) {
      if (isMissingTableError(err)) {
        needsInit = true;
      } else {
        console.error("HomePage DB load error:", err);
      }
    }
  }

  return (
    <HomeClient
      initialStudents={students}
      dbConfigured={dbConfigured}
      needsInit={needsInit}
    />
  );
}
