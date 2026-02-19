/**
 * Análise de TODOS os padrões baseada nos dados reais
 * Calcula a distribuição real de cada padrão para validar as faixas recomendadas
 */

import { PATTERN_CONFIGS } from '../alerts/constants';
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
    sum: 325,          // 345 (max) - 21 (min) + 1
    odds: 7,           // 0 to 6
    primes: 7,         // 0 to 6
    fibonacci: 7,      // 0 to 6
    mult3: 7,          // 0 to 6
    frame: 7,          // 0 to 6
    repeated: 7,       // 0 to 6
    zeros: 7,          // 0 to 6
    sameEnding: 4,     // 0 a 3 pares de finais (0,1,2,3)
    consecutive: 6,    // 0 a 5 pares consecutivos (0,1,2,3,4,5)
    insideOutside: 7,  // 0 to 6
    sameEnding3: 3,    // 0, 1 ou 2 trios de finais (0,1,2)
    emptyLines: 6,     // 0 a 5 linhas vazias (total 6 estados)
    emptyCols: 6,      // 4 a 9 colunas vazias (total 6 estados)
    emptyQuads: 4,     // 0 a 3 quadrantes vazios (total 4 estados)
};

export function analyzeAllPatterns(draws: Draw[]): PatternAnalysis[] {
    const results: PatternAnalysis[] = [];
    
    for (const [key, config] of Object.entries(PATTERN_CONFIGS)) {
        const distrib: Record<string, number> = (config as any).getDistrib(draws);
        const total = Object.values(distrib).reduce((a, b: number) => a + b, 0);
        
        if (total === 0) continue;
        
        // Converter distribuição para array ordenado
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
        
        // Calcular cobertura dos recomendados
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
        
        const recPct = total > 0 ? (recCount / total) * 100 : 0;
        const extraPct = total > 0 ? (extraCount / total) * 100 : 0;
        const uncoveredPct = total > 0 ? (uncoveredCount / total) * 100 : 0;
        
        // --- Cálculo de Saturação (Estilo Aba Distribuição) ---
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

        // Gerar lista de valores não cobertos (excedente)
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

// Função para obter percentuais ideais para a Rede Neural
export function getPatternThresholds(draws: Draw[]): Record<string, {
    minRecommended: number | string;
    maxRecommended: number | string;
    coveragePct: number;
}> {
    const analysis = analyzeAllPatterns(draws);
    const thresholds: Record<string, { minRecommended: number | string; maxRecommended: number | string; coveragePct: number }> = {};
    
    for (const pa of analysis) {
        const recValues = pa.recommended.map(v => typeof v === 'number' ? v : v);
        thresholds[pa.pattern] = {
            minRecommended: recValues[0],
            maxRecommended: recValues[recValues.length - 1],
            coveragePct: pa.coverage.recPct
        };
    }
    
    return thresholds;
}
