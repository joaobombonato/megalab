import { PATTERN_CONFIGS } from '../alerts/index';
import { Draw } from '../../types';

export interface PatternAnalysis {
    pattern: string;
    name: string;
    distribution: { value: string | number; count: number; pct: number }[];
    recommended: (string | number)[];
    extra: (string | number)[];
    coverage: {
        recPct: number;
        extraPct: number;
        totalPct: number;
        uncoveredPct: number;
    };
    saturation: number;
    observed?: number;
    theoretical?: number;
    suggestion?: string;
}

const THEORETICAL_MAP: Record<string, number> = {
    sum: 325,
    odds: 7,
    primes: 7,
    fibonacci: 7,
    mult3: 7,
    frame: 7,
    repeated: 7,
    zeros: 7,
    sameEnding: 4,
    consecutive: 6,
    insideOutside: 7,
    sameEnding3: 3,
    emptyLines: 6,
    emptyCols: 6,
    emptyQuads: 4,
};

export function analyzeAllPatterns(draws: Draw[]): PatternAnalysis[] {
    const results: PatternAnalysis[] = [];
    
    for (const [key, config] of Object.entries(PATTERN_CONFIGS)) {
        const distrib = config.getDistrib(draws);
        const total = Object.values(distrib).reduce((a, b) => a + b, 0);
        
        if (total === 0) continue;
        
        const distribution = Object.entries(distrib)
            .map(([value, count]) => ({
                value: isNaN(Number(value)) ? value : Number(value),
                count: count as number,
                pct: ((count as number) / total) * 100
            }))
            .filter(d => d.count > 0)
            .sort((a, b) => {
                if (typeof a.value === 'number' && typeof b.value === 'number') {
                    return a.value - b.value;
                }
                return String(a.value).localeCompare(String(b.value));
            });
        
        const recValues = config.recommended.map(v => String(v));
        const extraValues = config.extra.map(v => String(v));
        const allConfigured = [...recValues, ...extraValues];
        
        let recCount = 0;
        let extraCount = 0;
        let uncoveredCount = 0;
        
        distribution.forEach(d => {
            const valStr = String(d.value);
            if (recValues.includes(valStr)) {
                recCount += d.count;
            } else if (extraValues.includes(valStr)) {
                extraCount += d.count;
            } else {
                uncoveredCount += d.count;
            }
        });
        
        const recPct = (recCount / total) * 100;
        const extraPct = (extraCount / total) * 100;
        const uncoveredPct = (uncoveredCount / total) * 100;
        
        let saturation = 0;
        let observed: number | undefined;
        const theoretical = THEORETICAL_MAP[key];
        
        if (theoretical) {
            observed = 0;
            if (key === 'sum') {
                const uniqueSums = new Set(draws.map(d => d.dezenas.reduce((a,b) => a+b, 0)));
                observed = uniqueSums.size;
            } else {
                observed = distribution.length;
            }
            saturation = (observed / theoretical) * 100;
        }

        let suggestion: string | undefined;
        if (uncoveredPct > 0) {
            const uncoveredValues = distribution
                .filter(d => !allConfigured.includes(String(d.value)))
                .map(d => `${d.value} (${d.pct.toFixed(2)}%)`);
            suggestion = uncoveredValues.join(', ');
        } else {
            suggestion = "Nenhum (100% coberto)";
        }
        
        results.push({
            pattern: key,
            name: config.name,
            distribution,
            recommended: config.recommended,
            extra: config.extra,
            coverage: {
                recPct,
                extraPct,
                totalPct: recPct + extraPct,
                uncoveredPct
            },
            saturation,
            observed,
            theoretical,
            suggestion
        });
    }
    
    return results;
}

export function getPatternThresholds(draws: Draw[]): Record<string, {
    minRecommended: number | string;
    maxRecommended: number | string;
    coveragePct: number;
}> {
    const analysis = analyzeAllPatterns(draws);
    const thresholds: Record<string, { minRecommended: number | string; maxRecommended: number | string; coveragePct: number }> = {};
    
    for (const pa of analysis) {
        const recValues = pa.recommended.map(v => v);
        thresholds[pa.pattern] = {
            minRecommended: recValues[0],
            maxRecommended: recValues[recValues.length - 1],
            coveragePct: pa.coverage.recPct
        };
    }
    
    return thresholds;
}
