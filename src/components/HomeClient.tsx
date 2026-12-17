"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Database, ShieldCheck, Sparkles } from "lucide-react";
import { calculateProgress } from "@/lib/points";
import type { Student } from "@/lib/types";
import { PixelAvatar } from "./PixelAvatar";
import { StarCoinIcon } from "./StarCoinIcon";

interface HomeClientProps {
  initialStudents: Student[];
  dbConfigured: boolean;
  needsInit: boolean;
}

export function HomeClient({
  initialStudents,
  dbConfigured,
  needsInit: initialNeedsInit,
}: HomeClientProps) {
  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [needsInit, setNeedsInit] = useState(initialNeedsInit);
  const [initializing, setInitializing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleInit() {
    setInitializing(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/init", { method: "POST" });
      const data = (await res.json()) as {
        ok?: boolean;
        seeded?: boolean;
        students?: Student[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "שגיאה באתחול מסד הנתונים");
        return;
      }
      setStudents(data.students ?? []);
      setNeedsInit(false);
      setStatusMsg(
        data.seeded
          ? "מסד הנתונים אותחל ונוצר התלמיד לדוגמה (דניאל)!"
          : "מסד הנתונים מוכן לשימוש!"
      );
    } catch {
      setErrorMsg("תקלה בחיבור לשרת");
    } finally {
      setInitializing(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-between px-4 py-6">
      <div>
        {/* Hero */}
        <header className="mb-6 text-center">
          <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-cyan-neon/40 bg-cyan-neon/10 px-3 py-1 text-xs font-bold text-cyan-neon">
            <Sparkles className="h-3.5 w-3.5" />
            חיזוק חיובי מבוסס NFC
          </div>
          <h1 className="neon-text-cyan text-3xl font-black text-white">
            מסלול ההצלחות
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            סרקו תג NFC של תלמיד או בחרו מהרשימה
          </p>
        </header>

        {/* Init / Seed Card when needed */}
        {!dbConfigured ? (
          <div className="arcade-card mb-5 rounded-3xl border-amber-400/40 p-4 text-center">
            <Database className="mx-auto mb-2 h-7 w-7 text-gold" />
            <h2 className="text-base font-black text-white">
              חסר חיבור למסד נתונים
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              חברו את Neon Postgres והגדירו{" "}
              <code dir="ltr" className="text-cyan-neon">
                DATABASE_URL
              </code>{" "}
              בהגדרות הסביבה ב-Vercel.
            </p>
          </div>
        ) : (
          (needsInit || students.length === 0) && (
            <div className="arcade-card mb-5 rounded-3xl p-4 text-center">
              <Database className="mx-auto mb-2 h-7 w-7 text-cyan-neon" />
              <h2 className="text-base font-black text-white">
                אתחול ראשוני מהיר
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                לחיצה אחת תיצור את הטבלאות ב-Neon ותוסיף תלמיד לדוגמה (דניאל).
              </p>
              <button
                type="button"
                disabled={initializing}
                onClick={() => void handleInit()}
                className="mt-3 w-full rounded-xl bg-gradient-to-r from-cyan-neon to-sky-400 py-2.5 text-sm font-black text-navy shadow-neon-cyan transition active:scale-95 disabled:opacity-50"
              >
                {initializing
                  ? "מאתחל..."
                  : "אתחול מסד נתונים ויצירת תלמיד לדוגמה"}
              </button>
            </div>
          )
        )}

        {statusMsg && (
          <p className="mb-4 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-center text-xs font-bold text-emerald-200">
            {statusMsg}
          </p>
        )}
        {errorMsg && (
          <p className="mb-4 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-center text-xs font-bold text-rose-200">
            {errorMsg}
          </p>
        )}

        {/* Students List */}
        {students.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="px-1 text-xs font-bold text-slate-400">
              כרטיסי תלמידים פעילים:
            </h2>
            {students.map((student) => {
              const prog = calculateProgress(
                student.total_points,
                student.points_per_medal
              );
              return (
                <Link
                  key={student.id}
                  href={`/s/${student.id}`}
                  className="arcade-card flex items-center justify-between gap-3 rounded-2xl p-3.5 transition hover:border-cyan-neon/60 active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3">
                    <PixelAvatar avatar={student.avatar} size={46} />
                    <div>
                      <p className="text-base font-black text-white">
                        {student.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2.5 text-xs font-bold text-slate-300">
                        <span className="inline-flex items-center gap-1 text-gold">
                          <StarCoinIcon size={14} />
                          {student.total_points}
                        </span>
                        <span>🏅 {prog.medalsTotal}</span>
                        <span>🏆 {prog.trophies}</span>
                      </div>
                    </div>
                  </div>
                  <ArrowLeft className="h-5 w-5 text-cyan-neon" />
                </Link>
              );
            })}
          </section>
        )}
      </div>

      {/* Footer Admin Link */}
      <footer className="mt-8 space-y-2">
        <Link
          href="/admin"
          className="arcade-card flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-black text-cyan-neon transition hover:border-cyan-neon/60 active:scale-95"
        >
          <ShieldCheck className="h-4 w-4" />
          פאנל ניהול מחנכת (/admin)
        </Link>
      </footer>
    </div>
  );
}
