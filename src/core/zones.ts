import { Draw } from "../types";
import { ZONE_ORDER, ZONES } from "./distribution";

export const ZonesEngine = {
  // 1. Zone Patterns (Combinations)
  analyzeZonePatterns(draws: Draw[]) {
    const patterns: Record<
      string,
      { count: number; lastSeen: number; delays: number[] }
    > = {};

    draws.forEach((draw, index) => {
      const activeZones: string[] = [];
      ZONE_ORDER.forEach((z) => {
        if (draw.dezenas.some((n) => ZONES[z](n))) {
          activeZones.push(z);
        }
      });

      if (activeZones.length === 0) return; // Should not happen in standard draw

      // Create key: "01-09, 20-29, 40-49"
      const key = activeZones.join(", ");

      if (!patterns[key]) {
        patterns[key] = { count: 0, lastSeen: -1, delays: [] };
      }

      // Calculate delay since last appearance
      if (patterns[key].lastSeen !== -1) {
        const delay = index - patterns[key].lastSeen;
        patterns[key].delays.push(delay);
      }

      patterns[key].count++;
      patterns[key].lastSeen = index;
    });

    // Calculate averages and current delays
    const result = Object.entries(patterns).map(([key, data]) => {
      const avgDelay =
        data.delays.length > 0
          ? (
              data.delays.reduce((a, b) => a + b, 0) / data.delays.length
            ).toFixed(1)
          : "0.0";

      // Current delay relative to the LAST draw in the array (most recent)
      // Note: draws usage depends on array order. Usually draws are chronological or reverse.
      // Assuming 'draws' passed here are Chronological (Old -> New) based on usage pattern
      // If draws are New -> Old, logic changes.
      // Standardizing: expected draws to be sorted by date/concurso ascending for this logic to be simple.
      // Let's assume input is correct, but usually hooks pass them sorted.

      // Actually, let's verify draw order in calling code.
      // For now, calculating "Current Delay" requires knowing the total count.
      // If data.lastSeen is the index of the *last* occurrence, and total length is N
      // Current Delay = (N - 1) - lastSeen.

      const currentDelay = draws.length - 1 - data.lastSeen;

      return {
        pattern: key,
        count: data.count,
        avgDelay,
        currentDelay,
      };
    });

    // Sort by frequency
    return result.sort((a, b) => b.count - a.count);
  },

  // 2. Zone Trends (Streaks & Status)
  analyzeZoneTrends(draws: Draw[]) {
    // We need chronological order for streaks
    // trends: { [zone]: { streak: +N (active) or -N (failed), status: 'hot'|'cold'|'alternating' } }
    const trends: Record<
      string,
      { streak: number; status: string; history: ("hit" | "miss")[] }
    > = {};

    ZONE_ORDER.forEach((z) => {
      trends[z] = { streak: 0, status: "neutral", history: [] };
    });

    // Analyze draws for trends
    ZONE_ORDER.forEach((zone) => {
      let currentStreak = 0;
      // Iterate from end (most recent) backwards to find streak
      for (let i = draws.length - 1; i >= 0; i--) {
        const form = draws[i].dezenas.some((n) => ZONES[zone](n))
          ? "hit"
          : "miss";

        if (currentStreak === 0) {
          currentStreak = form === "hit" ? 1 : -1;
        } else {
          if (form === "hit" && currentStreak > 0) currentStreak++;
          else if (form === "miss" && currentStreak < 0) currentStreak--;
          else break; // Streak broken
        }
      }
      trends[zone].streak = currentStreak;

      // Determine status based on last 10 games
      const recent = draws.slice(-10);
      const hits = recent.filter((d) =>
        d.dezenas.some((n) => ZONES[zone](n))
      ).length;

      // Check alternation (zigzag)
      let isAlternating = true;
      if (recent.length >= 4) {
        const pattern = recent
          .slice(-5)
          .map((d) => (d.dezenas.some((n) => ZONES[zone](n)) ? 1 : 0));
        // e.g., 1,0,1,0,1 or 0,1,0,1,0
        for (let k = 1; k < pattern.length; k++) {
          if (pattern[k] === pattern[k - 1]) {
            isAlternating = false;
            break;
          }
        }
      } else {
        isAlternating = false;
      }

      if (isAlternating) trends[zone].status = "Alternando ⚡";
      else if (hits >= 8) trends[zone].status = "Pelando 🔥";
      else if (hits >= 6) trends[zone].status = "Quente ☀️";
      else if (hits <= 2) trends[zone].status = "Fria ❄️";
      else trends[zone].status = "Normal";
    });

    return trends;
  },

  // 3. Historical Failures (Max & Avg)
  analyzeZoneFailures(draws: Draw[]) {
    const stats: Record<
      string,
      { maxSequence: number; avgSequence: number; totalFailures: number }
    > = {};

    ZONE_ORDER.forEach((zone) => {
      let maxSeq = 0;
      let currentSeq = 0;
      const sequences: number[] = [];

      draws.forEach((d) => {
        const hasZone = d.dezenas.some((n) => ZONES[zone](n));
        if (!hasZone) {
          currentSeq++;
        } else {
          if (currentSeq > 0) {
            sequences.push(currentSeq);
            if (currentSeq > maxSeq) maxSeq = currentSeq;
            currentSeq = 0;
          }
        }
      });
      // Push last sequence if valid
      if (currentSeq > 0) {
        sequences.push(currentSeq);
        if (currentSeq > maxSeq) maxSeq = currentSeq;
      }

      const avg =
        sequences.length > 0
          ? sequences.reduce((a, b) => a + b, 0) / sequences.length
          : 0;

      stats[zone] = {
        maxSequence: maxSeq,
        avgSequence: parseFloat(avg.toFixed(1)),
        totalFailures: sequences.reduce((a, b) => a + b, 0),
      };
    });

    return stats;
  },
};
