export const MOVEMENT_CONFIG = Object.freeze({
  speedUnitsPerRelativePoint: 0.75,
  turnRadiansPerSecondPerRelativePoint: 0.35,
  waypointTolerance: 0.15,
  arrivalTolerance: 0.1,
  headingMoveThresholdRadians: Math.PI / 3,
  blockedProgressEpsilon: 0.002,
  blockedReplanTicks: 45,
  failedRetryTicks: 60,
  waypointMargin: 0.01,
  localAvoidanceClearance: 5,
  separationClearance: 0.001,
  separationIterations: 4,
});
