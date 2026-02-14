import { useState, useMemo } from 'react';
import { Draw } from '../../../types';

// Constants
const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);
const FRAME = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);
const MULT3 = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);

export interface FilterConfig {
    id: string;
    name: string;
    min: number;
    max: number;
    defaultMin: number;
    defaultMax: number;
    maxPossible: number;
    needsContext?: boolean;
}

export const FILTER_CONFIGS: FilterConfig[] = [
    { id: 'sum', name: 'Somatória', min: 21, max: 325, defaultMin: 135, defaultMax: 227, maxPossible: 345 },
    { id: 'odds', name: 'Ímpares', min: 0, max: 6, defaultMin: 2, defaultMax: 4, maxPossible: 6 },
    { id: 'primes', name: 'Primos', min: 0, max: 6, defaultMin: 1, defaultMax: 3, maxPossible: 6 },
    { id: 'fibonacci', name: 'Fibonacci', min: 0, max: 6, defaultMin: 0, defaultMax: 2, maxPossible: 6 },
    { id: 'mult3', name: 'Múlt. de 3', min: 0, max: 6, defaultMin: 1, defaultMax: 3, maxPossible: 6 },
    { id: 'frame', name: 'Moldura', min: 0, max: 6, defaultMin: 2, defaultMax: 4, maxPossible: 6 },
    { id: 'repeated', name: 'Repetidos', min: 0, max: 6, defaultMin: 0, defaultMax: 1, maxPossible: 6, needsContext: true },
    { id: 'zeros', name: 'Finais Zero', min: 0, max: 6, defaultMin: 0, defaultMax: 1, maxPossible: 6 },
    { id: 'sameEnding', name: 'Finais Iguais', min: 0, max: 3, defaultMin: 0, defaultMax: 2, maxPossible: 3 },
    { id: 'consecutive', name: 'Consecutivos', min: 0, max: 5, defaultMin: 0, defaultMax: 1, maxPossible: 5 },
    { id: 'insideOutside', name: 'Fora D10', min: 0, max: 6, defaultMin: 1, defaultMax: 3, maxPossible: 6, needsContext: true },
    { id: 'sameEnding3', name: 'Finais Triplos', min: 0, max: 2, defaultMin: 0, defaultMax: 0, maxPossible: 2 },
    { id: 'emptyLines', name: 'Linhas Vazias', min: 0, max: 5, defaultMin: 1, defaultMax: 3, maxPossible: 5 },
    { id: 'emptyCols', name: 'Colunas Vazias', min: 0, max: 9, defaultMin: 4, defaultMax: 6, maxPossible: 9 },
    { id: 'emptyQuads', name: 'Quad. Vazios', min: 0, max: 3, defaultMin: 0, defaultMax: 1, maxPossible: 3 },
];

export interface FilterState {
    enabled: boolean;
    min: number;
    max: number;
}

// Helper Functions (kept outside to separate pure logic)
function getFilterValue(filterId: string, draw: Draw, idx: number, allDraws: Draw[]): number {
    const game = draw.dezenas;
    switch (filterId) {
        case 'sum': return game.reduce((a, b) => a + b, 0);
        case 'odds': return game.filter(n => n % 2 !== 0).length;
        case 'primes': return game.filter(n => PRIMES.has(n)).length;
        case 'fibonacci': return game.filter(n => FIBONACCI.has(n)).length;
        case 'mult3': return game.filter(n => MULT3.has(n)).length;
        case 'frame': return game.filter(n => FRAME.has(n)).length;
        case 'repeated': {
            if (idx === 0) return 0;
            return game.filter(n => allDraws[idx - 1].dezenas.includes(n)).length;
        }
        case 'zeros': return game.filter(n => n % 10 === 0).length;
        case 'sameEnding': {
            const endings: Record<number, number> = {};
            game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            return Object.values(endings).filter(c => c >= 2).length;
        }
        case 'consecutive': {
            let count = 0;
            const sorted = [...game].sort((a, b) => a - b);
            for (let i = 0; i < sorted.length - 1; i++) if (sorted[i + 1] - sorted[i] === 1) count++;
            return count;
        }
        case 'insideOutside': {
            if (idx < 10) return 0;
            const last10 = allDraws.slice(idx - 10, idx);
            const numbersInLast10 = new Set<number>();
            last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));
            return game.filter(n => !numbersInLast10.has(n)).length;
        }
        case 'sameEnding3': {
            const endings: Record<number, number> = {};
            game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            return Object.values(endings).filter(c => c >= 3).length;
        }
        case 'emptyLines': {
            const rows = [0, 0, 0, 0, 0, 0];
            game.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
            return rows.filter(r => r === 0).length;
        }
        case 'emptyCols': {
            const cols = Array(10).fill(0);
            game.forEach(n => { cols[n % 10]++; });
            return cols.filter(c => c === 0).length;
        }
        case 'emptyQuads': {
            const getQuad = (n: number) => {
                const row = Math.floor((n - 1) / 10);
                const col = (n - 1) % 10;
                if (row < 3) return col < 5 ? 1 : 2;
                return col < 5 ? 3 : 4;
            };
            const quads = new Set(game.map(n => getQuad(n)));
            return 4 - quads.size;
        }
        default: return 0;
    }
}

