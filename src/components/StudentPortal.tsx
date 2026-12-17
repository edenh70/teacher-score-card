"use client";

import React, { useEffect, useState } from "react";
import { getStaffHeaders, getStaffToken, clearStaffToken } from "@/lib/auth-client";
import type { Student } from "@/lib/types";
import { PinModal } from "./PinModal";
import { StudentView } from "./StudentView";
import { TeacherBoard } from "./TeacherBoard";

interface StudentPortalProps {
  initialStudent: Student;
  initialTodayPoints: number;
}

export function StudentPortal({
  initialStudent,
  initialTodayPoints,
}: StudentPortalProps) {
  const [student, setStudent] = useState<Student>(initialStudent);
  const [todayPoints, setTodayPoints] = useState<number>(initialTodayPoints);

  const [isStaff, setIsStaff] = useState(false);
  const [viewMode, setViewMode] = useState<"teacher" | "student">("student");
  const [authChecked, setAuthChecked] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkStaffAuth() {
      const token = getStaffToken();
      if (!token) {
        if (active) {
          setIsStaff(false);
          setViewMode("student");
          setAuthChecked(true);
        }
        return;
      }

      try {
        const res = await fetch("/api/auth/verify", {
          headers: getStaffHeaders(),
        });
        const data = (await res.json()) as { valid?: boolean };
        if (!active) return;

        if (data.valid) {
          setIsStaff(true);
          setViewMode("teacher");
        } else {
          clearStaffToken();
          setIsStaff(false);
          setViewMode("student");
        }
      } catch {
        // Offline or network glitch: trust local token for UX; API still verifies
        if (active) {
          setIsStaff(true);
          setViewMode("teacher");
        }
      } finally {
        if (active) {
          setAuthChecked(true);
        }
      }
    }

    void checkStaffAuth();
    return () => {
      active = false;
    };
  }, []);

  function handleStudentUpdated(updated: Student, pointsDelta: number) {
    setStudent(updated);
    setTodayPoints((prev) => Math.max(0, prev + pointsDelta));
  }

  function handleStaffUnlocked() {
    setPinModalOpen(false);
    setIsStaff(true);
    setViewMode("teacher");
  }

  if (!authChecked) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center">
        <div className="arcade-card flex items-center gap-3 rounded-2xl px-5 py-3 text-sm font-bold text-cyan-neon">
          <span className="h-3 w-3 animate-ping rounded-full bg-cyan-neon" />
          טוען מסלול...
        </div>
      </div>
    );
  }

  return (
    <>
      {isStaff && viewMode === "teacher" ? (
        <TeacherBoard
          student={student}
          onStudentUpdated={handleStudentUpdated}
          onSwitchToStudentView={() => setViewMode("student")}
        />
      ) : (
        <StudentView
          student={student}
          todayPoints={todayPoints}
          isStaffPreview={isStaff}
          onBackToTeacher={() => setViewMode("teacher")}
          onRequestStaffUnlock={() => setPinModalOpen(true)}
        />
      )}

      <PinModal
        isOpen={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onUnlocked={handleStaffUnlocked}
        title="פתיחת לוח מורה"
        subtitle="הקישו קוד צוות כדי להעניק נקודות"
      />
    </>
  );
}
