export interface TelemetryConfiguration { readonly stationarySpeedThreshold: number; readonly nearMaximumSpeedFraction: number;
  readonly excessiveStationaryFraction: number; readonly extremeDogpileFraction: number; readonly lowAccuracyThreshold: number; readonly highAccuracyThreshold: number; }
export const TELEMETRY_CONFIG: TelemetryConfiguration = Object.freeze({ stationarySpeedThreshold: 0.05, nearMaximumSpeedFraction: 0.9,
  excessiveStationaryFraction: 0.75, extremeDogpileFraction: 0.5, lowAccuracyThreshold: 0.1, highAccuracyThreshold: 0.95 });
