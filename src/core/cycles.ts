import { Draw } from '../types';

export interface CycleEvent {
    contest: number;
    startContest: number;
    lastNumber: number;
    duration: number;
}

export interface CycleStats {
    avgDuration: string;
    minDuration: number;
    maxDuration: number;
    cycles: number;
}

export const CyclesEngine = {
    findClosedCycles(draws: Draw[]): CycleEvent[] {
        const cycles: CycleEvent[] = [];
        const appeared = new Set<number>();
        let cycleStartIdx = 0;
        let startContest = draws[0]?.concurso || 1;

        for (let i = 0; i < draws.length; i++) {
            for (const n of draws[i].dezenas) {
                if (appeared.size === 59 && !appeared.has(n)) {
                    cycles.push({
                        contest: draws[i].concurso,
                        startContest,
                        lastNumber: n,
                        duration: i - cycleStartIdx + 1
                    });
                    appeared.clear();
                    cycleStartIdx = i + 1;
                    startContest = draws[i + 1]?.concurso || (draws[i].concurso + 1);
                }
                appeared.add(n);
            }
        }
        return cycles;
    },

    getCycleStartIdx(draws: Draw[]): number {
        const appeared = new Set<number>();
        let cycleStartIdx = 0;
        for (let i = draws.length - 1; i >= 0; i--) {
            draws[i].dezenas.forEach(n => appeared.add(n));
            if (appeared.size === 60) {
                cycleStartIdx = i + 1;
                break;
            }
        }
        return cycleStartIdx;
    },

    getMissingInCycle(draws: Draw[]): number[] {
        const appeared = new Set<number>();
        const cycleStartIdx = this.getCycleStartIdx(draws);
        for (let i = cycleStartIdx; i < draws.length; i++) {
            draws[i].dezenas.forEach(n => appeared.add(n));
        }

        const missing = [];
        for (let i = 1; i <= 60; i++) {
            if (!appeared.has(i)) missing.push(i);
        }
        return missing;
    },

    calculateCycleStats(cycles: CycleEvent[]): CycleStats {
        if (cycles.length === 0) {
            return { avgDuration: "0", minDuration: 0, maxDuration: 0, cycles: 0 };
        }
        const durations = cycles.map(c => c.duration);
        return {
            avgDuration: (durations.reduce((a, b) => a + b, 0) / durations.length).toFixed(1),
            minDuration: Math.min(...durations),
            maxDuration: Math.max(...durations),
            cycles: cycles.length
        };
    }
};
