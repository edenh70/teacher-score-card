"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Database,
  Gamepad2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { clearStaffToken, getStaffHeaders, getStaffToken } from "@/lib/auth-client";
import type { Student } from "@/lib/types";
import { PinModal } from "./PinModal";
import { PixelAvatar } from "./PixelAvatar";
import { StarCoinIcon } from "./StarCoinIcon";

interface HomeClientProps {
  demoStudent: Student | null;
  dbConfigured: boolean;
}

export function HomeClient({ demoStudent, dbConfigured }: HomeClientProps) {
  const router = useRouter();
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [checkingPin, setCheckingPin] = useState(false);

  async function handleStaffEntry() {
    if (checkingPin) return;
    const token = getStaffToken();
    if (!token) {
      setPinModalOpen(true);
      return;
    }

    setCheckingPin(true);
    try {
      const res = await fetch("/api/auth/pin", {
        headers: getStaffHeaders(),
        cache: "no-store",
      });
      const data = (await res.json()) as { valid?: boolean };
      if (data.valid) {
        router.push("/admin");
      } else {
        clearStaffToken();
        setPinModalOpen(true);
      }
    } catch {
      setPinModalOpen(true);
    } finally {
      setCheckingPin(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col items-center justify-center px-5 py-8">
      <div className="w-full space-y-6">
        {/* Minimal Dark-Arcade Hero */}
        <header className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border border-cyan-neon/50 bg-surface shadow-neon-cyan">
            <StarCoinIcon size={36} />
          </div>
          <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full border border-cyan-neon/35 bg-cyan-neon/10 px-3 py-1 text-xs font-bold text-cyan-neon">
            <Sparkles className="h-3.5 w-3.5" />
            חיזוק חיובי מבוסס NFC
          </div>
          <h1 className="neon-text-cyan text-4xl font-black tracking-tight text-white">
            מסלול ההצלחות
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">
            סרקו תג NFC של תלמיד או בחרו מצב כניסה
          </p>
        </header>

        {!dbConfigured && (
          <div className="arcade-card rounded-2xl border-amber-400/40 p-4 text-center">
            <Database className="mx-auto mb-1.5 h-6 w-6 text-gold" />
            <p className="text-xs font-bold text-amber-200">
              DATABASE_URL אינו מוגדר — חברו את Neon Postgres בהגדרות Vercel.
            </p>
          </div>
        )}

        {/* Two Clear Primary Actions */}
        <div className="space-y-3.5">
          <button
            type="button"
            disabled={checkingPin}
            onClick={() => void handleStaffEntry()}
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-cyan-neon via-sky-400 to-cyan-neon py-4 text-base font-black text-navy shadow-neon-cyan transition active:scale-[0.98] disabled:opacity-70"
          >
            <ShieldCheck className="h-5 w-5" />
            <span>{checkingPin ? "בודק גישה..." : "כניסת צוות / ניהול"}</span>
          </button>

          {demoStudent ? (
            <Link
              href={`/s/${demoStudent.id}`}
              className="arcade-card flex w-full items-center justify-between gap-3 rounded-2xl border-gold/45 px-4 py-3.5 transition hover:border-gold active:scale-[0.98]"
            >
              <div className="flex items-center gap-3">
                <PixelAvatar avatar={demoStudent.avatar} size={40} />
                <div className="text-right">
                  <p className="text-base font-black text-white">
                    תצוגת הדגמה (תלמיד)
                  </p>
                  <p className="text-xs font-bold text-gold">
                    {demoStudent.name} • {demoStudent.total_points} נקודות
                  </p>
                </div>
              </div>
              <Gamepad2 className="h-5 w-5 text-gold" />
            </Link>
          ) : (
            <Link
              href="/s/daniel"
              className="arcade-card flex w-full items-center justify-center gap-2.5 rounded-2xl border-gold/45 py-4 text-base font-black text-gold transition hover:border-gold active:scale-[0.98]"
            >
              <Gamepad2 className="h-5 w-5" />
              <span>תצוגת הדגמה (תלמיד)</span>
            </Link>
          )}
        </div>
      </div>

      <PinModal
        isOpen={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onUnlocked={() => {
          setPinModalOpen(false);
          router.push("/admin");
        }}
        title="כניסת צוות / ניהול"
        subtitle="הזינו קוד צוות (ברירת מחדל: 1234)"
      />
    </div>
  );
}
