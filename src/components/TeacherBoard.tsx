"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  DoorOpen,
  Eye,
  Flag,
  Headphones,
  LogOut,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { getStaffHeaders } from "@/lib/auth-client";
import { calculateProgress } from "@/lib/points";
import type { PointLog, Student } from "@/lib/types";
import { PixelAvatar } from "./PixelAvatar";
import { StarCoinIcon } from "./StarCoinIcon";

interface TeacherBoardProps {
  student: Student;
  onStudentUpdated: (student: Student, pointsDelta: number) => void;
  onSwitchToStudentView: () => void;
  onLogoutStaff: () => void;
}

type ScoreValue = 0 | 1 | 2 | 3 | null;

interface CriterionConfig {
  key: "entry" | "focus" | "finish";
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const CRITERIA: CriterionConfig[] = [
  { key: "entry", label: "כניסה לשיעור / השתתפות", Icon: DoorOpen },
  { key: "focus", label: "הקשבה והתמדה", Icon: Headphones },
  { key: "finish", label: "סיום שיעור בהצלחה", Icon: Flag },
];

const SCORE_OPTIONS: Array<{ val: 0 | 1 | 2 | 3 }> = [
  { val: 0 },
  { val: 1 },
  { val: 2 },
  { val: 3 },
];

export function TeacherBoard({
  student,
  onStudentUpdated,
  onSwitchToStudentView,
  onLogoutStaff,
}: TeacherBoardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scores, setScores] = useState<{
    entry: ScoreValue;
    focus: ScoreValue;
    finish: ScoreValue;
  }>({
    entry: null,
    focus: null,
    finish: null,
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [undoState, setUndoState] = useState<{
    log: PointLog;
    secondsLeft: number;
  } | null>(null);
  const [undoing, setUndoing] = useState(false);

  useEffect(() => {
    if (!undoState) return;
    if (undoState.secondsLeft <= 0) {
      setUndoState(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setUndoState((prev) =>
        prev ? { ...prev, secondsLeft: prev.secondsLeft - 1 } : null
      );
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [undoState]);

  const progress = calculateProgress(
    student.total_points,
    student.points_per_medal
  );

  const hasAnySelection =
    scores.entry !== null || scores.focus !== null || scores.finish !== null;
  const currentSum =
    (scores.entry ?? 0) + (scores.focus ?? 0) + (scores.finish ?? 0);

  function setCriterionScore(
    key: "entry" | "focus" | "finish",
    value: 0 | 1 | 2 | 3
  ) {
    setErrorMsg(null);
    setScores((prev) => ({ ...prev, [key]: value }));
  }

  function handleAllThree() {
    setErrorMsg(null);
    setScores({ entry: 3, focus: 3, finish: 3 });
  }

  async function handleSubmit() {
    if (!hasAnySelection || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);

    const payload = {
      studentId: student.id,
      entry: scores.entry ?? 0,
      focus: scores.focus ?? 0,
      finish: scores.finish ?? 0,
    };

    try {
      const res = await fetch("/api/points", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getStaffHeaders(),
        },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        log?: PointLog;
        student?: Student;
        error?: string;
      };

      if (!res.ok || !data.log || !data.student) {
        setErrorMsg(data.error || "שגיאה בשמירת הנקודות");
        return;
      }

      onStudentUpdated(data.student, data.log.total_added);
      setScores({ entry: null, focus: null, finish: null });
      setUndoState({ log: data.log, secondsLeft: 10 });
    } catch {
      setErrorMsg("בעיית תקשורת בשמירה, נסו שוב");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUndo() {
    if (!undoState || undoing) return;
    setUndoing(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/points/${undoState.log.id}`, {
        method: "DELETE",
        headers: {
          ...getStaffHeaders(),
        },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        student?: Student;
        error?: string;
      };

      if (!res.ok || !data.student) {
        setErrorMsg(data.error || "לא ניתן לבטל כעת");
        return;
      }

      onStudentUpdated(data.student, -undoState.log.total_added);
      setUndoState(null);
    } catch {
      setErrorMsg("שגיאה בביטול הרשומה");
    } finally {
      setUndoing(false);
    }
  }

  return (
    <div className="relative mx-auto flex h-[100dvh] max-h-[100dvh] w-full max-w-md flex-col justify-between overflow-hidden px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.65rem,env(safe-area-inset-bottom))]">
      {/* Compact Top Bar */}
      <header className="arcade-card shrink-0 rounded-2xl px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <PixelAvatar avatar={student.avatar} size={42} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-base font-extrabold text-white">
                  {student.name}
                </h1>
                <span className="rounded-md bg-cyan-neon/15 px-1.5 py-0.5 text-[10px] font-bold text-cyan-neon">
                  לוח מורה
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2.5 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1 font-bold text-gold">
                  <StarCoinIcon size={14} />
                  {student.total_points}
                </span>
                <span>🏅 {progress.medalsTotal}</span>
                <span>🏆 {progress.trophies}</span>
              </div>
            </div>
          </div>

          <div className="relative flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onSwitchToStudentView}
              className="flex items-center gap-1 rounded-xl border border-cyan-neon/35 bg-cyan-neon/10 px-2.5 py-1.5 text-xs font-bold text-cyan-neon transition active:scale-95"
            >
              <Eye className="h-3.5 w-3.5" />
              תצוגת תלמיד
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="הגדרות צוות"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-navy/80 text-slate-300 transition hover:border-cyan-neon/40 hover:text-white active:scale-95"
            >
              <Settings className="h-4 w-4" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="arcade-card absolute left-0 top-10 z-30 w-44 rounded-2xl p-1.5 shadow-xl">
                  <Link
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
                  >
                    <ShieldCheck className="h-4 w-4 text-cyan-neon" />
                    ניהול מחנכת
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogoutStaff();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/15"
                  >
                    <LogOut className="h-4 w-4" />
                    התנתק ממצב מורה
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Compact Progress Bar */}
        <div className="mt-2">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold">
            <span className="text-slate-300">
              {progress.pointsInCurrentTrack} / {student.points_per_medal} נקודות למדליה
            </span>
            <span className="text-gold">{progress.progressPercent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-navy/90 p-0.5 ring-1 ring-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-l from-cyan-neon to-gold transition-all duration-300"
              style={{ width: `${Math.max(4, progress.progressPercent)}%` }}
            />
          </div>
        </div>
      </header>

      {/* Quick Action Bar */}
      <div className="my-1.5 flex shrink-0 items-center justify-between gap-2 px-0.5">
        <span className="text-xs font-bold text-slate-300">
          הענקת נקודות לשיעור:
        </span>
        <button
          type="button"
          onClick={handleAllThree}
          className="inline-flex items-center gap-1.5 rounded-xl border border-gold/60 bg-gradient-to-r from-amber-500/25 to-yellow-500/20 px-3.5 py-1.5 text-xs font-extrabold text-gold shadow-neon-gold transition active:scale-95"
        >
          <Sparkles className="h-3.5 w-3.5" />
          הכל 3 ⭐
        </button>
      </div>

      {/* 3 Fixed Criteria Cards - fit without scrolling */}
      <main className="flex min-h-0 flex-1 flex-col justify-center gap-2">
        {CRITERIA.map(({ key, label, Icon }) => {
          const selected = scores[key];
          return (
            <section
              key={key}
              className="arcade-card flex flex-1 flex-col justify-between rounded-2xl px-3 py-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-neon/10 text-cyan-neon">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="text-sm font-extrabold text-white">{label}</h2>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    selected !== null
                      ? "bg-gold/20 text-gold"
                      : "bg-white/5 text-slate-400"
                  }`}
                >
                  {selected !== null ? `${selected} נק׳` : "לא נבחר"}
                </span>
              </div>

              <div className="mt-1.5 grid grid-cols-4 gap-2">
                {SCORE_OPTIONS.map(({ val }) => {
                  const isActive = selected === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCriterionScore(key, val)}
                      className={`flex h-12 flex-col items-center justify-center rounded-xl border-2 transition active:scale-95 ${
                        isActive
                          ? val === 0
                            ? "border-slate-300 bg-slate-600/40 text-white shadow-[0_0_12px_rgba(148,163,184,0.35)]"
                            : "border-gold bg-gradient-to-b from-amber-400/30 to-amber-600/25 text-gold shadow-neon-gold"
                          : "border-white/10 bg-navy/80 text-slate-300 hover:border-cyan-neon/40"
                      }`}
                    >
                      <span className="text-base font-black leading-none">
                        {val}
                      </span>
                      {val > 0 ? (
                        <span className="mt-1 flex items-center gap-0.5">
                          {Array.from({ length: val }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-2.5 w-2.5 ${
                                isActive
                                  ? "fill-gold text-gold"
                                  : "fill-amber-400/70 text-amber-400/70"
                              }`}
                            />
                          ))}
                        </span>
                      ) : (
                        <span className="mt-0.5 text-[9px] font-semibold text-slate-400">
                          ללא
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>

      {/* Error + Full-width Glowing Submit */}
      <footer className="mt-2 shrink-0">
        {errorMsg && (
          <p className="mb-1.5 rounded-lg bg-rose-500/15 px-3 py-1 text-center text-xs font-bold text-rose-300">
            {errorMsg}
          </p>
        )}

        <button
          type="button"
          disabled={!hasAnySelection || submitting}
          onClick={() => void handleSubmit()}
          className={`flex h-13 w-full items-center justify-center gap-2 rounded-2xl py-3 text-base font-black transition active:scale-[0.98] ${
            hasAnySelection
              ? "bg-gradient-to-r from-cyan-neon via-sky-400 to-cyan-neon text-navy shadow-neon-cyan"
              : "cursor-not-allowed border border-white/10 bg-surface/70 text-slate-400"
          }`}
        >
          <StarCoinIcon size={20} />
          <span>
            {submitting
              ? "שומר..."
              : `אישור והענקת ${currentSum} נקודות`}
          </span>
        </button>
      </footer>

      {/* Post-Submit Confirmation & 10-second Undo Overlay */}
      {undoState && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-navy/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-3xl border-2 border-emerald-400/70 bg-[#0D2329] p-5 text-center shadow-[0_0_32px_rgba(16,185,129,0.45)]">
            <div className="mx-auto mb-2.5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h3 className="text-xl font-black text-white">
              +{undoState.log.total_added} נקודות נשמרו!
            </h3>
            <p className="mt-1 text-xs font-medium text-emerald-200/80">
              הניקוד עודכן מיידית במסלול של {student.name}
            </p>

            {/* 10s countdown bar */}
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-emerald-950">
              <div
                className="h-full bg-emerald-400 transition-all duration-1000 ease-linear"
                style={{ width: `${(undoState.secondsLeft / 10) * 100}%` }}
              />
            </div>

            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                disabled={undoing}
                onClick={() => void handleUndo()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 py-2.5 text-sm font-bold text-amber-200 transition active:scale-95 disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
                בטל ({undoState.secondsLeft})
              </button>
              <button
                type="button"
                onClick={() => setUndoState(null)}
                className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-black text-navy transition active:scale-95"
              >
                סגור
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
