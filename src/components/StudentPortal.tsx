"use client";

import React, { useCallback, useEffect, useState } from "react";
import { clearStaffToken, getStaffHeaders, getStaffToken } from "@/lib/auth-client";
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
        const res = await fetch("/api/auth/pin", {
          headers: getStaffHeaders(),
          cache: "no-store",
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

  const syncStudentFromServer = useCallback(async () => {
    try {
      const res = await fetch(`/api/students/${student.id}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        student?: Student;
        todayPoints?: number;
      };
      if (data.student) {
        setStudent((prev) =>
          prev.total_points === data.student!.total_points &&
          prev.points_per_medal === data.student!.points_per_medal &&
          prev.name === data.student!.name &&
          prev.avatar === data.student!.avatar
            ? prev
            : data.student!
        );
      }
      if (typeof data.todayPoints === "number") {
        setTodayPoints(data.todayPoints);
      }
    } catch {
      // Ignore transient polling errors
    }
  }, [student.id]);

  // Live demo sync: 4s visibility-aware polling + focus/visibility refresh in Student View
  useEffect(() => {
    if (!authChecked || viewMode !== "student") return;

    const handleVisibleOrFocus = () => {
      if (document.visibilityState === "visible") {
        void syncStudentFromServer();
      }
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncStudentFromServer();
      }
    }, 4000);

    window.addEventListener("focus", handleVisibleOrFocus);
    document.addEventListener("visibilitychange", handleVisibleOrFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleVisibleOrFocus);
      document.removeEventListener("visibilitychange", handleVisibleOrFocus);
    };
  }, [authChecked, viewMode, syncStudentFromServer]);

  function handleStudentUpdated(updated: Student, pointsDelta: number) {
    setStudent(updated);
    setTodayPoints((prev) => Math.max(0, prev + pointsDelta));
  }

  function handleStaffUnlocked() {
    setPinModalOpen(false);
    setIsStaff(true);
    setViewMode("teacher");
  }

  function handleStaffLogout() {
    clearStaffToken();
    setIsStaff(false);
    setViewMode("student");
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
          onLogoutStaff={handleStaffLogout}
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
