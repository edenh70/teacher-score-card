"use client";

import React, { useState } from "react";
import { Delete, KeyRound, X } from "lucide-react";
import { setStaffToken } from "@/lib/auth-client";

interface PinModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onUnlocked: () => void;
  title?: string;
  subtitle?: string;
  dismissible?: boolean;
}

export function PinModal({
  isOpen,
  onClose,
  onUnlocked,
  title = "כניסת צוות",
  subtitle = "הזינו קוד צוות בן 4 ספרות",
  dismissible = true,
}: PinModalProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  async function submitPin(nextPin: string) {
    if (nextPin.length < 4 || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: nextPin }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.token) {
        setError(data.error || "קוד שגוי, נסו שוב");
        setPin("");
        return;
      }
      setStaffToken(data.token);
      setPin("");
      onUnlocked();
    } catch {
      setError("שגיאת חיבור, נסו שוב");
      setPin("");
    } finally {
      setLoading(false);
    }
  }

  function handleDigit(digit: string) {
    if (loading || pin.length >= 6) return;
    const next = pin + digit;
    setPin(next);
    setError(null);
    if (next.length === 4) {
      void submitPin(next);
    }
  }

  function handleBackspace() {
    if (loading) return;
    setPin((prev) => prev.slice(0, -1));
    setError(null);
  }

  const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="arcade-card relative w-full max-w-xs rounded-2xl p-5">
        {dismissible && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="סגירה"
            className="absolute left-3 top-3 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        <div className="mb-4 flex flex-col items-center text-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-neon/40 bg-cyan-neon/10 text-cyan-neon">
            <KeyRound className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-extrabold text-white">{title}</h2>
          <p className="mt-0.5 text-xs text-slate-300">{subtitle}</p>
        </div>

        {/* PIN dots */}
        <div
          dir="ltr"
          className="mb-3 flex items-center justify-center gap-3 py-2"
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`h-4 w-4 rounded-full border-2 transition-all ${
                  filled
                    ? "scale-110 border-cyan-neon bg-cyan-neon shadow-neon-cyan"
                    : "border-slate-500 bg-navy"
                }`}
              />
            );
          })}
        </div>

        {error && (
          <p className="mb-3 rounded-lg bg-rose-500/15 px-3 py-1.5 text-center text-xs font-semibold text-rose-300">
            {error}
          </p>
        )}

        {/* Keypad */}
        <div dir="ltr" className="grid grid-cols-3 gap-2.5">
          {digits.map((d) => (
            <button
              key={d}
              type="button"
              disabled={loading}
              onClick={() => handleDigit(d)}
              className="flex h-12 items-center justify-center rounded-xl border border-white/10 bg-surface-light/80 text-xl font-bold text-white transition active:scale-95 active:border-cyan-neon active:bg-cyan-neon/20 disabled:opacity-50"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            disabled={loading || pin.length === 0}
            onClick={() => void submitPin(pin)}
            className="flex h-12 items-center justify-center rounded-xl border border-cyan-neon/30 bg-cyan-neon/15 text-xs font-bold text-cyan-neon transition active:scale-95 disabled:opacity-35"
          >
            אישור
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleDigit("0")}
            className="flex h-12 items-center justify-center rounded-xl border border-white/10 bg-surface-light/80 text-xl font-bold text-white transition active:scale-95 active:border-cyan-neon active:bg-cyan-neon/20 disabled:opacity-50"
          >
            0
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleBackspace}
            aria-label="מחיקה"
            className="flex h-12 items-center justify-center rounded-xl border border-white/10 bg-navy/90 text-slate-300 transition active:scale-95 active:text-white disabled:opacity-50"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
