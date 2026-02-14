import { Draw } from '../../types';
import { Alert, PatternData } from './types';
import { PATTERN_CONFIGS } from './constants';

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
                totalCount: Object.values(distrib).reduce((a, b) => a + b, 0),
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

        // 3. Análise de Quadrantes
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

    findQuadrantInVacuum(draws: Draw[]): { quadrant: string; delay: number; avgDelay: number } | null {
        if (draws.length < 50) return null;
        
        const quadrantNames = ['Q1', 'Q2', 'Q3', 'Q4'];
        const quadrantNumbers = [
            [1, 2, 3, 4, 5, 11, 12, 13, 14, 15, 21, 22, 23, 24, 25],
            [6, 7, 8, 9, 10, 16, 17, 18, 19, 20, 26, 27, 28, 29, 30],
            [31, 32, 33, 34, 35, 41, 42, 43, 44, 45, 51, 52, 53, 54, 55],
            [36, 37, 38, 39, 40, 46, 47, 48, 49, 50, 56, 57, 58, 59, 60]
        ];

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

        const sorted = delays.sort((a, b) => (b.delay / b.avgDelay) - (a.delay / a.avgDelay));
        const mostDelayed = sorted[0];
        
        if (mostDelayed.delay > mostDelayed.avgDelay) {
            return mostDelayed;
        }
        
        return null;
    }
};
