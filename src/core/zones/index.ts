import { Draw } from "../../types";
import { ZONE_ORDER, ZONES } from "../distribution/index";

export const ZonesEngine = {
  analyzeZonePatterns(draws: Draw[]) {
    const patterns: Record<
      string,
      { count: number; lastSeen: number; delays: number[] }
    > = {};

    draws.forEach((draw, index) => {
      const activeZones: string[] = [];
      ZONE_ORDER.forEach((z) => {
        const zoneFn = ZONES[z as keyof typeof ZONES];
        if (zoneFn && draw.dezenas.some((n) => zoneFn(n))) {
          activeZones.push(z);
        }
      });

      if (activeZones.length === 0) return;

      const key = activeZones.join(", ");

      if (!patterns[key]) {
        patterns[key] = { count: 0, lastSeen: -1, delays: [] };
      }

      if (patterns[key].lastSeen !== -1) {
        const delay = index - patterns[key].lastSeen;
        patterns[key].delays.push(delay);
      }

      patterns[key].count++;
      patterns[key].lastSeen = index;
    });

    const result = Object.entries(patterns).map(([key, data]) => {
      const avgDelay =
        data.delays.length > 0
          ? (
              data.delays.reduce((a, b) => a + b, 0) / data.delays.length
            ).toFixed(1)
          : "0.0";

      const currentDelay = draws.length - 1 - data.lastSeen;

      return {
        pattern: key,
        count: data.count,
        avgDelay,
        currentDelay,
      };
    });

    return result.sort((a, b) => b.count - a.count);
  },

  analyzeZoneTrends(draws: Draw[]) {
    const trends: Record<
      string,
      { streak: number; status: string; history: ("hit" | "miss")[] }
    > = {};

    ZONE_ORDER.forEach((z) => {
      trends[z] = { streak: 0, status: "neutral", history: [] };
    });

    ZONE_ORDER.forEach((zone) => {
      let currentStreak = 0;
      for (let i = draws.length - 1; i >= 0; i--) {
        const zoneFn = ZONES[zone as keyof typeof ZONES];
        const form = (zoneFn && draws[i].dezenas.some((n) => zoneFn(n)))
          ? "hit"
          : "miss";

        if (currentStreak === 0) {
          currentStreak = form === "hit" ? 1 : -1;
        } else {
          if (form === "hit" && currentStreak > 0) currentStreak++;
          else if (form === "miss" && currentStreak < 0) currentStreak--;
          else break;
        }
      }
      trends[zone].streak = currentStreak;

      const recent = draws.slice(-10);
      const hits = recent.filter((d) => {
        const zoneFn = ZONES[zone as keyof typeof ZONES];
        return zoneFn && d.dezenas.some((n) => zoneFn(n));
      }).length;

      let isAlternating = true;
      if (recent.length >= 4) {
        const pattern = recent
          .slice(-5)
          .map((d) => {
            const zoneFn = ZONES[zone as keyof typeof ZONES];
            return (zoneFn && d.dezenas.some((n) => zoneFn(n))) ? 1 : 0;
          });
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
        const zoneFn = ZONES[zone as keyof typeof ZONES];
        const hasZone = zoneFn && d.dezenas.some((n) => zoneFn(n));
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
