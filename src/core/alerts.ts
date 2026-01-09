import { Draw } from '../types';

export interface PatternConfig {
    name: string;
    emoji: string;
    color: string;
    recommended: (number | string)[];
    extra: (number | string)[];
    unit?: string;
    numbers?: string;
    getValue: (r: Draw, idx: number, results: Draw[]) => number | string;
    getDistrib: (results: Draw[]) => Record<string, number>;
}

export interface PatternData {
    name: string;
    emoji: string;
    distribution: Record<string, number>;
    recommended: (number | string)[];
    extra: (number | string)[];
    recCount: number;
    totalCount: number;
    recPercent: string;
    totalPercent: string;
    delays: Record<string, number>;
    avgIntervals: Record<string, string>;
    total: number;
    unit: string;
    minRec: number | string;
    maxRec: number | string;
}

export interface Alert {
    type: 'pattern' | 'zone' | 'cycle';
    category: string;
    message: string;
    severity: 'high' | 'medium' | 'low';
    value?: string | number;
    delay?: number;
    avg?: number;
}

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55];
const MULT3 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60];
const FRAME = [1,2,3,4,5,6,7,8,9,10, 11,20, 21,30, 31,40, 41,50, 51,52,53,54,55,56,57,58,59,60];
const ZEROS = [10, 20, 30, 40, 50, 60];

