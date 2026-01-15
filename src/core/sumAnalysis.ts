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
  // =============== MÉTRICAS AVANÇADAS ===============
  stdDev: number; // Desvio padrão
  variance: number; // Variância
  iqr: number; // Intervalo interquartil (Q3-Q1)
  mode: number; // Moda (soma mais frequente)
  skewness: number; // Assimetria (-: tendência baixa, +: tendência alta)
  confidenceInterval: {
    // Intervalo de confiança 95%
    lower: number;
    upper: number;
  };
  recentTrend: {
    // Tendência últimos 50 sorteios
    avgRecent: number;
    avgHistorical: number;
    direction: "up" | "down" | "stable";
    delta: number;
  };
  // ==================================================
  distribution: { range: string; count: number; pct: number }[];
  percentiles: { p: number; value: number }[];
  proposedRanges: {
    recommended: string[];
    extra: string[];
    coverage: { recPct: number; extraPct: number; totalPct: number };
  };
}

export function analyzeSumDistribution(
  draws: { dezenas: number[] }[]
): SumAnalysis {
  // Calcular soma de cada sorteio
  const sums = draws.map((d) => d.dezenas.reduce((a, b) => a + b, 0));
  const total = sums.length;

  // Estatísticas básicas
  const minSum = Math.min(...sums);
  const maxSum = Math.max(...sums);
  const avgSum = sums.reduce((a, b) => a + b, 0) / total;
  const sorted = [...sums].sort((a, b) => a - b);
  const medianSum = sorted[Math.floor(total / 2)];

  // Distribuição OTIMIZADA (75.1% REC + 24.9% RARO)
  const ranges = [
    { name: "66-134", min: 66, max: 134, type: 'RARO' },
    { name: "135-162", min: 135, max: 162, type: 'REC' },
    { name: "163-182", min: 163, max: 182, type: 'REC' },
    { name: "183-202", min: 183, max: 202, type: 'REC' },
    { name: "203-227", min: 203, max: 227, type: 'REC' },
    { name: "228-331", min: 228, max: 331, type: 'RARO' },
  ];

  const distribution = ranges
    .map((r) => {
      const count = sums.filter((s) => s >= r.min && s <= r.max).length;
      return { range: r.name, count, pct: (count / total) * 100 };
    })
    .filter((d) => d.count > 0);

  // Percentis
  const percentilesP = [1, 5, 10, 25, 50, 75, 90, 95, 99];
  const percentiles = percentilesP.map((p) => ({
    p,
    value: sorted[Math.floor((p / 100) * total)],
  }));

  // Percentis principais para as faixas
  const p10 = sorted[Math.floor(0.1 * total)];
  const p25 = sorted[Math.floor(0.25 * total)];
  const p50 = sorted[Math.floor(0.5 * total)];
  const p75 = sorted[Math.floor(0.75 * total)];
  const p90 = sorted[Math.floor(0.9 * total)];

  // ESTRUTURA OTIMIZADA (75.1% REC + 24.9% RARO)
  // Recomendados: 135-227, Raros: 66-134 e 228-331
  const recommended = ['135-162', '163-182', '183-202', '203-227'];
  const extra = ['66-134', '228-331'];

  // Calcular cobertura com faixas OTIMIZADAS
  const recCount = sums.filter((s) => s >= 135 && s <= 227).length;
  const extraLowCount = sums.filter((s) => s >= minSum && s < 135).length;
  const extraHighCount = sums.filter((s) => s > 227 && s <= maxSum).length;

  // =============== CÁLCULOS AVANÇADOS ===============
  
  // Variância e Desvio Padrão
  const variance = sums.reduce((acc, s) => acc + Math.pow(s - avgSum, 2), 0) / total;
  const stdDev = Math.sqrt(variance);
  
  // IQR (Intervalo Interquartil)
  const iqr = p75 - p25;
  
  // Moda (soma mais frequente)
  const freqMap: Record<number, number> = {};
  sums.forEach(s => { freqMap[s] = (freqMap[s] || 0) + 1; });
  const mode = Number(Object.entries(freqMap).sort((a, b) => b[1] - a[1])[0][0]);
  
  // Assimetria (Skewness) - Método de Fisher-Pearson
  const skewness = sums.reduce((acc, s) => acc + Math.pow((s - avgSum) / stdDev, 3), 0) / total;
  
  // Intervalo de Confiança 95% (usando z = 1.96)
  const marginOfError = 1.96 * (stdDev / Math.sqrt(total));
  const confidenceInterval = {
    lower: Math.round(avgSum - marginOfError),
    upper: Math.round(avgSum + marginOfError)
  };
  
  // Tendência Recente (últimos 50 sorteios vs histórico)
  const recentWindow = 50;
  const recentSums = sums.slice(-recentWindow);
  const avgRecent = recentSums.reduce((a, b) => a + b, 0) / recentSums.length;
  const avgHistorical = avgSum;
  const delta = avgRecent - avgHistorical;
  const threshold = stdDev * 0.15; // 15% do desvio padrão como margem
  let direction: 'up' | 'down' | 'stable' = 'stable';
  if (delta > threshold) direction = 'up';
  else if (delta < -threshold) direction = 'down';
  
  const recentTrend = { avgRecent, avgHistorical, direction, delta };
  // ==================================================

  return {
    totalDraws: total,
    minSum,
    maxSum,
    avgSum,
    medianSum,
    // Métricas avançadas
    stdDev,
    variance,
    iqr,
    mode,
    skewness,
    confidenceInterval,
    recentTrend,
    // Distribuição e percentis
    distribution,
    percentiles,
    proposedRanges: {
      recommended,
      extra,
      coverage: {
        recPct: (recCount / total) * 100,
        extraPct: ((extraLowCount + extraHighCount) / total) * 100,
        totalPct: 100,
      },
    },
  };
}

// Função para gerar faixas otimizadas de forma automática
export function generateOptimalSumRanges(draws: { dezenas: number[] }[]): {
  recommended: string[];
  extra: string[];
  boundaries: number[];
} {
  const sums = draws.map((d) => d.dezenas.reduce((a, b) => a + b, 0));
  const sorted = [...sums].sort((a, b) => a - b);
  const total = sums.length;

  // Percentis para distribuição
  const minSum = sorted[0];
  const maxSum = sorted[total - 1];
  const p12 = sorted[Math.floor(0.12 * total)];
  const p30 = sorted[Math.floor(0.3 * total)];
  const p50 = sorted[Math.floor(0.5 * total)];
  const p70 = sorted[Math.floor(0.7 * total)];
  const p88 = sorted[Math.floor(0.88 * total)];

  // Arredondar para múltiplos de 5 para melhor legibilidade
  const round5 = (n: number) => Math.round(n / 5) * 5;

  return {
    recommended: [
      `${round5(p12)}-${round5(p30) - 1}`,
      `${round5(p30)}-${round5(p50) - 1}`,
      `${round5(p50)}-${round5(p70) - 1}`,
      `${round5(p70)}-${round5(p88) - 1}`,
    ],
    extra: [`${minSum}-${round5(p12) - 1}`, `${round5(p88)}-${maxSum}`],
    boundaries: [
      minSum,
      round5(p12),
      round5(p30),
      round5(p50),
      round5(p70),
      round5(p88),
      maxSum,
    ],
  };
}
