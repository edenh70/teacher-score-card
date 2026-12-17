"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  History,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  clearStaffToken,
  getStaffHeaders,
  getStaffToken,
} from "@/lib/auth-client";
import { calculateProgress, POINTS_PER_CIRCLE } from "@/lib/points";
import type { AvatarId, PointLogWithStudent, Student } from "@/lib/types";
import { PinModal } from "./PinModal";
import { AVATAR_OPTIONS, PixelAvatar } from "./PixelAvatar";
import { StarCoinIcon } from "./StarCoinIcon";

interface StudentFormState {
  id: string;
  name: string;
  avatar: AvatarId;
  points_per_medal: number;
}

export function AdminDashboard() {
  const [authorized, setAuthorized] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [students, setStudents] = useState<Student[]>([]);
  const [logs, setLogs] = useState<PointLogWithStudent[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [needsInit, setNeedsInit] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Add/Edit & Demo Reset modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [resetTarget, setResetTarget] = useState<Student | null>(null);
  const [resetting, setResetting] = useState(false);
  const [form, setForm] = useState<StudentFormState>({
    id: "",
    name: "",
    avatar: "gamer",
    points_per_medal: 45,
  });
  const [savingForm, setSavingForm] = useState(false);

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    setErrorMsg(null);
    try {
      const [studentsRes, logsRes] = await Promise.all([
        fetch("/api/students", { cache: "no-store" }),
        fetch("/api/logs", { headers: getStaffHeaders(), cache: "no-store" }),
      ]);

      const studentsData = (await studentsRes.json()) as {
        students?: Student[];
        needsInit?: boolean;
        error?: string;
      };
      const logsData = (await logsRes.json()) as {
        logs?: PointLogWithStudent[];
        needsInit?: boolean;
        error?: string;
      };

      if (studentsData.needsInit || logsData.needsInit) {
        setNeedsInit(true);
      } else {
        setNeedsInit(false);
      }

      if (studentsRes.ok && studentsData.students) {
        setStudents(studentsData.students);
      } else if (studentsData.error) {
        setErrorMsg(studentsData.error);
      }

      if (logsRes.ok && logsData.logs) {
        setLogs(logsData.logs);
      }
    } catch {
      setErrorMsg("שגיאה בטעינת נתוני המערכת");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function verify() {
      const token = getStaffToken();
      if (!token) {
        if (active) {
          setAuthorized(false);
          setCheckingAuth(false);
        }
        return;
      }

      try {
        const res = await fetch("/api/auth/pin", {
          headers: getStaffHeaders(),
          cache: "no-store",
        });
        const data = (await res.json()) as { valid?: boolean };
        if (!active) return;

        if (data.valid) {
          setAuthorized(true);
        } else {
          clearStaffToken();
          setAuthorized(false);
        }
      } catch {
        if (active) setAuthorized(false);
      } finally {
        if (active) setCheckingAuth(false);
      }
    }

    void verify();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authorized) {
      void loadDashboardData();
    }
  }, [authorized, loadDashboardData]);

  async function handleInitDb() {
    setLoadingData(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/init", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "שגיאה באתחול מסד הנתונים");
        return;
      }
      await loadDashboardData();
    } catch {
      setErrorMsg("שגיאה באתחול מסד הנתונים");
    } finally {
      setLoadingData(false);
    }
  }

  async function handleCopyNfcLink(studentId: string) {
    const url = `${window.location.origin}/s/${studentId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(studentId);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.prompt("העתיקו את הקישור לתג ה-NFC:", url);
    }
  }

  function openAddModal() {
    setEditingStudent(null);
    setForm({
      id: "",
      name: "",
      avatar: "gamer",
      points_per_medal: 45,
    });
    setModalOpen(true);
  }

  function openEditModal(student: Student) {
    setEditingStudent(student);
    setForm({
      id: student.id,
      name: student.name,
      avatar: student.avatar,
      points_per_medal: student.points_per_medal,
    });
    setModalOpen(true);
  }

  async function handleSaveStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || savingForm) return;
    setSavingForm(true);
    setErrorMsg(null);

    try {
      const url = editingStudent
        ? `/api/students/${editingStudent.id}`
        : "/api/students";
      const method = editingStudent ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...getStaffHeaders(),
        },
        body: JSON.stringify({
          id: form.id.trim() || undefined,
          name: form.name.trim(),
          avatar: form.avatar,
          points_per_medal: Number(form.points_per_medal) || 45,
        }),
      });

      const data = (await res.json()) as { student?: Student; error?: string };
      if (!res.ok || !data.student) {
        setErrorMsg(data.error || "שגיאה בשמירת פרטי התלמיד");
        return;
      }

      setModalOpen(false);
      await loadDashboardData();
    } catch {
      setErrorMsg("שגיאה בשמירת התלמיד");
    } finally {
      setSavingForm(false);
    }
  }

  async function handleDeleteStudent(student: Student) {
    if (!window.confirm(`למחוק את ${student.name} ואת כל הניקוד שלו?`)) return;
    try {
      const res = await fetch(`/api/students/${student.id}`, {
        method: "DELETE",
        headers: getStaffHeaders(),
      });
      if (res.ok) {
        await loadDashboardData();
      }
    } catch {
      setErrorMsg("שגיאה במחיקת התלמיד");
    }
  }

  async function handleRevertLog(log: PointLogWithStudent) {
    if (
      !window.confirm(
        `לבטל רשומה של +${log.total_added} נקודות עבור ${log.student_name}?`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/points/${log.id}`, {
        method: "DELETE",
        headers: getStaffHeaders(),
      });
      if (!res.ok) {
        setErrorMsg("לא ניתן לבטל את הרשומה");
        return;
      }
      await loadDashboardData();
    } catch {
      setErrorMsg("שגיאה בביטול הרשומה");
    }
  }

  async function handleConfirmReset() {
    if (!resetTarget || resetting) return;
    setResetting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/students/${resetTarget.id}/reset`, {
        method: "POST",
        headers: getStaffHeaders(),
      });
      if (!res.ok) {
        setErrorMsg("לא ניתן לאפס את הנקודות כעת");
        return;
      }
      setResetTarget(null);
      await loadDashboardData();
    } catch {
      setErrorMsg("שגיאה באיפוס הנקודות");
    } finally {
      setResetting(false);
    }
  }

  function handleLogout() {
    clearStaffToken();
    setAuthorized(false);
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center">
        <div className="arcade-card rounded-2xl px-6 py-3 text-sm font-bold text-cyan-neon">
          בודק הרשאות צוות...
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center p-4">
        <PinModal
          isOpen={true}
          dismissible={false}
          onUnlocked={() => setAuthorized(true)}
          title="פאנל ניהול מחנכת"
          subtitle="הזינו קוד צוות (ברירת מחדל: 1234)"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-[100dvh] w-full max-w-3xl px-4 py-6">
      {/* Header */}
      <header className="arcade-card mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-neon/15 text-cyan-neon">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">ניהול מחנכת וצוות</h1>
            <p className="text-xs text-slate-300">
              ניהול תלמידים, קישורי NFC והיסטוריית נקודות
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="rounded-xl border border-white/15 bg-navy/80 px-3 py-2 text-xs font-bold text-slate-200 hover:border-cyan-neon/40"
          >
            מסך הבית
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            התנתק ממצב מורה
          </button>
        </div>
      </header>

      {errorMsg && (
        <div className="mb-4 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm font-bold text-rose-200">
          {errorMsg}
        </div>
      )}

      {needsInit && (
        <div className="arcade-card mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-gold" />
            <span className="text-sm font-bold text-white">
              מסד הנתונים עדיין לא אותחל בטבלאות.
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleInitDb()}
            disabled={loadingData}
            className="rounded-xl bg-gold px-4 py-2 text-xs font-black text-navy"
          >
            אתחל מסד נתונים וצור דוגמה
          </button>
        </div>
      )}

      {/* Students Section */}
      <section className="mb-6">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-cyan-neon" />
            <h2 className="text-lg font-black text-white">תלמידים</h2>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center gap-1.5 rounded-xl bg-cyan-neon px-3.5 py-2 text-xs font-black text-navy shadow-neon-cyan transition active:scale-95"
          >
            <Plus className="h-4 w-4" />
            הוסף תלמיד
          </button>
        </div>

        {loadingData && students.length === 0 ? (
          <div className="arcade-card rounded-2xl p-6 text-center text-sm text-slate-300">
            טוען תלמידים...
          </div>
        ) : students.length === 0 ? (
          <div className="arcade-card rounded-2xl p-6 text-center text-sm text-slate-300">
            עדיין אין תלמידים. הוסיפו תלמיד חדש או אתחלו דוגמה.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {students.map((student) => {
              const prog = calculateProgress(
                student.total_points,
                student.points_per_medal
              );
              const isCopied = copiedId === student.id;
              return (
                <article
                  key={student.id}
                  className="arcade-card flex flex-col justify-between rounded-2xl p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <PixelAvatar avatar={student.avatar} size={48} />
                      <div>
                        <h3 className="text-base font-black text-white">
                          {student.name}
                        </h3>
                        <p
                          dir="ltr"
                          className="text-right font-mono text-[11px] text-cyan-neon/80"
                        >
                          /s/{student.id}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(student)}
                        aria-label={`עריכת ${student.name}`}
                        className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteStudent(student)}
                        aria-label={`מחיקת ${student.name}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between rounded-xl bg-navy/80 px-3 py-2 text-xs font-bold">
                    <span className="inline-flex items-center gap-1 text-gold">
                      <StarCoinIcon size={15} />
                      {student.total_points} נק׳
                    </span>
                    <span className="text-slate-200">🏅 {prog.medalsTotal}</span>
                    <span className="text-slate-200">🏆 {prog.trophies}</span>
                    <span className="text-slate-400">
                      יעד: {student.points_per_medal}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyNfcLink(student.id)}
                      className={`flex min-w-[140px] flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition active:scale-95 ${
                        isCopied
                          ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                          : "border-cyan-neon/40 bg-cyan-neon/10 text-cyan-neon"
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          הועתק!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          העתק קישור ל-NFC
                        </>
                      )}
                    </button>

                    <Link
                      href={`/s/${student.id}`}
                      className="flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-surface-light px-3 py-2 text-xs font-bold text-white hover:border-cyan-neon/40"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      פתח
                    </Link>

                    <button
                      type="button"
                      onClick={() => setResetTarget(student)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/20 active:scale-95"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      איפוס נקודות (הדגמה)
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Activity Log */}
      <section className="arcade-card rounded-3xl p-4">
        <div className="mb-3 flex items-center gap-2">
          <History className="h-5 w-5 text-gold" />
          <h2 className="text-lg font-black text-white">יומן נקודות אחרון</h2>
        </div>

        {logs.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-400">
            אין עדיין רישומי נקודות.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="pb-2 font-bold">זמן</th>
                  <th className="pb-2 font-bold">תלמיד</th>
                  <th className="pb-2 font-bold">פירוט</th>
                  <th className="pb-2 font-bold">סה״כ</th>
                  <th className="pb-2 text-left font-bold">פעולה</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="whitespace-nowrap py-2.5 text-slate-300">
                      {new Date(log.created_at).toLocaleString("he-IL", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-2.5 font-bold text-white">
                      {log.student_name}
                    </td>
                    <td className="py-2.5 text-slate-300">
                      {log.criteria_entry} / {log.criteria_focus} /{" "}
                      {log.criteria_finish}
                    </td>
                    <td className="py-2.5 font-black text-gold">
                      +{log.total_added}
                    </td>
                    <td className="py-2.5 text-left">
                      <button
                        type="button"
                        onClick={() => void handleRevertLog(log)}
                        className="rounded-lg border border-rose-400/35 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/20"
                      >
                        בטל / מחק
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add / Edit Student Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => void handleSaveStudent(e)}
            className="arcade-card relative w-full max-w-sm rounded-3xl p-5"
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="סגירה"
              className="absolute left-3.5 top-3.5 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="mb-4 text-lg font-black text-white">
              {editingStudent ? `עריכת ${editingStudent.name}` : "הוספת תלמיד חדש"}
            </h3>

            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  שם התלמיד
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="לדוגמה: דניאל"
                  className="w-full rounded-xl border border-white/15 bg-navy px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-neon"
                />
              </div>

              {!editingStudent && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    מזהה קישור NFC באנגלית (אופציונלי)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.id}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, id: e.target.value }))
                    }
                    placeholder="daniel"
                    className="w-full rounded-xl border border-white/15 bg-navy px-3 py-2 text-left font-mono text-sm text-cyan-neon outline-none focus:border-cyan-neon"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-300">
                  בחירת אווטאר
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {AVATAR_OPTIONS.map((opt) => {
                    const selected = form.avatar === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, avatar: opt.id }))
                        }
                        className={`flex flex-col items-center rounded-xl border p-1.5 transition ${
                          selected
                            ? "border-cyan-neon bg-cyan-neon/15 shadow-neon-cyan"
                            : "border-white/10 bg-navy/80"
                        }`}
                      >
                        <PixelAvatar avatar={opt.id} size={36} />
                        <span className="mt-1 text-[10px] font-bold text-slate-200">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  נקודות למדליה (ברירת מחדל: 45 = 15 עיגולים)
                </label>
                <input
                  type="number"
                  min={3}
                  max={300}
                  step={3}
                  value={form.points_per_medal}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      points_per_medal: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-navy px-3 py-2 text-sm font-bold text-white outline-none focus:border-cyan-neon"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  מסלול של{" "}
                  {Math.max(
                    1,
                    Math.floor(
                      (Number(form.points_per_medal) || 45) / POINTS_PER_CIRCLE
                    )
                  )}{" "}
                  עיגולים למדליה אחת
                </p>
              </div>
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex-1 rounded-xl border border-white/15 bg-navy py-2.5 text-sm font-bold text-slate-300"
              >
                ביטול
              </button>
              <button
                type="submit"
                disabled={savingForm}
                className="flex-1 rounded-xl bg-cyan-neon py-2.5 text-sm font-black text-navy shadow-neon-cyan disabled:opacity-50"
              >
                {savingForm ? "שומר..." : "שמירה"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Demo Reset Confirmation Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="arcade-card w-full max-w-xs rounded-3xl border-amber-400/50 p-5 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/20 text-gold">
              <RotateCcw className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-black text-white">
              איפוס נקודות (הדגמה)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              לאפס את כל הנקודות ויומן הפעילות של{" "}
              <span className="font-bold text-white">{resetTarget.name}</span>{" "}
              ל-0?
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setResetTarget(null)}
                className="flex-1 rounded-xl border border-white/15 bg-navy py-2.5 text-sm font-bold text-slate-300"
              >
                ביטול
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={() => void handleConfirmReset()}
                className="flex-1 rounded-xl bg-gold py-2.5 text-sm font-black text-navy shadow-neon-gold disabled:opacity-50"
              >
                {resetting ? "מאפס..." : "אפס ל-0"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