export const PATTERN_CONFIGS: Record<string, PatternConfig> = {
    sum: { 
        name: 'Somatória', emoji: '➕', color: 'amber',
        // Faixas otimizadas baseadas em percentis reais (P10-P90 = recomendados, extremos = raros)
        // Cobertura: 80% recomendados + 20% raros = 100%
        recommended: ['132-154', '155-183', '184-210', '211-233'],
        extra: ['66-131', '234-331'],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            // Todas as faixas possíveis
            ['66-131', '132-154', '155-183', '184-210', '211-233', '234-331'].forEach(r => d[r] = 0);
            results.forEach(r => {
                const s = r.dezenas.reduce((a,b) => a+b, 0);
                let key: string;
                if (s < 132) key = '66-131';
                else if (s < 155) key = '132-154';
                else if (s < 184) key = '155-183';
                else if (s < 211) key = '184-210';
                else if (s < 234) key = '211-233';
                else key = '234-331';
                if (d[key] !== undefined) d[key]++;
            });
            return d;
        },
        getValue: (r) => {
            const s = r.dezenas.reduce((a,b) => a+b, 0);
            if (s < 132) return '66-131';
            if (s < 155) return '132-154';
            if (s < 184) return '155-183';
            if (s < 211) return '184-210';
            if (s < 234) return '211-233';
            return '234-331';
        }
    },
    odds: { 
        name: 'Ímpares', emoji: '🔵', color: 'blue',
        recommended: [2, 3, 4], extra: [1, 5],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=6;i++) d[i]=0;
            results.forEach(r => { d[r.dezenas.filter(n => n % 2 !== 0).length]++; });
            return d;
        },
        getValue: (r) => r.dezenas.filter(n => n % 2 !== 0).length
    },
    primes: { 
        name: 'Primos', emoji: '🔢', color: 'green',
        recommended: [1, 2, 3], extra: [0, 4],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=6;i++) d[i]=0;
            results.forEach(r => { d[r.dezenas.filter(n => PRIMES.includes(n)).length]++; });
            return d;
        },
        getValue: (r) => r.dezenas.filter(n => PRIMES.includes(n)).length
    },
    fibonacci: { 
        name: 'Fibonacci', emoji: '🌀', color: 'purple',
        recommended: [0, 1, 2], extra: [3],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=6;i++) d[i]=0;
            results.forEach(r => { d[r.dezenas.filter(n => FIBONACCI.includes(n)).length]++; });
            return d;
        },
        getValue: (r) => r.dezenas.filter(n => FIBONACCI.includes(n)).length
    },
    mult3: { 
        name: 'Múltiplos de 3', emoji: '➗', color: 'teal',
        recommended: [1, 2, 3], extra: [0,4],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=6;i++) d[i]=0;
            results.forEach(r => { d[r.dezenas.filter(n => MULT3.includes(n)).length]++; });
            return d;
        },
        getValue: (r) => r.dezenas.filter(n => MULT3.includes(n)).length
    },
    frame: { 
        name: 'Moldura', emoji: '🖼️', color: 'indigo',
        recommended: [1, 2, 3, 4], extra: [5],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=6;i++) d[i]=0;
            results.forEach(r => { d[r.dezenas.filter(n => FRAME.includes(n)).length]++; });
            return d;
        },
        getValue: (r) => r.dezenas.filter(n => FRAME.includes(n)).length
    },
    repeated: { 
        name: 'Repetidos', emoji: '🔁', color: 'orange',
        recommended: [0, 1], extra: [2],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=6;i++) d[i]=0;
            for(let i=1; i<results.length; i++) {
                const prev = results[i-1].dezenas;
                const count = results[i].dezenas.filter(n => prev.includes(n)).length;
                d[count]++;
            }
            return d;
        },
        getValue: (r, idx, results) => {
            if(idx === 0) return 0;
            return r.dezenas.filter(n => results[idx-1].dezenas.includes(n)).length;
        }
    },
    zeros: { 
        name: 'Finais Zero', emoji: '0️⃣', color: 'rose',
        numbers: '10, 20, 30, 40, 50, 60',
        recommended: [0, 1], extra: [2],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=6;i++) d[i]=0;
            results.forEach(r => { d[r.dezenas.filter(n => ZEROS.includes(n)).length]++; });
            return d;
        },
        getValue: (r) => r.dezenas.filter(n => ZEROS.includes(n)).length
    },
    sameEnding: { 
        name: 'Finais Iguais', emoji: '🔚', color: 'pink',
        recommended: [0, 1, 2], extra: [],
        unit: 'pares',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=6;i++) d[i]=0;
            results.forEach(r => {
                const endings: Record<number, number> = {};
                r.dezenas.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
                const pairs = Object.values(endings).filter(c => c >= 2).length;
                d[Math.min(pairs, 6)]++;
            });
            return d;
        },
        getValue: (r) => {
            const endings: Record<number, number> = {};
            r.dezenas.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            return Object.values(endings).filter(c => c >= 2).length;
        }
    },
    consecutive: { 
        name: 'Consecutivos', emoji: '📏', color: 'cyan',
        recommended: [0, 1], extra: [2],
        unit: 'pares',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=5;i++) d[i]=0;
            results.forEach(r => {
                let pairs = 0;
                for(let i=1; i<r.dezenas.length; i++) {
                    if(r.dezenas[i] - r.dezenas[i-1] === 1) pairs++;
                }
                d[pairs]++;
            });
            return d;
        },
        getValue: (r) => {
            let pairs = 0;
            for(let i=1; i<r.dezenas.length; i++) {
                if(r.dezenas[i] - r.dezenas[i-1] === 1) pairs++;
            }
            return pairs;
        }
    },
    insideOutside: { 
        name: 'Dentro/Fora', emoji: '🎯', color: 'violet',
        recommended: [1, 2, 3], extra: [0, 4],
        unit: 'fora',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=6;i++) d[i]=0;
            if(results.length < 11) return d;
            for(let i=10; i<results.length; i++) {
                const last10 = results.slice(i-10, i);
                const numbersIn10 = new Set<number>();
                last10.forEach(r => r.dezenas.forEach(n => numbersIn10.add(n)));
                const outside = results[i].dezenas.filter(n => !numbersIn10.has(n)).length;
                d[outside]++;
            }
            return d;
        },
        getValue: (r, idx, results) => {
            if(idx < 10) return 0;
            const last10 = results.slice(idx-10, idx);
            const numbersIn10 = new Set<number>();
            last10.forEach(res => res.dezenas.forEach(n => numbersIn10.add(n)));
            return r.dezenas.filter(n => !numbersIn10.has(n)).length;
        }
    },
    sameEnding3: { 
        name: 'Finais Triplos', emoji: '🔚', color: 'pink',
        recommended: [0], extra: [1],
        unit: 'trincas',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=2;i++) d[i]=0;
            results.forEach(r => {
                const endings: Record<number, number> = {};
                r.dezenas.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
                const trios = Object.values(endings).filter(c => c >= 3).length;
                d[Math.min(trios, 2)]++;
            });
            return d;
        },
        getValue: (r) => {
            const endings: Record<number, number> = {};
            r.dezenas.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            const trios = Object.values(endings).filter(c => c >= 3).length;
            return Math.min(trios, 2);
        }
    }
};

