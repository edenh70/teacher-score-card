import type { CatchUpSummary, TrackProgress } from "./types";

export const POINTS_PER_CIRCLE = 3;
export const MEDALS_PER_TROPHY = 10;
export const DEFAULT_POINTS_PER_MEDAL = 45;

export function calculateProgress(
  totalPoints: number,
  pointsPerMedal: number = DEFAULT_POINTS_PER_MEDAL
): TrackProgress {
  const safeTotal = Math.max(0, Math.floor(totalPoints));
  const safePerMedal = Math.max(POINTS_PER_CIRCLE, Math.floor(pointsPerMedal));

  const totalCircles = Math.max(1, Math.floor(safePerMedal / POINTS_PER_CIRCLE));
  const effectivePerMedal = totalCircles * POINTS_PER_CIRCLE;

  const medalsTotal = Math.floor(safeTotal / effectivePerMedal);
  const trophies = Math.floor(medalsTotal / MEDALS_PER_TROPHY);
  const medalsInCurrentTrophy = medalsTotal % MEDALS_PER_TROPHY;

  const pointsInCurrentTrack = safeTotal % effectivePerMedal;
  const completedCircles = Math.floor(pointsInCurrentTrack / POINTS_PER_CIRCLE);
  const partialPoints = pointsInCurrentTrack % POINTS_PER_CIRCLE;

  const halfwayCircle = Math.ceil(totalCircles / 2);
  const reachedHalfway = completedCircles >= halfwayCircle;
  const progressPercent = Math.min(
    100,
    Math.round((pointsInCurrentTrack / effectivePerMedal) * 100)
  );
  const pointsToNextMedal = effectivePerMedal - pointsInCurrentTrack;

  return {
    totalCircles,
    medalsTotal,
    trophies,
    medalsInCurrentTrophy,
    pointsInCurrentTrack,
    completedCircles,
    partialPoints,
    halfwayCircle,
    reachedHalfway,
    progressPercent,
    pointsToNextMedal,
  };
}

export function calculateCatchUp(
  lastSeenPoints: number,
  currentPoints: number,
  pointsPerMedal: number = DEFAULT_POINTS_PER_MEDAL
): CatchUpSummary {
  const prev = calculateProgress(lastSeenPoints, pointsPerMedal);
  const curr = calculateProgress(currentPoints, pointsPerMedal);
  const pointsDelta = Math.max(0, currentPoints - lastSeenPoints);
  const newMedals = Math.max(0, curr.medalsTotal - prev.medalsTotal);
  const newTrophies = Math.max(0, curr.trophies - prev.trophies);

  const crossedHalfway =
    pointsDelta > 0 &&
    ((newMedals === 0 && !prev.reachedHalfway && curr.reachedHalfway) ||
      newMedals > 0);

  const shouldConfetti = newMedals > 0 || newTrophies > 0 || crossedHalfway;
  const startCircle = newMedals > 0 ? 0 : prev.completedCircles;

  return {
    pointsDelta,
    newMedals,
    newTrophies,
    crossedHalfway,
    shouldConfetti,
    startCircle,
  };
}
