"use client";

import React from "react";
import type { AvatarId } from "@/lib/types";

export const AVATAR_OPTIONS: { id: AvatarId; label: string }[] = [
  { id: "gamer", label: "גיימר" },
  { id: "cyber", label: "סייבר" },
  { id: "robot", label: "רובוט" },
  { id: "ninja", label: "נינג׳ה" },
  { id: "star", label: "כוכב" },
];

interface PixelAvatarProps {
  avatar: AvatarId | string;
  size?: number;
  className?: string;
}

export function PixelAvatar({
  avatar,
  size = 48,
  className = "",
}: PixelAvatarProps) {
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 overflow-hidden rounded-xl border border-cyan-neon/40 bg-[#0D1430] shadow-inner ${className}`}
    >
      <svg
        viewBox="0 0 16 16"
        className="h-full w-full"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {avatar === "cyber" ? (
          <>
            {/* Dark visor cyber hero */}
            <rect width="16" height="16" fill="#0F1736" />
            <rect x="4" y="2" width="8" height="2" fill="#00E5FF" />
            <rect x="3" y="4" width="10" height="7" fill="#F1C27D" />
            <rect x="3" y="3" width="10" height="2" fill="#1E293B" />
            {/* Neon visor */}
            <rect x="4" y="6" width="8" height="2" fill="#00E5FF" />
            <rect x="5" y="6" width="2" height="1" fill="#E0FCFF" />
            {/* Smile */}
            <rect x="6" y="9" width="4" height="1" fill="#7C4D25" />
            {/* Jacket */}
            <rect x="3" y="11" width="10" height="5" fill="#1D4ED8" />
            <rect x="5" y="11" width="6" height="5" fill="#0F172A" />
            <rect x="7" y="12" width="2" height="3" fill="#00E5FF" />
          </>
        ) : avatar === "robot" ? (
          <>
            <rect width="16" height="16" fill="#0F1736" />
            {/* Antenna */}
            <rect x="7" y="1" width="2" height="1" fill="#FFB800" />
            <rect x="7" y="2" width="2" height="1" fill="#94A3B8" />
            {/* Head */}
            <rect x="3" y="3" width="10" height="8" fill="#64748B" />
            <rect x="4" y="4" width="8" height="6" fill="#334155" />
            {/* Eyes */}
            <rect x="5" y="6" width="2" height="2" fill="#00E5FF" />
            <rect x="9" y="6" width="2" height="2" fill="#00E5FF" />
            {/* Mouth */}
            <rect x="6" y="9" width="4" height="1" fill="#FFB800" />
            {/* Body */}
            <rect x="4" y="11" width="8" height="5" fill="#475569" />
            <rect x="6" y="12" width="4" height="3" fill="#00E5FF" />
          </>
        ) : avatar === "ninja" ? (
          <>
            <rect width="16" height="16" fill="#0F1736" />
            {/* Hood */}
            <rect x="3" y="2" width="10" height="9" fill="#1E1B4B" />
            {/* Headband */}
            <rect x="3" y="4" width="10" height="1" fill="#EF4444" />
            <rect x="13" y="4" width="2" height="2" fill="#EF4444" />
            {/* Eye slit */}
            <rect x="4" y="6" width="8" height="2" fill="#F1C27D" />
            <rect x="5" y="6" width="2" height="2" fill="#0F172A" />
            <rect x="9" y="6" width="2" height="2" fill="#0F172A" />
            {/* Suit */}
            <rect x="3" y="11" width="10" height="5" fill="#312E81" />
            <rect x="6" y="11" width="4" height="5" fill="#EF4444" />
          </>
        ) : avatar === "star" ? (
          <>
            <rect width="16" height="16" fill="#0F1736" />
            {/* Pixel Star Champion */}
            <rect x="7" y="2" width="2" height="2" fill="#FFB800" />
            <rect x="6" y="4" width="4" height="2" fill="#FFD54F" />
            <rect x="2" y="6" width="12" height="2" fill="#FFB800" />
            <rect x="4" y="8" width="8" height="2" fill="#FFA000" />
            <rect x="5" y="10" width="6" height="2" fill="#FFB800" />
            <rect x="4" y="12" width="3" height="2" fill="#FF8F00" />
            <rect x="9" y="12" width="3" height="2" fill="#FF8F00" />
            {/* Cool shades */}
            <rect x="5" y="6" width="2" height="2" fill="#0B1026" />
            <rect x="9" y="6" width="2" height="2" fill="#0B1026" />
          </>
        ) : (
          <>
            {/* Default: "gamer" - matches mockup pixel boy */}
            <rect width="16" height="16" fill="#16224A" />
            {/* Hair */}
            <rect x="4" y="2" width="8" height="2" fill="#8B5A2B" />
            <rect x="3" y="3" width="2" height="2" fill="#8B5A2B" />
            <rect x="11" y="3" width="2" height="2" fill="#8B5A2B" />
            {/* Face */}
            <rect x="4" y="4" width="8" height="7" fill="#F1C27D" />
            {/* Eyes */}
            <rect x="5" y="6" width="2" height="2" fill="#1E293B" />
            <rect x="9" y="6" width="2" height="2" fill="#1E293B" />
            {/* Smile */}
            <rect x="6" y="9" width="4" height="1" fill="#A16207" />
            {/* Cyan Arcade Hoodie */}
            <rect x="3" y="11" width="10" height="5" fill="#06B6D4" />
            <rect x="5" y="11" width="6" height="5" fill="#0891B2" />
            <rect x="7" y="12" width="2" height="2" fill="#FFB800" />
          </>
        )}
      </svg>
    </div>
  );
}
