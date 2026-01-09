import { Draw } from '../types';

export const ZONES: Record<string, (n: number) => boolean> = {
    '01-09': (n: number) => n >= 1 && n <= 9,
    '10-19': (n: number) => n >= 10 && n <= 19,
    '20-29': (n: number) => n >= 20 && n <= 29,
    '30-39': (n: number) => n >= 30 && n <= 39,
    '40-49': (n: number) => n >= 40 && n <= 49,
    '50-59': (n: number) => n >= 50 && n <= 59,
    '60': (n: number) => n === 60
};

export const ZONE_ORDER = ['01-09', '10-19', '20-29', '30-39', '40-49', '50-59', '60'];

export const DistributionEngine = {
    analyzeZones(draws: Draw[]) {
        const zoneCounts: Record<string, number> = {};
        ZONE_ORDER.forEach(z => zoneCounts[z] = 0);

        draws.forEach(d => {
            d.dezenas.forEach(n => {
                ZONE_ORDER.forEach(z => {
                    if (ZONES[z](n)) zoneCounts[z]++;
                });
            });
        });
        return zoneCounts;
    },

    calculateZoneFailures(draws: Draw[], cycleStartIdx: number, findClosedCycles: () => any[]) {
        const current: Record<string, number> = {};
        const historical: Record<string, number[]> = {};
        const cycleHistory: any[] = [];
        const avgHistorical: Record<string, string> = {};

        ZONE_ORDER.forEach(z => {
            current[z] = 0;
            historical[z] = [];
        });

        // Contar falhas no ciclo atual
        for (let i = cycleStartIdx; i < draws.length; i++) {
            const game = draws[i];
            const missingZones: string[] = [];
            ZONE_ORDER.forEach(zone => {
                if (!game.dezenas.some(n => ZONES[zone](n))) {
                    current[zone]++;
                    missingZones.push(zone);
                }
            });
            cycleHistory.push({
                concurso: game.concurso,
                dezenas: game.dezenas,
                missing: missingZones
            });
        }

        // Calcular média histórica
        const cycles = findClosedCycles();
        if (cycles.length > 1) {
            let prevIdx = 0;
            cycles.forEach(c => {
                const endIdx = draws.findIndex(r => r.concurso === c.contest);
                if (endIdx === -1) return;

                const cycleFailures: Record<string, number> = {};
                ZONE_ORDER.forEach(z => cycleFailures[z] = 0);

                for (let i = prevIdx; i <= endIdx; i++) {
                    ZONE_ORDER.forEach(zone => {
                        if (!draws[i].dezenas.some(n => ZONES[zone](n))) cycleFailures[zone]++;
                    });
                }
                ZONE_ORDER.forEach(z => historical[z].push(cycleFailures[z]));
                prevIdx = endIdx + 1;
            });

            ZONE_ORDER.forEach(z => {
                const hist = historical[z];
                avgHistorical[z] = hist.length > 0
                    ? (hist.reduce((a, b) => a + b, 0) / hist.length).toFixed(1)
                    : "0";
            });
        }

        return { current, historical, cycleHistory, avgHistorical };
    },

    analyzeQuadrant(draws: Draw[]) {
        const q = { Q1: 0, Q2: 0, Q3: 0, Q4: 0 };
        draws.forEach(d => {
            d.dezenas.forEach(n => {
                if ([1, 2, 3, 4, 5, 11, 12, 13, 14, 15, 21, 22, 23, 24, 25].includes(n)) q.Q1++;
                else if ([6, 7, 8, 9, 10, 16, 17, 18, 19, 20, 26, 27, 28, 29, 30].includes(n)) q.Q2++;
                else if ([31, 32, 33, 34, 35, 41, 42, 43, 44, 45, 51, 52, 53, 54, 55].includes(n)) q.Q3++;
                else q.Q4++;
            })
        })
        return q;
    },

    analyzeFrame(draws: Draw[]) {
        const frameNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60];
        let frame = 0;
        let center = 0;

        draws.forEach(d => {
            d.dezenas.forEach(n => {
                if (frameNumbers.includes(n)) frame++;
                else center++;
            });
        });

        return { frame, center };
    }
};
