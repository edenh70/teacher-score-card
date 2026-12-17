export type AvatarId = "gamer" | "cyber" | "robot" | "ninja" | "star";

export interface Student {
  id: string;
  name: string;
  avatar: AvatarId;
  total_points: number;
  points_per_medal: number;
  created_at: string;
}

export interface PointLog {
  id: number;
  student_id: string;
  criteria_entry: number;
  criteria_focus: number;
  criteria_finish: number;
  total_added: number;
  created_at: string;
}

export interface PointLogWithStudent extends PointLog {
  student_name: string;
  student_avatar: AvatarId;
}

export interface TrackProgress {
  totalCircles: number;
  medalsTotal: number;
  trophies: number;
  medalsInCurrentTrophy: number;
  pointsInCurrentTrack: number;
  completedCircles: number;
  partialPoints: number;
  halfwayCircle: number;
  reachedHalfway: boolean;
  progressPercent: number;
  pointsToNextMedal: number;
}

export interface CatchUpSummary {
  pointsDelta: number;
  newMedals: number;
  newTrophies: number;
  crossedHalfway: boolean;
  shouldConfetti: boolean;
  startCircle: number;
}
