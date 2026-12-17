"use client";

import React from "react";

interface StarCoinIconProps {
  size?: number;
  className?: string;
}

export function StarCoinIcon({ size = 20, className = "" }: StarCoinIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        fill="#FFB800"
        stroke="#FFE082"
        strokeWidth="2"
      />
      <circle cx="12" cy="12" r="7.5" fill="#F59E0B" />
      <path
        d="M12 6.8L13.55 9.95L17.02 10.45L14.51 12.9L15.1 16.35L12 14.72L8.9 16.35L9.49 12.9L6.98 10.45L10.45 9.95L12 6.8Z"
        fill="#FFF8DC"
      />
    </svg>
  );
}
