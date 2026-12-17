"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { TrackProgress } from "@/lib/types";

interface PacManPathProps {
  progress: TrackProgress;
  animateFromCircle?: number | null;
}

interface NodeCoord {
  index: number;
  x: number;
  y: number;
  row: number;
}

const COL_XS = [52, 136, 224, 308];
const ROW_HEIGHT = 76;
const TOP_OFFSET = 44;

function buildNodeCoords(totalNodes: number): NodeCoord[] {
  const coords: NodeCoord[] = [];
  for (let i = 0; i < totalNodes; i++) {
    const row = Math.floor(i / 4);
    const colInRow = i % 4;
    const x = row % 2 === 0 ? COL_XS[colInRow] : COL_XS[3 - colInRow];
    const y = TOP_OFFSET + row * ROW_HEIGHT;
    coords.push({ index: i, x, y, row });
  }
  return coords;
}

function buildSegmentPath(a: NodeCoord, b: NodeCoord): {
  d: string;
  pellets: Array<{ x: number; y: number }>;
} {
  if (a.row === b.row) {
    const d = `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
    const pellets = [0.28, 0.5, 0.72].map((t) => ({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
    }));
    return { d, pellets };
  }

  // Turn around the outer edge to the next row
  const turnRight = a.row % 2 === 0;
  const ctrlX = turnRight ? a.x + 42 : a.x - 42;
  const midY = (a.y + b.y) / 2;
  const d = `M ${a.x} ${a.y} C ${ctrlX} ${a.y}, ${ctrlX} ${b.y}, ${b.x} ${b.y}`;
  const pellets = [
    { x: (a.x + ctrlX) / 2, y: a.y + (midY - a.y) * 0.45 },
    { x: ctrlX - (turnRight ? 10 : -10), y: midY },
    { x: (b.x + ctrlX) / 2, y: b.y - (b.y - midY) * 0.45 },
  ];
  return { d, pellets };
}

export function PacManPath({
  progress,
  animateFromCircle = null,
}: PacManPathProps) {
  const {
    totalCircles,
    completedCircles,
    partialPoints,
    halfwayCircle,
    medalsInCurrentTrophy,
  } = progress;

  // Node 0 = Start door, 1..totalCircles = circles, totalCircles+1 = Finish
  const totalNodes = totalCircles + 2;
  const finishIndex = totalCircles + 1;
  const coords = buildNodeCoords(totalNodes);
  const rowsCount = Math.ceil(totalNodes / 4);
  const svgHeight = TOP_OFFSET + (rowsCount - 1) * ROW_HEIGHT + 58;

  const targetPacIndex = Math.min(completedCircles, totalCircles);
  const initialIndex =
    animateFromCircle !== null
      ? Math.max(0, Math.min(animateFromCircle, totalCircles))
      : targetPacIndex;

  const hasMountedRef = useRef(false);
  const [pacIndex, setPacIndex] = useState(initialIndex);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      if (initialIndex === targetPacIndex) return;
      const timer = window.setTimeout(() => {
        setPacIndex(targetPacIndex);
      }, 350);
      return () => window.clearTimeout(timer);
    }

    setPacIndex(targetPacIndex);
  }, [initialIndex, targetPacIndex]);

  const pacCoord = coords[pacIndex] ?? coords[0];
  const pacRow = pacCoord.row;
  const facingLeft = pacRow % 2 === 1;
  const isNextGoalTrophy = medalsInCurrentTrophy === 9;

  // Place a decorative retro ghost near row 1/2
  const ghostX = 180;
  const ghostY = TOP_OFFSET + ROW_HEIGHT * 1.48;

  return (
    <div className="arcade-card relative w-full overflow-hidden rounded-3xl p-2.5">
      {/* Subtle decorative sparkles */}
      <div
        dir="ltr"
        className="relative mx-auto w-full max-w-[360px]"
      >
        <svg
          viewBox={`0 0 360 ${svgHeight}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label="מסלול ההצלחות"
        >
          <defs>
            <filter id="glowCyan" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glowGold" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Decorative arcade sparkles */}
          <path
            d="M 28 24 L 31 18 L 34 24 L 40 27 L 34 30 L 31 36 L 28 30 L 22 27 Z"
            fill="#FFB800"
            opacity="0.7"
          />
          <path
            d="M 332 104 L 334 99 L 336 104 L 341 106 L 336 108 L 334 113 L 332 108 L 327 106 Z"
            fill="#00E5FF"
            opacity="0.7"
          />
          <circle cx="24" cy={svgHeight - 36} r="2.5" fill="#00E5FF" opacity="0.65" />
          <circle cx="336" cy={svgHeight - 70} r="2.5" fill="#F472B6" opacity="0.65" />

          {/* Path segments & pellets */}
          {coords.slice(0, -1).map((node, i) => {
            const next = coords[i + 1];
            const { d, pellets } = buildSegmentPath(node, next);
            const isCompletedSegment = i < completedCircles;
            return (
              <g key={`seg-${i}`}>
                <path
                  d={d}
                  fill="none"
                  stroke={isCompletedSegment ? "#FFB800" : "#2B3C73"}
                  strokeWidth={isCompletedSegment ? "4.5" : "3.5"}
                  strokeLinecap="round"
                  opacity={isCompletedSegment ? 0.9 : 0.75}
                />
                {pellets.map((p, idx) => (
                  <circle
                    key={`p-${i}-${idx}`}
                    cx={p.x}
                    cy={p.y}
                    r={isCompletedSegment ? 3 : 2.6}
                    fill={isCompletedSegment ? "#FFE082" : "#64748B"}
                    opacity={isCompletedSegment ? 0.95 : 0.65}
                  />
                ))}
              </g>
            );
          })}

          {/* Cute Arcade Orange Ghost Decoration */}
          {rowsCount >= 3 && (
            <g transform={`translate(${ghostX - 10}, ${ghostY - 10})`} opacity="0.9">
              <path
                d="M2 10 C2 4, 18 4, 18 10 L18 18 L15 15.5 L12 18 L10 15.5 L8 18 L5 15.5 L2 18 Z"
                fill="#FF6D00"
              />
              <circle cx="7" cy="9.5" r="2.2" fill="#FFFFFF" />
              <circle cx="13" cy="9.5" r="2.2" fill="#FFFFFF" />
              <circle cx="7.6" cy="9.5" r="1" fill="#0B1026" />
              <circle cx="13.6" cy="9.5" r="1" fill="#0B1026" />
            </g>
          )}

          {/* Nodes */}
          {coords.map((node) => {
            // Start Door (index 0)
            if (node.index === 0) {
              return (
                <g key="node-start" transform={`translate(${node.x}, ${node.y})`}>
                  <circle
                    r="21"
                    fill="#111A3D"
                    stroke="#00E5FF"
                    strokeWidth="2.5"
                    filter="url(#glowCyan)"
                  />
                  {/* Pixel-style Door */}
                  <rect
                    x="-8"
                    y="-11"
                    width="16"
                    height="22"
                    rx="2"
                    fill="#92400E"
                    stroke="#FDE68A"
                    strokeWidth="1.2"
                  />
                  <rect x="-5" y="-8" width="10" height="7" fill="#451A03" opacity="0.55" />
                  <circle cx="4.5" cy="1" r="1.5" fill="#FFB800" />
                </g>
              );
            }

            // Finish Node (Medal or Trophy)
            if (node.index === finishIndex) {
              return (
                <g key="node-finish" transform={`translate(${node.x}, ${node.y})`}>
                  <circle
                    r="25"
                    fill="#261B0A"
                    stroke="#FFB800"
                    strokeWidth="3"
                    filter="url(#glowGold)"
                  />
                  {isNextGoalTrophy ? (
                    <g transform="translate(-11, -12)">
                      <path
                        d="M4 2 H18 V9 C18 13.5 15 16 11 16 C7 16 4 13.5 4 9 Z"
                        fill="#FFB800"
                      />
                      <path
                        d="M4 4 H1 V8 C1 10 2.5 11 4 11 M18 4 H21 V8 C21 10 19.5 11 18 11"
                        fill="none"
                        stroke="#FFD54F"
                        strokeWidth="2"
                      />
                      <rect x="9.5" y="16" width="3" height="4" fill="#FFB800" />
                      <rect x="6" y="20" width="10" height="2.5" rx="1" fill="#FFE082" />
                    </g>
                  ) : (
                    <g transform="translate(-10, -12)">
                      <path d="M5 0 L9 0 L11 7 L7 7 Z" fill="#00E5FF" />
                      <path d="M15 0 L11 0 L9 7 L13 7 Z" fill="#0284C7" />
                      <circle cx="10" cy="13.5" r="8" fill="#FFB800" stroke="#FFF8DC" strokeWidth="1.5" />
                      <path
                        d="M10 9.5 L11.2 12 L14 12.4 L12 14.3 L12.5 17 L10 15.7 L7.5 17 L8 14.3 L6 12.4 L8.8 12 Z"
                        fill="#FFF8DC"
                      />
                    </g>
                  )}
                  <text
                    x="0"
                    y="38"
                    textAnchor="middle"
                    fill="#FFD54F"
                    fontSize="11"
                    fontWeight="800"
                  >
                    {isNextGoalTrophy ? "גביע!" : "יעד: מדליה"}
                  </text>
                </g>
              );
            }

            // Regular Circle Node (1..totalCircles)
            const circleNum = node.index;
            const isCompleted = circleNum <= completedCircles;
            const isHalfway = circleNum === halfwayCircle;
            const isPartialTarget =
              circleNum === completedCircles + 1 && partialPoints > 0;

            const radius = 19;
            const circumference = 2 * Math.PI * radius;
            const partialFraction = partialPoints / 3;
            const dashOffset = circumference * (1 - partialFraction);

            return (
              <g key={`circle-${circleNum}`} transform={`translate(${node.x}, ${node.y})`}>
                {/* Base circle */}
                <circle
                  r={radius}
                  fill={isCompleted ? "#14274E" : "#0F1634"}
                  stroke={
                    isCompleted
                      ? "#FFB800"
                      : isHalfway
                        ? "#00E5FF"
                        : "#334785"
                  }
                  strokeWidth={isCompleted || isHalfway ? "3" : "2.2"}
                  filter={isCompleted ? "url(#glowGold)" : undefined}
                />

                {/* Partial points arc (1/3 or 2/3) */}
                {isPartialTarget && (
                  <g>
                    <circle
                      r={radius}
                      fill="none"
                      stroke="#FFB800"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90)"
                      filter="url(#glowGold)"
                    />
                    <g transform="translate(0, 29)">
                      <rect
                        x="-16"
                        y="-9"
                        width="32"
                        height="16"
                        rx="8"
                        fill="#FFB800"
                      />
                      <text
                        x="0"
                        y="2.5"
                        textAnchor="middle"
                        fill="#0B1026"
                        fontSize="10"
                        fontWeight="900"
                      >
                        {partialPoints}/3
                      </text>
                    </g>
                  </g>
                )}

                {/* Halfway Checkpoint Star */}
                {isHalfway && (
                  <g>
                    <path
                      d="M0 -8 L2.2 -2.8 L7.8 -2.2 L3.5 1.5 L4.8 7 L0 4 L-4.8 7 L-3.5 1.5 L-7.8 -2.2 L-2.2 -2.8 Z"
                      fill={isCompleted ? "#FFB800" : "#00E5FF"}
                    />
                    {!isPartialTarget && (
                      <g transform="translate(0, -29)">
                        <rect
                          x="-24"
                          y="-8"
                          width="48"
                          height="15"
                          rx="7.5"
                          fill="#0E2448"
                          stroke="#00E5FF"
                          strokeWidth="1"
                        />
                        <text
                          x="0"
                          y="2.5"
                          textAnchor="middle"
                          fill="#00E5FF"
                          fontSize="9"
                          fontWeight="800"
                        >
                          חצי דרך
                        </text>
                      </g>
                    )}
                  </g>
                )}

                {/* Circle number when not halfway & not occupied by Pac-Man */}
                {!isHalfway && pacIndex !== circleNum && (
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill={isCompleted ? "#FFE082" : "#64748B"}
                    fontSize="11"
                    fontWeight="800"
                  >
                    {circleNum}
                  </text>
                )}
              </g>
            );
          })}

          {/* Animated Pac-Man Character */}
          <motion.g
            initial={false}
            animate={{ x: pacCoord.x, y: pacCoord.y }}
            transition={{ type: "spring", stiffness: 130, damping: 16 }}
            filter="url(#glowGold)"
          >
            <g transform={facingLeft ? "scale(-1, 1)" : undefined}>
              <motion.path
                d="M 0 0 L 13 -9 A 15 15 0 1 0 13 9 Z"
                fill="#FFD600"
                animate={{
                  d: [
                    "M 0 0 L 13 -9 A 15 15 0 1 0 13 9 Z",
                    "M 0 0 L 15 -2 A 15 15 0 1 0 15 2 Z",
                    "M 0 0 L 13 -9 A 15 15 0 1 0 13 9 Z",
                  ],
                }}
                transition={{
                  repeat: Infinity,
                  duration: 0.55,
                  ease: "easeInOut",
                }}
              />
              <circle cx="2" cy="-7" r="2.2" fill="#0B1026" />
            </g>
          </motion.g>
        </svg>
      </div>
    </div>
  );
}