function getDelay(filterId: string, value: number, draws: Draw[], upToIdx: number): number {
    for (let i = upToIdx - 1; i >= 0; i--) {
        if (getFilterValue(filterId, draws[i], i, draws) === value) {
            return upToIdx - i - 1;
        }
    }
    return upToIdx;
}

function getAvgInterval(filterId: string, value: number, draws: Draw[], upToIdx: number): number {
    const occurrences: number[] = [];
    for (let i = 0; i < upToIdx; i++) {
        if (getFilterValue(filterId, draws[i], i, draws) === value) {
            occurrences.push(i);
        }
    }
    if (occurrences.length < 2) return 50;
    let totalGap = 0;
    for (let i = 1; i < occurrences.length; i++) {
        totalGap += occurrences[i] - occurrences[i - 1];
    }
    return totalGap / (occurrences.length - 1);
}

export const useFilterSimulator = (draws: Draw[]) => {
    const [filters, setFilters] = useState<Record<string, FilterState>>(() => {
        const initial: Record<string, FilterState> = {};
        FILTER_CONFIGS.forEach(f => {
            initial[f.id] = { enabled: false, min: f.defaultMin, max: f.defaultMax };
        });
        return initial;
    });

    const [useDelayAlerts, setUseDelayAlerts] = useState(false);

    const toggleFilter = (id: string) => {
        setFilters(prev => ({ ...prev, [id]: { ...prev[id], enabled: !prev[id].enabled } }));
    };

    const updateRange = (id: string, field: 'min' | 'max', value: number) => {
        setFilters(prev => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
    };

    const resetFilters = () => {
        const reset: Record<string, FilterState> = {};
        FILTER_CONFIGS.forEach(f => {
            reset[f.id] = { enabled: false, min: f.defaultMin, max: f.defaultMax };
        });
        setFilters(reset);
        setUseDelayAlerts(false);
    };

    const results = useMemo(() => {
        const enabledFilters = FILTER_CONFIGS.filter(f => filters[f.id].enabled);

        if (enabledFilters.length === 0) {
            return {
                total: draws.length,
                passed: draws.length,
                pct: 100,
                passedWithAlerts: draws.length,
                pctWithAlerts: 100,
                steps: [],
                enabledCount: 0,
                alertsRecovered: 0,
            };
        }

        let strictPassed = 0;
        let withAlertsPassed = 0;

        const stepResults: { filter: string; passed: number; pct: number }[] = [];
        let passedIndices = draws.map((_, idx) => idx);

        // Analyze each draw
        for (let idx = 10; idx < draws.length; idx++) {
            let hasRare = false;
            let rareHasAlert = false;

            for (const config of enabledFilters) {
                const state = filters[config.id];
                const value = getFilterValue(config.id, draws[idx], idx, draws);

                if (value < state.min || value > state.max) {
                    hasRare = true;
                    // Check if this rare value was delayed
                    if (useDelayAlerts) {
                        const delay = getDelay(config.id, value, draws, idx);
                        const avg = getAvgInterval(config.id, value, draws, idx);
                        if (delay > avg) {
                            rareHasAlert = true;
                        }
                    }
                }
            }

            if (!hasRare) {
                strictPassed++;
                withAlertsPassed++;
            } else if (rareHasAlert) {
                withAlertsPassed++;
            }
        }

        // Refine by filter for stats
        enabledFilters.forEach(config => {
            const state = filters[config.id];
            passedIndices = passedIndices.filter(idx => {
                const value = getFilterValue(config.id, draws[idx], idx, draws);
                return value >= state.min && value <= state.max;
            });
            stepResults.push({
                filter: config.name,
                passed: passedIndices.length,
                pct: (passedIndices.length / draws.length) * 100,
            });
        });

        const analyzedCount = draws.length - 10;
        const alertsRecovered = withAlertsPassed - strictPassed;

        return {
            total: analyzedCount,
            passed: strictPassed,
            pct: (strictPassed / analyzedCount) * 100,
            passedWithAlerts: withAlertsPassed,
            pctWithAlerts: (withAlertsPassed / analyzedCount) * 100,
            steps: stepResults,
            enabledCount: enabledFilters.length,
            alertsRecovered,
        };
    }, [draws, filters, useDelayAlerts]);

    return {
        filters,
        toggleFilter,
        updateRange,
        resetFilters,
        useDelayAlerts,
        setUseDelayAlerts,
        results
    };
};
