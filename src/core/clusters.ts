import { Draw } from '../types';

export interface MultiNumberStats {
    key: string;
    count: number;
    lastContest: number;
    minInterval: number;
    maxInterval: number;
    avgExpected: number;      // Média Esperada = Total Concursos / Ocorrências
    avgRealSpacing: number;   // Espaçamento Real Médio = Soma dos intervalos / (Ocorrências - 1)
    currentDelay: number;
    confidence: number;       // Índice de confiança do alerta (0-100)
    saturation: number;       // Nível de saturação do atraso atual em relação ao espaçamento médio (0-100+)
}

export const ClusterEngine = {
    analyzeAllClusters(draws: Draw[]): any {
        if (draws.length === 0) return {};
        
        const tuple2: Record<string, number[]> = {};
        const tuple3: Record<string, number[]> = {};
        const tuple4: Record<string, number[]> = {};
        const tuple5: Record<string, number[]> = {};
        const seq2: Record<string, number[]> = {};
        const seq3: Record<string, number[]> = {};
        const individuals: Record<string, number[]> = {};
        const specificRepeats: Record<string, number[]> = {};

        for (let num = 1; num <= 60; num++) {
            individuals[num.toString()] = [];
            specificRepeats[num.toString()] = [];
        }

        draws.forEach((d, idx) => {
            const nums = [...d.dezenas].sort((a, b) => a - b);
            
            nums.forEach(n => individuals[n.toString()].push(idx));

            if (idx > 0) {
                const prev = new Set(draws[idx - 1].dezenas);
                nums.forEach(n => {
                    if (prev.has(n)) {
                        specificRepeats[n.toString()].push(idx);
                    }
                });
            }

            for (let i = 0; i < 5; i++) {
                for (let j = i + 1; j < 6; j++) {
                    const k = `${nums[i]}-${nums[j]}`;
                    if (!tuple2[k]) tuple2[k] = [];
                    tuple2[k].push(idx);
                }
            }
            for (let i = 0; i < 4; i++) {
                for (let j = i + 1; j < 5; j++) {
                    for (let l = j + 1; l < 6; l++) {
                        const k3 = `${nums[i]}-${nums[j]}-${nums[l]}`;
                        if (!tuple3[k3]) tuple3[k3] = [];
                        tuple3[k3].push(idx);
                    }
                }
            }
            for (let i = 0; i < 3; i++) {
                for (let j = i + 1; j < 4; j++) {
                    for (let l = j + 1; l < 5; l++) {
                        for (let m = l + 1; m < 6; m++) {
                            const k4 = `${nums[i]}-${nums[j]}-${nums[l]}-${nums[m]}`;
                            if (!tuple4[k4]) tuple4[k4] = [];
                            tuple4[k4].push(idx);
                        }
                    }
                }
            }
            for (let i = 0; i < 2; i++) {
                for (let j = i + 1; j < 3; j++) {
                    for (let l = j + 1; l < 4; l++) {
                        for (let m = l + 1; m < 5; m++) {
                            for (let p = m + 1; p < 6; p++) {
                                const k5 = `${nums[i]}-${nums[j]}-${nums[l]}-${nums[m]}-${nums[p]}`;
                                if (!tuple5[k5]) tuple5[k5] = [];
                                tuple5[k5].push(idx);
                            }
                        }
                    }
                }
            }

            for (let i = 0; i < 6; i++) {
                if (i <= 4 && nums[i+1] === nums[i] + 1) {
                    const k = `${nums[i]}-${nums[i+1]}`;
                    if (!seq2[k]) seq2[k] = [];
                    if (seq2[k][seq2[k].length-1] !== idx) seq2[k].push(idx);
                    
                    if (i <= 3 && nums[i+2] === nums[i] + 2) {
                        const k3 = `${nums[i]}-${nums[i+1]}-${nums[i+2]}`;
                        if (!seq3[k3]) seq3[k3] = [];
                        if (seq3[k3][seq3[k3].length-1] !== idx) seq3[k3].push(idx);
                    }
                }
            }
        });

        const process = (occurrences: Record<string, number[]>) => this.calculateGroupStats(draws, occurrences);

        return {
            individuals: process(individuals),
            specificRepeats: process(specificRepeats),
            pairs: process(tuple2),
            trios: process(tuple3),
            quadras: process(tuple4),
            quinas: process(tuple5),
            seq2: process(seq2),
            seq3: process(seq3),
            repetitions: this.analyzePreviousRepetitionsCount(draws)
        };
    },

    calculateGroupStats(draws: Draw[], occurrences: Record<string, number[]>): MultiNumberStats[] {
        const totalDraws = draws.length;
        const result: MultiNumberStats[] = [];

        for (const [key, indices] of Object.entries(occurrences)) {
            const count = indices.length;
            if (count === 0) continue;

            const lastIdx = indices[count - 1];
            const lastContest = draws[lastIdx].concurso;
            const currentDelay = totalDraws - 1 - lastIdx;

            let minInterval = Infinity;
            let maxInterval = 0;
            let sumIntervals = 0;

            for (let i = 1; i < indices.length; i++) {
                const interval = indices[i] - indices[i - 1];
                minInterval = Math.min(minInterval, interval);
                maxInterval = Math.max(maxInterval, interval);
                sumIntervals += interval;
            }

            // Média Esperada (baseada no total de concursos)
            const avgExpected = totalDraws / count;
            
            // Espaçamento Real Médio (baseado nos intervalos reais entre ocorrências)
            const avgRealSpacing = count > 1 ? sumIntervals / (count - 1) : 0;

            // Índice de Confiança do Alerta
            // Se espaçamento real é similar à média esperada = Alta confiança
            // Se espaçamento real é muito diferente = Baixa confiança (padrão inconsistente)
            let confidence = 0;
            if (count > 1 && avgRealSpacing > 0) {
                const consistency = Math.min(avgRealSpacing, avgExpected) / Math.max(avgRealSpacing, avgExpected);
                confidence = Math.round(consistency * 100);
            }

            const saturation = avgRealSpacing > 0 ? (currentDelay / avgRealSpacing) * 100 : 0;

            result.push({
                key,
                count,
                lastContest,
                minInterval: count > 1 ? minInterval : 0,
                maxInterval: count > 1 ? maxInterval : 0,
                avgExpected,
                avgRealSpacing,
                currentDelay,
                confidence,
                saturation
            });
        }

        return result;
    },

    analyzeClusters(draws: Draw[]) {
        const res = this.analyzeAllClusters(draws);
        const duplas: Record<string, number> = {};
        const quadras: Record<string, number> = {};
        const quinas: Record<string, number> = {};
        res.pairs.forEach((item: any) => duplas[item.key] = item.count);
        res.quadras.forEach((item: any) => quadras[item.key] = item.count);
        res.quinas.forEach((item: any) => quinas[item.key] = item.count);
        return { duplas, quadras, quinas };
    },

    analyzeTrios(draws: Draw[]) {
        const res = this.analyzeAllClusters(draws);
        const trios: Record<string, number> = {};
        res.trios.forEach((item: any) => trios[item.key] = item.count);
        return trios;
    },

    analyzePreviousRepetitionsCount(draws: Draw[]): MultiNumberStats[] {
        const occurrences: Record<string, number[]> = {};
        for (let i = 1; i < draws.length; i++) {
            const prev = new Set(draws[i - 1].dezenas);
            const current = draws[i].dezenas;
            const repeated = current.filter(n => prev.has(n)).sort((a, b) => a - b);
            const key = `${repeated.length} repetido(s)`;
            if (!occurrences[key]) occurrences[key] = [];
            occurrences[key].push(i);
        }
        return this.calculateGroupStats(draws, occurrences);
    }
};
