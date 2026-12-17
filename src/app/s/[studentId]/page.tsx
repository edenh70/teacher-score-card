import Link from "next/link";
import { StudentPortal } from "@/components/StudentPortal";
import {
  getStudentWithTodayPoints,
  isDatabaseConfigured,
  isMissingTableError,
} from "@/lib/db";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ studentId: string }>;
};

export default async function StudentNfcPage({ params }: PageProps) {
  const { studentId } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center p-6 text-center">
        <div className="arcade-card w-full rounded-3xl p-6">
          <h1 className="text-xl font-black text-white">מסד הנתונים טרם חובר</h1>
          <p className="mt-2 text-sm text-slate-300">
            יש להגדיר את משתנה הסביבה DATABASE_URL ולחזור למסך הבית לאתחול.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-xl bg-cyan-neon px-5 py-2.5 text-sm font-black text-navy"
          >
            למסך הבית
          </Link>
        </div>
      </div>
    );
  }

  let data: Awaited<ReturnType<typeof getStudentWithTodayPoints>> | null = null;
  let needsInit = false;

  try {
    data = await getStudentWithTodayPoints(studentId);
  } catch (err) {
    if (isMissingTableError(err)) {
      needsInit = true;
    } else {
      throw err;
    }
  }

  if (needsInit) {
    return (
      <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center p-6 text-center">
        <div className="arcade-card w-full rounded-3xl p-6">
          <h1 className="text-xl font-black text-cyan-neon">הטבלאות טרם נוצרו</h1>
          <p className="mt-2 text-sm text-slate-300">
            לחצו למטה כדי לאתחל את מסד הנתונים וליצור את התלמיד לדוגמה.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-xl bg-cyan-neon px-5 py-2.5 text-sm font-black text-navy"
          >
            אתחול ממסך הבית
          </Link>
        </div>
      </div>
    );
  }

  if (!data?.student) {
    return (
      <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center p-6 text-center">
        <div className="arcade-card w-full rounded-3xl p-6">
          <h1 className="text-2xl font-black text-gold">תלמיד לא נמצא</h1>
          <p className="mt-2 text-sm text-slate-300">
            קישור ה-NFC (<span dir="ltr" className="font-mono text-cyan-neon">{studentId}</span>) אינו משויך לתלמיד במערכת.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-white/15 bg-surface px-4 py-2.5 text-sm font-bold text-white"
            >
              מסך הבית
            </Link>
            <Link
              href="/admin"
              className="rounded-xl bg-cyan-neon px-4 py-2.5 text-sm font-black text-navy"
            >
              ניהול מחנכת
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <StudentPortal
      initialStudent={data.student}
      initialTodayPoints={data.todayPoints}
    />
  );
}
