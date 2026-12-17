"use client";

import React, { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { ArrowRight, KeyRound, Map, Sparkles, Trophy, X } from "lucide-react";
import { calculateCatchUp, calculateProgress } from "@/lib/points";
import type { CatchUpSummary, Student } from "@/lib/types";
import { PacManPath } from "./PacManPath";
import { PixelAvatar } from "./PixelAvatar";
import { StarCoinIcon } from "./StarCoinIcon";
import { TrophyCabinet } from "./TrophyCabinet";

interface StudentViewProps {
  student: Student;
  todayPoints: number;
  isStaffPreview: boolean;
  onBackToTeacher: () => void;
  onRequestStaffUnlock: () => void;
}

export function StudentView({
  student,
  todayPoints,
  isStaffPreview,
  onBackToTeacher,
  onRequestStaffUnlock,
}: StudentViewProps) {
  const [activeTab, setActiveTab] = useState<"path" | "trophies">("path");
  const [catchUp, setCatchUp] = useState<CatchUpSummary | null>(null);
  const [bannerText, setBannerText] = useState<string | null>(null);

  const hasMountedRef = useRef(false);
  const prevPointsRef = useRef<number>(student.total_points);

  const progress = calculateProgress(
    student.total_points,
    student.points_per_medal
  );

  // Welcome Home catch-up on mount + Live Sync celebration on subsequent point updates
  useEffect(() => {
    const storageKey = `last_seen_points_${student.id}`;

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevPointsRef.current = student.total_points;

      let previousPoints: number | null = null;
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw !== null) {
          const parsed = Number(raw);
          if (Number.isFinite(parsed)) {
            previousPoints = parsed;
          }
        }
        window.localStorage.setItem(storageKey, String(student.total_points));
      } catch {
        return;
      }

      if (previousPoints !== null && student.total_points > previousPoints) {
        const summary = calculateCatchUp(
          previousPoints,
          student.total_points,
          student.points_per_medal
        );
        setCatchUp(summary);
        setBannerText(`איזה יום! צברת +${summary.pointsDelta} נקודות חדשות!`);

        if (summary.shouldConfetti) {
          const t = window.setTimeout(() => {
            void confetti({
              particleCount: summary.newMedals > 0 ? 110 : 65,
              spread: 75,
              origin: { y: 0.6 },
              colors: ["#00E5FF", "#FFB800", "#FFE082", "#34D399"],
            });
          }, 450);
          return () => window.clearTimeout(t);
        }
      }
      return;
    }

    // Subsequent live update from 4s polling or window focus
    const prevPoints = prevPointsRef.current;
    prevPointsRef.current = student.total_points;

    try {
      window.localStorage.setItem(storageKey, String(student.total_points));
    } catch {
      // Ignore storage errors
    }

    if (student.total_points > prevPoints) {
      const summary = calculateCatchUp(
        prevPoints,
        student.total_points,
        student.points_per_medal
      );
      setCatchUp(summary);
      setBannerText(`יש! קיבלת +${summary.pointsDelta} נקודות חדשות!`);

      if (summary.shouldConfetti) {
        const t = window.setTimeout(() => {
          void confetti({
            particleCount: summary.newMedals > 0 ? 120 : 70,
            spread: 80,
            origin: { y: 0.58 },
            colors: ["#00E5FF", "#FFB800", "#FFE082", "#34D399"],
          });
        }, 250);
        return () => window.clearTimeout(t);
      }
    } else if (student.total_points < prevPoints) {
      // Handle Undo or Demo Reset cleanly
      setCatchUp(null);
      setBannerText(null);
    }
  }, [student.id, student.total_points, student.points_per_medal]);

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col pb-24">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2 px-4 pt-[max(0.85rem,env(safe-area-inset-top))] pb-2">
        <div className="flex items-center gap-2.5">
          <PixelAvatar avatar={student.avatar} size={42} />
          <div>
            <p className="text-sm font-black text-white">{student.name}</p>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
              <span>🏅 {progress.medalsTotal}</span>
              <span>🏆 {progress.trophies}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Points Pill */}
          <div className="flex items-center gap-1.5 rounded-full border border-gold/50 bg-surface/95 px-3 py-1.5 shadow-neon-gold">
            <StarCoinIcon size={18} />
            <span className="text-sm font-black text-gold">
              {student.total_points} נקודות
            </span>
          </div>

          {/* Discreet Staff Lock / Back to Teacher toggle */}
          {isStaffPreview ? (
            <button
              type="button"
              onClick={onBackToTeacher}
              className="flex items-center gap-1 rounded-full border border-cyan-neon/50 bg-cyan-neon/15 px-2.5 py-1.5 text-xs font-bold text-cyan-neon transition active:scale-95"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              לוח מורה
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestStaffUnlock}
              aria-label="כניסת מורה"
              title="כניסת צוות"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-surface/70 text-slate-400 transition hover:border-cyan-neon/40 hover:text-cyan-neon active:scale-95"
            >
              <KeyRound className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-3.5 pt-1">
        {/* Joyful Catch-Up / Live Update Toast Banner */}
        {catchUp && catchUp.pointsDelta > 0 && bannerText && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-gold/70 bg-gradient-to-l from-amber-500/25 via-cyan-neon/15 to-surface px-3.5 py-2.5 shadow-neon-gold">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-gold">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-black text-white">{bannerText}</p>
                {(catchUp.newTrophies > 0 ||
                  catchUp.newMedals > 0 ||
                  catchUp.crossedHalfway) && (
                  <p className="text-xs font-bold text-amber-200">
                    {catchUp.newTrophies > 0
                      ? `🏆 כל הכבוד! השגת גביע חדש!`
                      : catchUp.newMedals > 0
                        ? `🏅 מדהים! הרווחת מדליה חדשה!`
                        : `⭐ עברת את חצי הדרך למדליה!`}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setCatchUp(null);
                setBannerText(null);
              }}
              aria-label="סגירת הודעה"
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeTab === "path" ? (
          <div className="space-y-3">
            <h1 className="neon-text-cyan text-center text-2xl font-black tracking-tight text-cyan-neon">
              מסלול ההצלחות שלי
            </h1>

            <PacManPath
              progress={progress}
              animateFromCircle={catchUp ? catchUp.startCircle : null}
            />

            {/* Simple Daily / Track Progress Bar */}
            <section className="arcade-card rounded-2xl px-4 py-3">
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                <span className="text-white">
                  התקדמות במסלול: {progress.completedCircles}/
                  {progress.totalCircles}
                </span>
                <span className="text-cyan-neon">
                  היום: +{todayPoints} נקודות
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-navy p-0.5 ring-1 ring-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-cyan-neon to-gold transition-all duration-500"
                  style={{ width: `${Math.max(4, progress.progressPercent)}%` }}
                />
              </div>
              <p className="mt-1.5 text-center text-[11px] font-semibold text-slate-300">
                עוד {progress.pointsToNextMedal} נקודות למדליה הבאה
              </p>
            </section>
          </div>
        ) : (
          <div className="space-y-3 pt-1">
            <h1 className="neon-text-gold text-center text-2xl font-black text-gold">
              ארון הגביעים והמדליות
            </h1>
            <TrophyCabinet progress={progress} />
          </div>
        )}
      </main>

      {/* Fixed Bottom Navigation (2 Simple Tabs Only) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-cyan-neon/25 bg-navy/95 px-4 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] backdrop-blur-md">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setActiveTab("path")}
            className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-black transition active:scale-95 ${
              activeTab === "path"
                ? "border border-cyan-neon/70 bg-cyan-neon/15 text-cyan-neon shadow-neon-cyan"
                : "border border-white/10 bg-surface/60 text-slate-300"
            }`}
          >
            <Map className="h-4 w-4" />
            המסלול שלי
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("trophies")}
            className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-black transition active:scale-95 ${
              activeTab === "trophies"
                ? "border border-gold/70 bg-gold/15 text-gold shadow-neon-gold"
                : "border border-white/10 bg-surface/60 text-slate-300"
            }`}
          >
            <Trophy className="h-4 w-4" />
            הגביעים שלי
          </button>
        </div>
      </nav>
    </div>
  );
}
