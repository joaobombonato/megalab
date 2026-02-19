import { useMemo } from 'react';
import { Draw } from '../../../types';
import { StatsEngine } from '../../../core/stats/index';
import { AlertsEngine, PATTERN_CONFIGS } from '../../../core/alerts/index';
import { DistributionEngine } from '../../../core/distribution/index';
import { ZonesEngine } from '../../../core/zones/index';
import { CyclesEngine } from '../../../core/cycles/index';
import { ClusterEngine } from '../../../core/clusters/index';
import { getMedal } from '../../../utils/medals';

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55];
const MULT3 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60];
const FRAME = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60];

export const useOverview = (draws: Draw[], analysis: any) => {
    const lastDraw = draws[draws.length - 1];
    const previousDraw = draws[draws.length - 2];

    // 1. Basic Overview Stats (Quick Stats)
    const overviewStats = useMemo(() => {
        if (draws.length === 0) return null;

        const freq = StatsEngine.calculateFrequencies(draws);
        const sortedFreq = Object.entries(freq).sort((a, b) => b[1] - a[1]);

        const delays: Record<number, number> = {};
        const lastAppearance: Record<number, number> = {};
        for (let i = 1; i <= 60; i++) lastAppearance[i] = 0;
        draws.forEach((r, idx) => r.dezenas.forEach(n => lastAppearance[n] = idx + 1));
        for (let i = 1; i <= 60; i++) delays[i] = draws.length - lastAppearance[i];
        const sortedDelays = Object.entries(delays).sort((a, b) => b[1] - a[1]);

        return {
            mostDrawn: sortedFreq[0],
            leastDrawn: sortedFreq[59],
            mostDelayed: sortedDelays[0]
        };
    }, [draws]);

    // 2. Retroactive Alert Verification
    const { confirmedMessages, confirmedPatternKeys } = useMemo(() => {
        if (draws.length < 50) return { confirmedMessages: [], confirmedPatternKeys: new Set<string>() };

        // Simulate "Past" (N-1)
        const pastDraws = draws.slice(0, -1);

        // -- Past Patterns & Cycles
        const pastPatternData = AlertsEngine.calculatePatternData(pastDraws);
        const cycleStartIdx = CyclesEngine.getCycleStartIdx(pastDraws);
        const closedCycles = CyclesEngine.findClosedCycles(pastDraws);
        const cycleStats = CyclesEngine.calculateCycleStats(closedCycles);
        const missingInCycle = CyclesEngine.getMissingInCycle(pastDraws);
        const cycleFailuresFn = () => closedCycles;
        const zoneFailures = DistributionEngine.calculateZoneFailures(pastDraws, cycleStartIdx, cycleFailuresFn);
        const pastAlerts = AlertsEngine.consolidateAlerts(pastDraws, pastPatternData, zoneFailures, cycleStats, missingInCycle);

        // -- Past Atomic Patterns
        const pastAtomic = StatsEngine.analyzeAtomicPatterns(pastDraws);

        // -- Past Clusters
        const pastClusters = ClusterEngine.analyzeAllClusters(pastDraws);

        // -- Past Templates
        const pastRecurrence = StatsEngine.calculateRecurrenceStats(pastDraws);
        const pastTemplates = pastRecurrence.templates;

        // Check Verification
        const messages: string[] = [];
        const confirmedKeys = new Set<string>();
        const currentNumbers = lastDraw.dezenas;

        // --- CHECK PATTERN ALERTS ---
        pastAlerts.forEach(alert => {
            if (alert.type === 'pattern') {
                const configEntry = Object.entries(PATTERN_CONFIGS).find(([_, c]) => c.name === alert.category);
                if (configEntry) {
                    const [key, config] = configEntry;
                    const actualVal = config.getValue(lastDraw, draws.length - 1, draws);
                    const pastData = pastPatternData[key];
                    if (pastData) {
                        const delayedItems = [...pastData.recommended, ...pastData.extra].filter(v => {
                            const d = pastData.delays[v];
                            const a = parseFloat(pastData.avgIntervals[v]);
                            return !isNaN(a) && d > a;
                        });
                        if (delayedItems.includes(actualVal)) {
                            // Map to card keys
                            if (key === 'odds') confirmedKeys.add('odds');
                            else if (key === 'sameEnding') confirmedKeys.add('sameEnding');
                            else confirmedKeys.add(key);
                        }
                    }
                }
            }
            else if (alert.type === 'cycle') {
                const cameMissing = currentNumbers.filter(n => missingInCycle.includes(n));
                if (cameMissing.length > 0) {
                    messages.push(`🎯 Ciclo: Vieram ${cameMissing.length} números do ciclo (${cameMissing.join(', ')})`);
                }
            }
        });

        // --- CHECK ATOMIC ALERTS (Complex Patterns) ---
        const delayedAtomic = pastAtomic.filter((s: any) => s.currentDelay > s.avgInterval && s.frequency < 20);
        delayedAtomic.forEach((stat: any) => {
            const [qtd, delay] = stat.key.split('_de_').map(Number);
            const targetDrawIndex = (draws.length - 1) - delay;
            if (targetDrawIndex >= 0) {
                const targetDraw = draws[targetDrawIndex];
                const hits = currentNumbers.filter(n => targetDraw.dezenas.includes(n)).length;
                if (hits === qtd) {
                    messages.push(`🎯 Padrão Simples: ${qtd} nºs de ${delay} atrás (Estava atrasado)`);
                }
            }
        });

        // --- CHECK CLUSTER ALERTS (Complex Patterns) ---
        const checkClusterType = (list: any[], typeName: string, minConfidence = 50, extraVal?: (nums: number[]) => boolean) => {
            const avgCount = list.length > 0 ? list.reduce((a, b) => a + b.count, 0) / list.length : 0;
            const highPressure = list.filter((item: any) =>
                item.count > avgCount &&
                item.currentDelay > item.avgExpected &&
                item.avgRealSpacing > 0 &&
                item.currentDelay > item.avgRealSpacing &&
                item.confidence >= minConfidence
            );

            highPressure.forEach((item: any) => {
                let nums: number[] = [];
                if (typeof item.key === 'string') {
                    if (item.key.includes('-')) {
                        nums = item.key.split('-').map(Number);
                    } else if (!isNaN(Number(item.key))) {
                        nums = [Number(item.key)];
                    }
                }

                if (nums.length > 0) {
                    const allIn = nums.every((n: number) => currentNumbers.includes(n));
                    const extraOk = extraVal ? extraVal(nums) : true;

                    if (allIn && extraOk) {
                        const numStr = nums.join(', ');
                        messages.push(`🎯 ${typeName}: ${numStr} (Estava atrasado & forte)`);
                    }
                }
            });
        }

        if (pastClusters) {
            checkClusterType(pastClusters.individuals || [], "Dezena");
            checkClusterType(pastClusters.pairs || [], "Dupla");
            checkClusterType(pastClusters.trios || [], "Trinca");
            checkClusterType((pastClusters.quadras || []).filter((q: any) => q.count >= 2), "Quadra");
            checkClusterType(pastClusters.specificRepeats || [], "Repetição", 50, (nums) => nums.every(n => previousDraw.dezenas.includes(n)));
            checkClusterType((pastClusters.seq2 || []).filter((s: any) => s.count >= 15), "Seq. D2");
            checkClusterType(pastClusters.seq3 || [], "Seq. D3");
        }

        // --- CHECK TEMPLATE ALERTS (Complex Patterns) ---
        const templateAlerts = pastTemplates
            .filter((t: any) =>
                t.count >= 3 &&
                t.currentDelay > t.expectedInterval &&
                t.avgRealSpacing > 0 &&
                t.currentDelay > t.avgRealSpacing &&
                t.confidence >= 40
            );

        const currentDelayPattern = currentNumbers.map(n => {
            const pDraws = pastDraws;
            for (let i = pDraws.length - 1; i >= Math.max(0, pDraws.length - 10); i--) {
                if (pDraws[i].dezenas.includes(n)) return pDraws.length - 1 - i + 1;
            }
            return 0;
        });
        const currentTemplateName = StatsEngine.identifyTemplate(currentDelayPattern);

        const matchedTemplate = templateAlerts.find((t: any) => t.name === currentTemplateName);
        if (matchedTemplate) {
            messages.push(`🎯 Template: "${currentTemplateName}" (Estava atrasado)`);
        }

        return { confirmedMessages: messages, confirmedPatternKeys: confirmedKeys };
    }, [draws, lastDraw]);

    // 3. Last Draw Statistics
    const lastGameStats = useMemo(() => {
        if (!lastDraw || !previousDraw || !analysis) return null;

        const nums = [...lastDraw.dezenas].sort((a, b) => a - b);
        const last10 = draws.slice(-11, -1);
        const numbersInLast10 = new Set<number>();
        last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));

        // Basic Stats
        const sum = nums.reduce((a, b) => a + b, 0);
        const pares = nums.filter(n => n % 2 === 0).length;
        const impares = 6 - pares;
        const primes = nums.filter(n => PRIMES.includes(n)).length;
        const fib = nums.filter(n => FIBONACCI.includes(n)).length;
        const mult3 = nums.filter(n => MULT3.includes(n)).length;
        const frame = nums.filter(n => FRAME.includes(n)).length;
        const repeated = nums.filter(n => previousDraw.dezenas.includes(n)).length;
        const inside = nums.filter(n => numbersInLast10.has(n)).length;
        const outside = 6 - inside;
        const zeros = nums.filter(n => n % 10 === 0).length;
        const endings: Record<number, number> = {};
        nums.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
        const sameEnd = Object.values(endings).filter(c => c >= 2).length;
        let consec = 0;
        for (let i = 1; i < nums.length; i++) {
            if (nums[i] - nums[i - 1] === 1) consec++;
        }

        // Linhas Vazias
        const usedLines = new Set(nums.map(n => Math.floor((n - 1) / 10)));
        const emptyLines = 6 - usedLines.size;

        // Colunas Vazias
        const usedCols = new Set(nums.map(n => n % 10));
        const emptyCols = 10 - usedCols.size;

        // Quadrantes Vazios
        const getQuadrant = (n: number) => {
            const rowQ = Math.floor((n - 1) / 10);
            const colQ = (n - 1) % 10;
            if (rowQ < 3 && colQ < 5) return 0;
            if (rowQ < 3 && colQ >= 5) return 1;
            if (rowQ >= 3 && colQ < 5) return 2;
            return 3;
        };
        const usedQuads = new Set(nums.map(n => getQuadrant(n)));
        const emptyQuads = 4 - usedQuads.size;

        const zoneCountsArr = Array(7).fill(0);
        nums.forEach(n => {
            if (n >= 1 && n <= 9) zoneCountsArr[0]++;
            else if (n >= 10 && n <= 19) zoneCountsArr[1]++;
            else if (n >= 20 && n <= 29) zoneCountsArr[2]++;
            else if (n >= 30 && n <= 39) zoneCountsArr[3]++;
            else if (n >= 40 && n <= 49) zoneCountsArr[4]++;
            else if (n >= 50 && n <= 59) zoneCountsArr[5]++;
            else if (n === 60) zoneCountsArr[6]++;
        });

        // Template Name Identification
        const delayPattern = nums.map(n => {
            const prevDraws = draws.slice(0, -1);
            for (let i = prevDraws.length - 1; i >= Math.max(0, prevDraws.length - 10); i--) {
                if (prevDraws[i].dezenas.includes(n)) return prevDraws.length - 1 - i + 1;
            }
            return 0;
        });
        const templateName = StatsEngine.identifyTemplate(delayPattern);

        // Helpers for Analysis Lookup
        const getAnalysis = (key: string, val: number | string) => {
            if (!analysis.patternData || !analysis.patternData[key]) return { pct: '0.0', alert: false, confirmed: false, medal: null };
            const data = analysis.patternData[key];

            let normVal = val;
            if (key === 'sum') {
                const s = Number(val);
                if (s < 135) normVal = '66-134';
                else if (s < 163) normVal = '135-162';
                else if (s < 183) normVal = '163-182';
                else if (s < 203) normVal = '183-202';
                else if (s < 228) normVal = '203-227';
                else normVal = '228-331';
            }

            const count = data.distribution[String(normVal)] || 0;
            const total = draws.length;
            const pct = ((count / total) * 100).toFixed(1);

            const valToCheck = key === 'sum' ? normVal : val;
            const inRecommended = data.recommended && data.recommended.includes(valToCheck);
            const inExtra = data.extra && data.extra.includes(valToCheck);

            const isRare = inExtra && !inRecommended;
            const isRarissimo = !inRecommended && !inExtra;
            const isConfirmed = confirmedPatternKeys.has(key);

            const queryVal = key === 'sum' ? Number(val) : val;
            const medal = getMedal(key, queryVal, analysis);

            return { pct, alert: isRare, rarissimo: isRarissimo, confirmed: isConfirmed, medal };
        }

        const statsList = [
            { label: 'Soma', value: sum, ...getAnalysis('sum', sum) },
            { label: 'Pares', value: pares, pct: '-', alert: false, confirmed: false, medal: null },
            { label: 'Ímpares', value: impares, ...getAnalysis('odds', impares) },
            { label: 'Primos', value: primes, ...getAnalysis('primes', primes) },
            { label: 'Fibonacci', value: fib, ...getAnalysis('fibonacci', fib) },
            { label: 'Múlt. 3', value: mult3, ...getAnalysis('mult3', mult3) },
            { label: 'Moldura', value: frame, ...getAnalysis('frame', frame) },
            { label: 'Repetidos', value: repeated, ...getAnalysis('repeated', repeated) },
            { label: 'Finais Zero', value: zeros, ...getAnalysis('zeros', zeros) },
            { label: 'Finais Iguais', value: sameEnd, ...getAnalysis('sameEnding', sameEnd) },
            { label: 'Consecutivos', value: consec, ...getAnalysis('consecutive', consec) },
            { label: 'Dentro (d10)', value: inside, pct: '-', alert: false, confirmed: false, medal: null },
            { label: 'Fora (d10)', value: outside, ...getAnalysis('insideOutside', outside) },
            { label: 'Lin. Vazias', value: emptyLines, ...getAnalysis('emptyLines', emptyLines) },
            { label: 'Col. Vazias', value: emptyCols, ...getAnalysis('emptyCols', emptyCols) },
            { label: 'Quad. Vazios', value: emptyQuads, ...getAnalysis('emptyQuads', emptyQuads) },
        ];

        // Zonas / Linhas / Colunas / Quadrantes Calculations
        const zonePatterns = ZonesEngine.analyzeZonePatterns(draws);
        const currentZonePattern = zonePatterns.find((p: any) => {
            const pZones = p.pattern.split(', ');
            const currentZones: string[] = [];
            if (zoneCountsArr[0] > 0) currentZones.push('01-09');
            if (zoneCountsArr[1] > 0) currentZones.push('10-19');
            if (zoneCountsArr[2] > 0) currentZones.push('20-29');
            if (zoneCountsArr[3] > 0) currentZones.push('30-39');
            if (zoneCountsArr[4] > 0) currentZones.push('40-49');
            if (zoneCountsArr[5] > 0) currentZones.push('50-59');
            if (zoneCountsArr[6] > 0) currentZones.push('60');
            return pZones.join(', ') === currentZones.join(', ');
        });

        let zoneTier = 'Raro';
        let zoneAlert = false;
        if (zonePatterns && zonePatterns.length > 0) {
            const sorted = [...zonePatterns].sort((a: any, b: any) => b.count - a.count);
            let cumPct = 0;
            sorted.forEach((p: any) => {
                const pct = (p.count / draws.length) * 100;
                cumPct += pct;
                if (currentZonePattern && p.pattern === currentZonePattern.pattern) {
                    zoneTier = cumPct <= 40 ? 'Ouro' : cumPct <= 70 ? 'Prata' : cumPct <= 90 ? 'Bronze' : 'Raro';
                    const everyX = Math.round(draws.length / p.count);
                    zoneAlert = zoneTier === 'Ouro' && currentZonePattern.currentDelay > everyX;
                }
            });
        }

        const zonesFmt = zoneCountsArr.map((cnt, i) =>
            cnt > 0 ? `Z${i === 6 ? '60' : i + 1}-${cnt}` : null
        ).filter(Boolean).join(', ');

        const quadRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getQuadrantGabarito);
        const currentQuadPattern = DistributionEngine.getQuadrantGabarito(nums);
        let quadTier = 'Raro';
        let quadAlert = false;
        if (quadRanking && quadRanking.length > 0) {
            let cumPct = 0;
            quadRanking.forEach((r: any) => {
                const pct = parseFloat(r.freq);
                cumPct += pct;
                if (r.name === currentQuadPattern) {
                    quadTier = cumPct <= 40 ? 'Ouro' : cumPct <= 70 ? 'Prata' : cumPct <= 90 ? 'Bronze' : 'Raro';
                    const everyX = draws.length / r.count;
                    quadAlert = (quadTier === 'Ouro' || quadTier === 'Prata') && r.currentDelay > everyX;
                }
            });
        }
        const quadFmt = currentQuadPattern.split('-').map((cnt: string, i: number) => `Q${i + 1}-${cnt}`).join(', ');

        const currentRowPattern = DistributionEngine.getRowGabarito(nums);
        const rowRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getRowGabarito);
        let rowTier = 'Raro';
        if (rowRanking && rowRanking.length > 0) {
            let cumPct = 0;
            rowRanking.forEach((r: any) => {
                const pct = parseFloat(r.freq);
                cumPct += pct;
                if (r.name === currentRowPattern) {
                    rowTier = cumPct <= 40 ? 'Ouro' : cumPct <= 70 ? 'Prata' : cumPct <= 90 ? 'Bronze' : 'Raro';
                }
            });
        }
        const rowParts = currentRowPattern.includes('-') ? currentRowPattern.split('-') : currentRowPattern.split('');
        const rowFmt = rowParts.map((cnt: string, i: number) => `L${i + 1}-${cnt}`).join(', ');

        const currentColPattern = DistributionEngine.getColumnGabarito(nums);
        const colRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getColumnGabarito);
        let colTier = 'Raro';
        if (colRanking && colRanking.length > 0) {
            let cumPct = 0;
            colRanking.forEach((r: any) => {
                const pct = parseFloat(r.freq);
                cumPct += pct;
                if (r.name === currentColPattern) {
                    colTier = cumPct <= 40 ? 'Ouro' : cumPct <= 70 ? 'Prata' : cumPct <= 90 ? 'Bronze' : 'Raro';
                }
            });
        }
        const colFmt = currentColPattern.split('-').map((cnt: string, i: number) => `C${i + 1}-${cnt}`).join(', ');

        const detailedStats = [
            { label: 'Zonas', value: zonesFmt, tier: zoneTier, alert: zoneAlert, fullWidth: true },
            { label: 'Linhas', value: rowFmt, tier: rowTier, alert: false, fullWidth: true },
            { label: 'Colunas', value: colFmt, tier: colTier, alert: false, fullWidth: true },
            { label: 'Quadrantes', value: quadFmt, tier: quadTier, alert: quadAlert, fullWidth: true },
            { label: 'Template', value: templateName, fullWidth: true },
        ];

        return { nums, previousDezenas: previousDraw.dezenas, numbersInLast10, statsList, detailedStats };
    }, [draws, lastDraw, previousDraw, analysis, confirmedPatternKeys]);

    return {
        overviewStats,
        confirmedMessages,
        lastGameStats,
        lastDraw
    };
};
