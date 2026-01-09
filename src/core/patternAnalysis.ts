/**
 * Análise de TODOS os padrões baseada nos dados reais
 * Calcula a distribuição real de cada padrão para validar as faixas recomendadas
 */

import { PATTERN_CONFIGS } from './alerts';
import { Draw } from '../types';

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
    suggestion?: string;
}

export function analyzeAllPatterns(draws: Draw[]): PatternAnalysis[] {
    const results: PatternAnalysis[] = [];
    
    for (const [key, config] of Object.entries(PATTERN_CONFIGS)) {
        const distrib = config.getDistrib(draws);
        const total = Object.values(distrib).reduce((a, b) => a + b, 0);
        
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
                // Ordenar por valor numérico ou string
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
        
        const recPct = (recCount / total) * 100;
        const extraPct = (extraCount / total) * 100;
        const uncoveredPct = (uncoveredCount / total) * 100;
        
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
