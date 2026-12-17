"use client";

import React from "react";
import { Award, Lock, Trophy } from "lucide-react";
import { MEDALS_PER_TROPHY } from "@/lib/points";
import type { TrackProgress } from "@/lib/types";

interface TrophyCabinetProps {
  progress: TrackProgress;
}

export function TrophyCabinet({ progress }: TrophyCabinetProps) {
  const { medalsTotal, trophies, medalsInCurrentTrophy } = progress;

  return (
    <div className="space-y-4">
      {/* Trophies Section */}
      <section className="arcade-card rounded-3xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-gold" />
            <h2 className="text-base font-black text-white">הגביעים שלי</h2>
          </div>
          <span className="rounded-full bg-gold/20 px-3 py-0.5 text-sm font-black text-gold">
            {trophies}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: Math.max(3, trophies + 1) }).map((_, idx) => {
            const earned = idx < trophies;
            return (
              <div
                key={`trophy-${idx}`}
                className={`flex aspect-square flex-col items-center justify-center rounded-2xl border p-2 transition ${
                  earned
                    ? "border-gold/70 bg-gradient-to-b from-amber-400/20 to-amber-600/10 shadow-neon-gold"
                    : "border-white/10 bg-navy/70 opacity-60"
                }`}
              >
                {earned ? (
                  <>
                    <Trophy className="h-10 w-10 text-gold" />
                    <span className="mt-1.5 text-xs font-extrabold text-amber-200">
                      גביע #{idx + 1}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="h-7 w-7 text-slate-500" />
                    <span className="mt-1.5 text-[11px] font-semibold text-slate-400">
                      10 מדליות
                    </span>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Progress toward next trophy */}
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-xs font-bold">
            <span className="text-slate-300">דרך לגביע הבא</span>
            <span className="text-cyan-neon">
              {medalsInCurrentTrophy} / {MEDALS_PER_TROPHY} מדליות
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-navy p-0.5 ring-1 ring-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-l from-gold to-cyan-neon transition-all"
              style={{
                width: `${Math.max(4, (medalsInCurrentTrophy / MEDALS_PER_TROPHY) * 100)}%`,
              }}
            />
          </div>
        </div>
      </section>

      {/* Medals Grid */}
      <section className="arcade-card rounded-3xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-cyan-neon" />
            <h2 className="text-base font-black text-white">מדליות</h2>
          </div>
          <span className="rounded-full bg-cyan-neon/15 px-3 py-0.5 text-sm font-black text-cyan-neon">
            {medalsTotal}
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2.5">
          {Array.from({ length: MEDALS_PER_TROPHY }).map((_, idx) => {
            const earnedInCycle = idx < medalsInCurrentTrophy;
            return (
              <div
                key={`medal-${idx}`}
                className={`flex aspect-square flex-col items-center justify-center rounded-2xl border transition ${
                  earnedInCycle
                    ? "border-cyan-neon/60 bg-cyan-neon/15 shadow-neon-cyan"
                    : "border-white/10 bg-navy/70"
                }`}
              >
                <span
                  className={`text-2xl ${
                    earnedInCycle ? "opacity-100" : "opacity-20 grayscale"
                  }`}
                >
                  🏅
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