export const AlertsEngine = {
    calculatePatternData(results: Draw[]): Record<string, PatternData> {
        const patterns: Record<string, PatternData> = {};
        const total = results.length;

        Object.keys(PATTERN_CONFIGS).forEach(patternId => {
            const config = PATTERN_CONFIGS[patternId];
            const distrib = config.getDistrib(results);
            const allValues = [...config.recommended, ...config.extra];
            const totalForPattern = patternId === 'repeated' ? total - 1 : (patternId === 'insideOutside' ? total - 10 : total);

            let recCount = 0;
            config.recommended.forEach(v => recCount += distrib[v] || 0);

            const delays: Record<string, number> = {};
            const avgIntervals: Record<string, string> = {};

            allValues.forEach(v => {
                const count = distrib[v] || 0;
                avgIntervals[v] = count > 0 ? (totalForPattern / count).toFixed(1) : 'N/A';

                let delayCount = 0;
                for (let i = results.length - 1; i >= 0; i--) {
                    const val = config.getValue(results[i], i, results);
                    if (String(val) === String(v)) break;
                    delayCount++;
                }
                delays[v] = delayCount;
            });

            const recNums = config.recommended.filter((v): v is number => typeof v === 'number');
            const minRec = recNums.length > 0 ? Math.min(...recNums) : config.recommended[0];
            const maxRec = recNums.length > 0 ? Math.max(...recNums) : config.recommended[config.recommended.length - 1];
            const recTotal = config.recommended.reduce((sum: number, v) => sum + (distrib[v] || 0), 0);

            patterns[patternId] = {
                name: config.name,
                emoji: config.emoji,
                distribution: distrib,
                recommended: config.recommended,
                extra: config.extra,
                recCount,
                totalCount: Object.values(distrib).reduce((a,b) => a+b, 0),
                recPercent: totalForPattern > 0 ? ((recCount / totalForPattern) * 100).toFixed(1) : '0',
                totalPercent: totalForPattern > 0 ? ((recTotal / totalForPattern) * 100).toFixed(1) : '0',
                delays,
                avgIntervals,
                total: totalForPattern,
                unit: config.unit || '',
                minRec,
                maxRec
            };
        });

        return patterns;
    },

    consolidateAlerts(draws: Draw[], patternData: Record<string, PatternData>, zoneFailures: any, cycleStats: any, missingInCycle: number[]): Alert[] {
        const alerts: Alert[] = [];

        // Pattern alerts
        Object.keys(PATTERN_CONFIGS).forEach(patternId => {
            const config = PATTERN_CONFIGS[patternId];
            const data = patternData[patternId];
            if (!data) return;

            [...data.recommended, ...data.extra].forEach(v => {
                const delay = data.delays[v];
                const avg = parseFloat(data.avgIntervals[v]);
                if (!isNaN(avg) && delay > avg) {
                    alerts.push({
                        type: 'pattern',
                        category: config.name,
                        message: `${v}${data.unit ? ' ' + data.unit : ''} está atrasado há ${delay} sorteios (média: ${avg.toFixed(1)})`,
                        severity: delay > avg * 1.5 ? 'high' : 'medium',
                        delay,
                        avg
                    });
                }
            });
        });

        // Zone alerts
        Object.keys(zoneFailures.current).forEach(zone => {
            const failures = zoneFailures.current[zone];
            const avg = parseFloat(zoneFailures.avgHistorical[zone]);
            if (failures > avg) {
                alerts.push({
                    type: 'zone',
                    category: 'Zona ' + zone,
                    message: `${failures} falhas (média: ${avg.toFixed(1)}) - Maior probabilidade de APARECER!`,
                    severity: failures > avg * 1.3 ? 'high' : 'medium'
                });
            }
        });

        // Cycle Alerts
        if (missingInCycle.length <= 5 && missingInCycle.length > 0) {
            alerts.push({
                type: 'cycle',
                category: 'Ciclo',
                message: `Faltam apenas ${missingInCycle.length} número(s): ${missingInCycle.join(', ')}`,
                severity: 'high'
            });
        }

        const currentCycleLength = zoneFailures.cycleHistory.length;
        const avgCycle = parseFloat(cycleStats.avgDuration);
        if (currentCycleLength > avgCycle * 0.75) {
            alerts.push({
                type: 'cycle',
                category: 'Ciclo',
                message: `Ciclo atual com ${currentCycleLength} sorteios (média: ${avgCycle}) - Pode fechar em breve!`,
                severity: currentCycleLength > avgCycle ? 'high' : 'medium'
            });
        }

        return alerts;
    }
};
