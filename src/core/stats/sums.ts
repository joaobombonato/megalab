import { Draw, StatSummary } from "../../types";
import * as math from "mathjs";

// Advanced Sum Analysis (Quartiles, StdDev)
export function calculateSumStats(draws: Draw[]): StatSummary {
  const sums = draws
    .map((d) => d.dezenas.reduce((a, b) => a + b, 0))
    .sort((a, b) => a - b);

  return {
    min: math.min(sums),
    max: math.max(sums),
    avg: math.mean(sums),
    median: math.median(sums),
    q1: math.quantileSeq(sums, 0.25) as number,
    q3: math.quantileSeq(sums, 0.75) as number,
    stdDev: math.std(sums) as unknown as number,
  };
}
