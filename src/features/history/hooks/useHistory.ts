import { useState, useMemo } from 'react';
import { Draw } from '../../../types';
import { StatsEngine } from '../../../core/stats/index';
import { CyclesEngine } from '../../../core/cycles/index';
import { AlertsEngine } from '../../../core/alerts/index';
import { ClusterEngine } from '../../../core/clusters/index';
import { ZonesEngine } from '../../../core/zones/index';
import { DistributionEngine } from '../../../core/distribution/index';
import { getMedal } from '../../../utils/medals';

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55];
const MULT3 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60];
const FRAME = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60];

export const useHistory = (draws: Draw[], analysis: any) => {
    const [limit, setLimit] = useState(10);
    const [filterExpanded, setFilterExpanded] = useState(false);

    const results = useMemo(() => {
        let base = [...draws].reverse();
        if (limit !== 0) base = base.slice(0, limit);
        return base;
    }, [draws, limit]);

    const closedContests = useMemo(() => {
        return new Set(CyclesEngine.findClosedCycles(draws).map((c: any) => c.contest));
    }, [draws]);

    const rankingsCache = useMemo(() => {
        const zonePatterns = ZonesEngine.analyzeZonePatterns(draws);
        const rowRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getRowGabarito);
        const colRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getColumnGabarito);
        const quadRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getQuadrantGabarito);

        const calculateTierMap = (ranking: any[], keyField = 'name') => {
            const map = new Map<string, { tier: string; pct: number }>();
            if (!ranking || ranking.length === 0) return map;

            let cumPct = 0;
            ranking.forEach((r: any) => {
                const pct = keyField === 'pattern' ? (r.count / draws.length) * 100 : parseFloat(r.freq);
                cumPct += pct;
                const tier = cumPct <= 40 ? 'Ouro' : cumPct <= 70 ? 'Prata' : cumPct <= 90 ? 'Bronze' : cumPct <= 98 ? 'Raro' : 'Raríssimo';
                map.set(r[keyField], { tier, pct: cumPct });
            });
            return map;
        };

        return {
            zones: calculateTierMap([...zonePatterns].sort((a, b) => b.count - a.count), 'pattern'),
            rows: calculateTierMap(rowRanking),
            cols: calculateTierMap(colRanking),
            quads: calculateTierMap(quadRanking),
        };
    }, [draws]);

    const retroactiveStatus = useMemo(() => {
        if (limit === 0 || limit > 100) return {};

        const statusMap: Record<number, {
            stats: Record<string, { confirmed: boolean, rare: boolean, rarissimo: boolean, pct: string, medal: string | null }>,
            messages: string[],
            templateConfirmed: boolean
        }> = {};

        results.forEach((r) => {
            const actualIdx = draws.findIndex(d => d.concurso === r.concurso);
            if (actualIdx < 50) return;

            const pastDraws = draws.slice(0, actualIdx);
            const currentNumbers = r.dezenas;

            const pastPatternData = AlertsEngine.calculatePatternData(pastDraws);
            const stats: Record<string, { confirmed: boolean, rare: boolean, rarissimo: boolean, pct: string, medal: string | null }> = {};

            const check = (key: string, val: number | string) => {
                const data = pastPatternData[key];
                if (!data) return;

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
                const total = pastDraws.length;
                const pctRaw = (count / total);
                const pct = (pctRaw * 100).toFixed(1);

                const valToCheck = key === 'sum' ? normVal : val;
                const inRecommended = data.recommended.includes(valToCheck);
                const inExtra = data.extra.includes(valToCheck);

                const isRare = inExtra && !inRecommended;
                const isRarissimo = !inRecommended && !inExtra;

                const delayedItems = [...data.recommended, ...data.extra].filter(v => {
                    const d = data.delays[v];
                    const a = parseFloat(data.avgIntervals[v]);
                    return !isNaN(a) && d > a;
                });

                const isConfirmed = delayedItems.includes(normVal);
                
                let medal: string | null = null;
                if (analysis) {
                    const queryVal = key === 'sum' ? Number(val) : val;
                    medal = getMedal(key, queryVal, analysis);
                }

                stats[key] = { confirmed: isConfirmed, rare: isRare, rarissimo: isRarissimo, pct, medal };
            };

            const sum = r.dezenas.reduce((a, b) => a + b, 0);
            const odds = r.dezenas.filter(n => n % 2 !== 0).length;
            const primes = r.dezenas.filter(n => PRIMES.includes(n)).length;
            const fib = r.dezenas.filter(n => FIBONACCI.includes(n)).length;
            const mult3 = r.dezenas.filter(n => MULT3.includes(n)).length;
            const frame = r.dezenas.filter(n => FRAME.includes(n)).length;

            const prevResult = pastDraws[pastDraws.length - 1];
            const prevNumbers = prevResult ? prevResult.dezenas : [];
            const repeated = r.dezenas.filter(n => prevNumbers.includes(n)).length;

            const zeros = r.dezenas.filter(n => n % 10 === 0).length;
            const endings: Record<number, number> = {};
            r.dezenas.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            const sameEnd = Object.values(endings).filter(c => c >= 2).length;

            let consec = 0;
            for (let i = 1; i < r.dezenas.length; i++) {
                if (r.dezenas[i] - r.dezenas[i - 1] === 1) consec++;
            }

            let insideOutsideVal = 0;
            if (actualIdx >= 10) {
                const last10 = draws.slice(actualIdx - 10, actualIdx);
                const numbersInLast10 = new Set<number>();
                last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));
                insideOutsideVal = r.dezenas.filter(n => !numbersInLast10.has(n)).length;
            }

            check('sum', sum);
            check('odds', odds);
            check('primes', primes);
            check('fibonacci', fib);
            check('mult3', mult3);
            check('frame', frame);
            check('repeated', repeated);
            check('zeros', zeros);
            check('sameEnding', sameEnd);
            check('consecutive', consec);
            check('insideOutside', insideOutsideVal);

            const usedLinesRetro = new Set(r.dezenas.map(n => Math.floor((n - 1) / 10)));
            const emptyLinesRetro = 6 - usedLinesRetro.size;

            const usedColsRetro = new Set(r.dezenas.map(n => n % 10));
            const emptyColsRetro = 10 - usedColsRetro.size;

            const getQuadRetro = (n: number) => {
                const rowQ = Math.floor((n - 1) / 10);
                const colQ = (n - 1) % 10;
                if (rowQ < 3 && colQ < 5) return 0;
                if (rowQ < 3 && colQ >= 5) return 1;
                if (rowQ >= 3 && colQ < 5) return 2;
                return 3;
            };
            const usedQuadsRetro = new Set(r.dezenas.map(n => getQuadRetro(n)));
            const emptyQuadsRetro = 4 - usedQuadsRetro.size;

            check('emptyLines', emptyLinesRetro);
            check('emptyCols', emptyColsRetro);
            check('emptyQuads', emptyQuadsRetro);

            const messages: string[] = [];
            const pastAtomic = StatsEngine.analyzeAtomicPatterns(pastDraws);
            const delayedAtomic = pastAtomic.filter((s: any) => s.currentDelay > s.avgInterval && s.frequency < 20);
            delayedAtomic.forEach((stat: any) => {
                const [qtd, delay] = stat.key.split('_de_').map(Number);
                const targetDrawIndex = (pastDraws.length) - delay;
                if (targetDrawIndex >= 0) {
                    const targetDraw = pastDraws[targetDrawIndex];
                    const hits = currentNumbers.filter(n => targetDraw.dezenas.includes(n)).length;
                    if (hits === qtd) {
                        messages.push(`🎯 Padrão Simples: ${qtd} nºs de ${delay} atrás (Estava atrasado)`);
                    }
                }
            });

            const pastClusters = ClusterEngine.analyzeAllClusters(pastDraws);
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
                            messages.push(`🎯 ${typeName}: ${numStr} (Estava atrasado)`);
                        }
                    }
                });
            }

            if (pastClusters) {
                checkClusterType(pastClusters.individuals || [], "Dezena");
                checkClusterType(pastClusters.pairs || [], "Dupla");
                checkClusterType(pastClusters.trios || [], "Trinca");
                checkClusterType((pastClusters.quadras || []).filter((q: any) => q.count >= 2), "Quadra");
                checkClusterType(pastClusters.specificRepeats || [], "Repetição", 50, (nums) => nums.every(n => prevNumbers.includes(n)));
            }

            let templateConfirmed = false;
            const pastRecurrence = StatsEngine.calculateRecurrenceStats(pastDraws);
            const pastTemplates = pastRecurrence.templates;
            const templateAlerts = pastTemplates.filter((t: any) =>
                t.count >= 3 &&
                t.currentDelay > t.expectedInterval &&
                t.avgRealSpacing > 0 &&
                t.currentDelay > t.avgRealSpacing &&
                t.confidence >= 40
            );

            const currentDelayPattern = currentNumbers.map(n => {
                for (let i = pastDraws.length - 1; i >= Math.max(0, pastDraws.length - 10); i--) {
                    if (pastDraws[i].dezenas.includes(n)) return pastDraws.length - 1 - i + 1;
                }
                return 0;
            });
            const currentTemplateName = StatsEngine.identifyTemplate(currentDelayPattern);
            const matchedTemplate = templateAlerts.find((t: any) => t.name === currentTemplateName);

            if (matchedTemplate) {
                templateConfirmed = true;
                messages.push(`🎯 Template: "${currentTemplateName}" (Confirmado)`);
            }

            statusMap[r.concurso] = { stats, messages, templateConfirmed };
        });

        return statusMap;
    }, [results, limit, draws, analysis]);

    return {
        state: {
            limit,
            setLimit,
            filterExpanded,
            setFilterExpanded,
        },
        data: {
            results,
            closedContests,
            rankingsCache,
            retroactiveStatus,
            CONSTANTS: {
                PRIMES,
                FIBONACCI,
                MULT3,
                FRAME
            }
        }
    };
};
