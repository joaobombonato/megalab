import { Draw } from '../../types';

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
        let appeared = new Set<number>();
        let cycleStartIdx = 0;
        let startContest = draws[0]?.concurso || 1;

        for (let i = 0; i < draws.length; i++) {
            for (const n of draws[i].dezenas) {
                appeared.add(n);
                
                if (appeared.size === 60) {
                    cycles.push({
                        contest: draws[i].concurso,
                        startContest,
                        lastNumber: n,
                        duration: i - cycleStartIdx + 1
                    });
                    appeared = new Set<number>();
                    cycleStartIdx = i + 1;
                    startContest = draws[i + 1]?.concurso || (draws[i].concurso + 1);
                    break;
                }
            }
        }
        return cycles;
    },

    getCycleStartIdx(draws: Draw[]): number {
        let appeared = new Set<number>();
        let lastFullCycleIdx = -1;
        
        for (let i = 0; i < draws.length; i++) {
            for (const n of draws[i].dezenas) {
                appeared.add(n);
                if (appeared.size === 60) {
                    lastFullCycleIdx = i;
                    appeared = new Set<number>();
                    break;
                }
            }
        }
        
        return lastFullCycleIdx + 1;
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
