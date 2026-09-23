export interface PiecewisePoint {
  readonly input: number;
  readonly output: number;
}

export function validatePiecewisePoints(
  points: readonly PiecewisePoint[],
  outputMinimum: number,
  outputMaximum: number,
  label: string,
): void {
  if (points.length === 0) throw new Error(`${label} must contain at least one point`);
  let previous = -Infinity;
  for (const point of points) {
    if (!Number.isFinite(point.input) || point.input < 0) {
      throw new Error(`${label} inputs must be finite and non-negative`);
    }
    if (point.input <= previous) throw new Error(`${label} inputs must strictly increase`);
    if (!Number.isFinite(point.output) || point.output < outputMinimum || point.output > outputMaximum) {
      throw new Error(`${label} outputs must be finite and within [${outputMinimum}, ${outputMaximum}]`);
    }
    previous = point.input;
  }
}

export function evaluatePiecewiseLinear(
  points: readonly PiecewisePoint[],
  input: number,
): number {
  if (!Number.isFinite(input) || input < 0) throw new Error("Curve input must be finite and non-negative");
  if (points.length === 0) throw new Error("Curve must contain at least one point");
  if (input <= points[0]!.input) return points[0]!.output;
  for (let index = 1; index < points.length; index += 1) {
    const right = points[index]!;
    if (input <= right.input) {
      if (input === right.input) return right.output;
      const left = points[index - 1]!;
      const fraction = (input - left.input) / (right.input - left.input);
      return left.output + (right.output - left.output) * fraction;
    }
  }
  return points[points.length - 1]!.output;
}
