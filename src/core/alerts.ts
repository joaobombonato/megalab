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
        // ESTRUTURA OTIMIZADA (75.1% REC + 24.9% RARO)
        // Faixas equilibradas baseadas em quartis
        recommended: ['135-162', '163-182', '183-202', '203-227'],
        extra: ['66-134', '228-331'],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            ['66-134', '135-162', '163-182', '183-202', '203-227', '228-331'].forEach(r => d[r] = 0);
            results.forEach(r => {
                const s = r.dezenas.reduce((a,b) => a+b, 0);
                let key: string;
                if (s < 135) key = '66-134';
                else if (s < 163) key = '135-162';
                else if (s < 183) key = '163-182';
                else if (s < 203) key = '183-202';
                else if (s < 228) key = '203-227';
                else key = '228-331';
                if (d[key] !== undefined) d[key]++;
            });
            return d;
        },
        getValue: (r) => {
            const s = r.dezenas.reduce((a,b) => a+b, 0);
            if (s < 135) return '66-134';
            if (s < 163) return '135-162';
            if (s < 183) return '163-182';
            if (s < 203) return '183-202';
            if (s < 228) return '203-227';
            return '228-331';
        }
    },
    odds: { 
        name: 'Ímpares', emoji: '🟢', color: 'blue',
        // ATUALIZADO: 1 é raro (280x), removido 0 (38x muito raro)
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
        // ATUALIZADO: removido 3 (100x muito raro) do extra
        recommended: [0, 1, 2], extra: [],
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
        recommended: [2, 3, 4], extra: [1, 5],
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
    },
    emptyLines: {
        name: 'Linhas Vazias', emoji: '↔️', color: 'green',
        // ATUALIZADO: removido 0 (60x muito raro) do extra
        recommended: [1, 2, 3], extra: [],
        unit: 'vazias',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=6;i++) d[i]=0;
            results.forEach(r => {
                const lines = new Set(r.dezenas.map(n => Math.floor((n-1)/10)));
                d[6 - lines.size]++;
            });
            return d;
        },
        getValue: (r) => {
            const lines = new Set(r.dezenas.map(n => Math.floor((n-1)/10)));
            return 6 - lines.size;
        }
    },
    emptyCols: {
        name: 'Colunas Vazias', emoji: '↕️', color: 'purple',
        recommended: [4, 5, 6], extra: [7],
        unit: 'vazias',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=10;i++) d[i]=0;
            results.forEach(r => {
                const cols = new Set(r.dezenas.map(n => (n-1) % 10));
                d[10 - cols.size]++;
            });
            return d;
        },
        getValue: (r) => {
            const cols = new Set(r.dezenas.map(n => (n-1) % 10));
            return 10 - cols.size;
        }
    },
    emptyQuads: {
        name: 'Quadrantes Vazios', emoji: '🔳', color: 'blue',
        recommended: [0, 1], extra: [2],
        unit: 'vazios',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for(let i=0;i<=4;i++) d[i]=0;
            const getQuad = (n: number) => {
                const row = Math.floor((n-1)/10);
                const col = (n-1) % 10;
                if (row < 3) return col < 5 ? 1 : 2;
                return col < 5 ? 3 : 4;
            };
            results.forEach(r => {
                const quads = new Set(r.dezenas.map(n => getQuad(n)));
                d[4 - quads.size]++;
            });
            return d;
        },
        getValue: (r) => {
            const getQuad = (n: number) => {
                const row = Math.floor((n-1)/10);
                const col = (n-1) % 10;
                if (row < 3) return col < 5 ? 1 : 2;
                return col < 5 ? 3 : 4;
            };
            const quads = new Set(r.dezenas.map(n => getQuad(n)));
            return 4 - quads.size;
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

    consolidateAlerts(_draws: Draw[], patternData: Record<string, PatternData>, zoneFailures: any, cycleStats: any, missingInCycle: number[]): Alert[] {
        const alerts: Alert[] = [];

        // Pattern alerts
        Object.keys(PATTERN_CONFIGS).forEach(patternId => {
            const config = PATTERN_CONFIGS[patternId];
            const data = patternData[patternId];
            if (!data) return;

            [...data.recommended, ...data.extra].forEach(v => {
                const delay = data.delays[v];
                const avg = parseFloat(data.avgIntervals[v]);
                if (!isNaN(avg) && delay > avg * 1.5) {
                    let severity: 'low' | 'medium' | 'high' = 'low';
                    if (delay > avg * 3) severity = 'high';
                    else if (delay > avg * 2) severity = 'medium';

                    // Verificar "vizinho" no último sorteio para reduzir severidade
                    // Se o último resultado foi vizinho do alvo (ex: alvo 3, saiu 2 ou 4), o padrão está "perto"
                    // Isso reduz a urgência do alerta
                    const lastDraw = _draws[_draws.length - 1];
                    const lastValue = config.getValue(lastDraw, _draws.length - 1, _draws);
                    const isNeighbor = Math.abs(Number(lastValue) - Number(v)) <= 1;

                    if (isNeighbor && severity === 'high') severity = 'medium';
                    else if (isNeighbor && severity === 'medium') severity = 'low';

                    alerts.push({
                        type: 'pattern',
                        category: config.name,
                        message: `${v}${data.unit ? ' ' + data.unit : ''} está atrasado há ${delay} sorteio(s) (média: ${avg.toFixed(1)})`,
                        severity,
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
    },

    /**
     * Analisa Gabaritos de um jogo e retorna alertas de desequilíbrio.
     * Usado para validação de jogos gerados pelo "Cérebro".
     */
    analyzeGabaritoAlerts(numbers: number[], _draws: Draw[]): Alert[] {
        const alerts: Alert[] = [];
        
        // 1. Análise de Linhas Vazias (ideal: 1-2)
        const rows = [0, 0, 0, 0, 0, 0];
        numbers.forEach(n => {
            const rowIndex = Math.floor((n - 1) / 10);
            if (rowIndex >= 0 && rowIndex < 6) rows[rowIndex]++;
        });
        const emptyRows = rows.filter(r => r === 0).length;
        
        if (emptyRows === 0) {
            alerts.push({
                type: 'pattern',
                category: 'Gabarito Linhas',
                message: `⚠️ Nenhuma linha vazia! Padrões com 1-2 linhas vazias ocorrem em ~80% dos sorteios.`,
                severity: 'high'
            });
        } else if (emptyRows >= 3) {
            alerts.push({
                type: 'pattern',
                category: 'Gabarito Linhas',
                message: `⚠️ ${emptyRows} linhas vazias é incomum. O ideal é 1-2.`,
                severity: 'medium'
            });
        }

        // 2. Análise de Colunas Vazias (ideal: 4-5)
        const cols = Array(10).fill(0);
        numbers.forEach(n => {
            const lastDigit = n % 10;
            const index = lastDigit === 0 ? 9 : lastDigit - 1;
            cols[index]++;
        });
        const emptyCols = cols.filter(c => c === 0).length;
        
        if (emptyCols < 3) {
            alerts.push({
                type: 'pattern',
                category: 'Gabarito Colunas',
                message: `⚠️ Apenas ${emptyCols} colunas vazias. O ideal é 4-5.`,
                severity: 'medium'
            });
        } else if (emptyCols >= 7) {
            alerts.push({
                type: 'pattern',
                category: 'Gabarito Colunas',
                message: `⚠️ ${emptyCols} colunas vazias é raro. O ideal é 4-5.`,
                severity: 'high'
            });
        }

        // 3. Análise de Quadrantes (verificar equilíbrio)
        const q = [0, 0, 0, 0];
        numbers.forEach(n => {
            if ([1, 2, 3, 4, 5, 11, 12, 13, 14, 15, 21, 22, 23, 24, 25].includes(n)) q[0]++;
            else if ([6, 7, 8, 9, 10, 16, 17, 18, 19, 20, 26, 27, 28, 29, 30].includes(n)) q[1]++;
            else if ([31, 32, 33, 34, 35, 41, 42, 43, 44, 45, 51, 52, 53, 54, 55].includes(n)) q[2]++;
            else q[3]++;
        });
        
        const emptyQuadrants = q.filter(qv => qv === 0).length;
        const maxInQuadrant = Math.max(...q);
        
        if (emptyQuadrants >= 2) {
            alerts.push({
                type: 'pattern',
                category: 'Gabarito Quadrantes',
                message: `⚠️ ${emptyQuadrants} quadrantes vazios! Jogo muito concentrado.`,
                severity: 'high'
            });
        }
        
        if (maxInQuadrant >= 4) {
            const quadrantNames = ['Q1 (Sup.Esq)', 'Q2 (Sup.Dir)', 'Q3 (Inf.Esq)', 'Q4 (Inf.Dir)'];
            const maxQuadrantIdx = q.indexOf(maxInQuadrant);
            alerts.push({
                type: 'pattern',
                category: 'Gabarito Quadrantes',
                message: `⚠️ ${maxInQuadrant} números no ${quadrantNames[maxQuadrantIdx]}! Distribuição desequilibrada.`,
                severity: 'medium'
            });
        }

        return alerts;
    },

    /**
     * Identifica qual quadrante está com maior atraso histórico.
     * Retorna sugestão para o "Cérebro" priorizar.
     */
    findQuadrantInVacuum(draws: Draw[]): { quadrant: string; delay: number; avgDelay: number } | null {
        if (draws.length < 50) return null;
        
        const quadrantNames = ['Q1', 'Q2', 'Q3', 'Q4'];
        const quadrantNumbers = [
            [1, 2, 3, 4, 5, 11, 12, 13, 14, 15, 21, 22, 23, 24, 25],
            [6, 7, 8, 9, 10, 16, 17, 18, 19, 20, 26, 27, 28, 29, 30],
            [31, 32, 33, 34, 35, 41, 42, 43, 44, 45, 51, 52, 53, 54, 55],
            [36, 37, 38, 39, 40, 46, 47, 48, 49, 50, 56, 57, 58, 59, 60]
        ];

        // Calcular atraso atual e médio para cada quadrante ter 3+ números
        const delays: { quadrant: string; delay: number; avgDelay: number }[] = [];
        
        quadrantNames.forEach((name, idx) => {
            const nums = quadrantNumbers[idx];
            let lastWith3Plus = -1;
            const occurrences: number[] = [];
            
            for (let i = 0; i < draws.length; i++) {
                const countInQuadrant = draws[i].dezenas.filter(n => nums.includes(n)).length;
                if (countInQuadrant >= 3) {
                    if (lastWith3Plus >= 0) {
                        occurrences.push(i - lastWith3Plus);
                    }
                    lastWith3Plus = i;
                }
            }
            
            const currentDelay = lastWith3Plus >= 0 ? draws.length - 1 - lastWith3Plus : draws.length;
            const avgDelay = occurrences.length > 0 
                ? occurrences.reduce((a, b) => a + b, 0) / occurrences.length 
                : 10;
            
            delays.push({ quadrant: name, delay: currentDelay, avgDelay });
        });

        // Encontrar o quadrante mais atrasado relativo à sua média
        const sorted = delays.sort((a, b) => (b.delay / b.avgDelay) - (a.delay / a.avgDelay));
        const mostDelayed = sorted[0];
        
        if (mostDelayed.delay > mostDelayed.avgDelay) {
            return mostDelayed;
        }
        
        return null;
    }
};
