import { HomeClient } from "@/components/HomeClient";
import {
  initializeDatabase,
  isDatabaseConfigured,
  listStudents,
} from "@/lib/db";
import type { Student } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const dbConfigured = isDatabaseConfigured();
  let demoStudent: Student | null = null;

  if (dbConfigured) {
    try {
      let students = await listStudents();
      if (students.length === 0) {
        const init = await initializeDatabase();
        students = init.students;
      }
      demoStudent = students[0] ?? null;
    } catch (err) {
      console.error("HomePage DB load error:", err);
    }
  }

  return (
    <HomeClient demoStudent={demoStudent} dbConfigured={dbConfigured} />
  );
}
