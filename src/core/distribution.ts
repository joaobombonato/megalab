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
    },

    // --- NEW: ADVANCED GABARITOS (Reference LotoLoto / Reberetta) ---

    /**
     * Gera o Gabarito de Linhas (6 dígitos).
     * Ex: "011211" para 19-28-36-37-48-52
     */
    getRowGabarito(numbers: number[]): string {
        const rows = [0, 0, 0, 0, 0, 0];
        numbers.forEach(n => {
            const rowIndex = Math.floor((n - 1) / 10);
            if (rowIndex >= 0 && rowIndex < 6) rows[rowIndex]++;
        });
        return rows.join('');
    },

    /**
     * Gera o Gabarito de Quadrantes (4 dígitos).
     * Ex: "0-2-1-3"
     */
    getQuadrantGabarito(numbers: number[]): string {
        const q = [0, 0, 0, 0];
        numbers.forEach(n => {
            if ([1, 2, 3, 4, 5, 11, 12, 13, 14, 15, 21, 22, 23, 24, 25].includes(n)) q[0]++;
            else if ([6, 7, 8, 9, 10, 16, 17, 18, 19, 20, 26, 27, 28, 29, 30].includes(n)) q[1]++;
            else if ([31, 32, 33, 34, 35, 41, 42, 43, 44, 45, 51, 52, 53, 54, 55].includes(n)) q[2]++;
            else q[3]++;
        });
        return q.join('-');
    },

    /**
     * Gera o Gabarito de Colunas/Finais (10 dígitos).
     * Ex: "0-1-0-0-0-1-1-2-1-0"
     */
    getColumnGabarito(numbers: number[]): string {
        const cols = Array(10).fill(0);
        numbers.forEach(n => {
            const lastDigit = n % 10;
            // 1=>0, 2=>1, ..., 0=>9
            const index = lastDigit === 0 ? 9 : lastDigit - 1;
            cols[index]++;
        });
        return cols.join('-');
    },

    /**
     * Calcula o ranking de frequência de qualquer gabarito no histórico
     */
    calculateGabaritoRanking(draws: Draw[], gabaritoExtractor: (nums: number[]) => string) {
        const counts: Record<string, number> = {};
        const lastIndices: Record<string, number> = {};

        draws.forEach((d, idx) => {
            const g = gabaritoExtractor(d.dezenas);
            counts[g] = (counts[g] || 0) + 1;
            lastIndices[g] = idx;
        });

        const totalDraws = draws.length;
        
        return Object.entries(counts).map(([name, count]) => {
            const freq = (count / totalDraws) * 100;
            const everyX = totalDraws / count;
            const currentDelay = (totalDraws - 1) - lastIndices[name];
            
            // Analisar se tem linhas vazias no caso de Row Gabarito (contagem de zeros na string)
            const emptySpaces = (name.match(/0/g) || []).length;

            return {
                name,
                count,
                freq: freq.toFixed(2) + '%',
                everyX: everyX.toFixed(1),
                currentDelay,
                emptySpaces // Informação de vácuo estratégico
            };
        }).sort((a, b) => b.count - a.count);
    }
};
