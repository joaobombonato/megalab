/**
 * Utility para análise de distribuição de somas na Mega-Sena
 * Usado para determinar as faixas ideais de recomendação
 */

export interface SumAnalysis {
    totalDraws: number;
    minSum: number;
    maxSum: number;
    avgSum: number;
    medianSum: number;
    distribution: { range: string; count: number; pct: number }[];
    percentiles: { p: number; value: number }[];
    proposedRanges: {
        recommended: string[];
        extra: string[];
        coverage: { recPct: number; extraPct: number; totalPct: number };
    };
}

export function analyzeSumDistribution(draws: { dezenas: number[] }[]): SumAnalysis {
    // Calcular soma de cada sorteio
    const sums = draws.map(d => d.dezenas.reduce((a, b) => a + b, 0));
    const total = sums.length;
    
    // Estatísticas básicas
    const minSum = Math.min(...sums);
    const maxSum = Math.max(...sums);
    const avgSum = sums.reduce((a, b) => a + b, 0) / total;
    const sorted = [...sums].sort((a, b) => a - b);
    const medianSum = sorted[Math.floor(total / 2)];
    
    // Distribuição detalhada a cada 30 pontos (faixas atuais)
    const ranges = [
        { name: '< 90', min: 0, max: 89 },
        { name: '90-119', min: 90, max: 119 },
        { name: '120-149', min: 120, max: 149 },
        { name: '150-179', min: 150, max: 179 },
        { name: '180-209', min: 180, max: 209 },
        { name: '210-239', min: 210, max: 239 },
        { name: '240-269', min: 240, max: 269 },
        { name: '270-299', min: 270, max: 299 },
        { name: '>= 300', min: 300, max: 999 }
    ];
    
    const distribution = ranges.map(r => {
        const count = sums.filter(s => s >= r.min && s <= r.max).length;
        return { range: r.name, count, pct: (count / total) * 100 };
    }).filter(d => d.count > 0);
    
    // Percentis
    const percentilesP = [1, 5, 10, 25, 50, 75, 90, 95, 99];
    const percentiles = percentilesP.map(p => ({
        p,
        value: sorted[Math.floor((p / 100) * total)]
    }));
    
    // Proposta de faixas otimizadas baseada em percentis
    // P5 = ~5% abaixo, P95 = ~5% acima (extremos)
    // Entre P10 e P90 temos 80% dos sorteios
    const p5 = sorted[Math.floor(0.05 * total)];
    const p10 = sorted[Math.floor(0.10 * total)];
    const p25 = sorted[Math.floor(0.25 * total)];
    const p50 = sorted[Math.floor(0.50 * total)];
    const p75 = sorted[Math.floor(0.75 * total)];
    const p90 = sorted[Math.floor(0.90 * total)];
    const p95 = sorted[Math.floor(0.95 * total)];
    
    // Criar faixas que cobrem praticamente 100%
    // Raros baixos: minSum até P5
    // Recomendados: P5 até P95
    // Raros altos: P95 até maxSum
    
    // Vamos criar faixas equilibradas baseadas na distribuição real
    const recommended = [
        `${p10}-${p25 - 1}`,   // ~15% baixo
        `${p25}-${p50 - 1}`,   // 25% médio-baixo
        `${p50}-${p75 - 1}`,   // 25% médio-alto
        `${p75}-${p90 - 1}`    // ~15% alto
    ];
    
    const extra = [
        `${minSum}-${p10 - 1}`, // ~10% extremo baixo
        `${p90}-${maxSum}`      // ~10% extremo alto
    ];
    
    // Calcular cobertura
    const recCount = sums.filter(s => s >= p10 && s < p90).length;
    const extraLowCount = sums.filter(s => s >= minSum && s < p10).length;
    const extraHighCount = sums.filter(s => s >= p90 && s <= maxSum).length;
    
    return {
        totalDraws: total,
        minSum,
        maxSum,
        avgSum,
        medianSum,
        distribution,
        percentiles,
        proposedRanges: {
            recommended,
            extra,
            coverage: {
                recPct: (recCount / total) * 100,
                extraPct: ((extraLowCount + extraHighCount) / total) * 100,
                totalPct: 100
            }
        }
    };
}

// Função para gerar faixas otimizadas de forma automática
export function generateOptimalSumRanges(draws: { dezenas: number[] }[]): {
    recommended: string[];
    extra: string[];
    boundaries: number[];
} {
    const sums = draws.map(d => d.dezenas.reduce((a, b) => a + b, 0));
    const sorted = [...sums].sort((a, b) => a - b);
    const total = sums.length;
    
    // Percentis chave
    const minSum = sorted[0];
    const maxSum = sorted[total - 1];
    const p3 = sorted[Math.floor(0.03 * total)];
    const p12 = sorted[Math.floor(0.12 * total)];
    const p30 = sorted[Math.floor(0.30 * total)];
    const p50 = sorted[Math.floor(0.50 * total)];
    const p70 = sorted[Math.floor(0.70 * total)];
    const p88 = sorted[Math.floor(0.88 * total)];
    const p97 = sorted[Math.floor(0.97 * total)];
    
    // Arredondar para múltiplos de 5 para melhor legibilidade
    const round5 = (n: number) => Math.round(n / 5) * 5;
    
    return {
        recommended: [
            `${round5(p12)}-${round5(p30) - 1}`,
            `${round5(p30)}-${round5(p50) - 1}`,
            `${round5(p50)}-${round5(p70) - 1}`,
            `${round5(p70)}-${round5(p88) - 1}`
        ],
        extra: [
            `${minSum}-${round5(p12) - 1}`,
            `${round5(p88)}-${maxSum}`
        ],
        boundaries: [minSum, round5(p12), round5(p30), round5(p50), round5(p70), round5(p88), maxSum]
    };
}
