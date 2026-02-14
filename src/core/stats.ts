import { Draw, StatSummary } from "../types";
import * as math from "mathjs";

function isPrime(num: number): boolean {
  for (let i = 2, s = Math.sqrt(num); i <= s; i++)
    if (num % i === 0) return false;
  return num > 1;
}

const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55];

export const StatsEngine = {
  // Basic summation and parity stats
  analyzeDraw(numbers: number[]) {
    return {
      sum: numbers.reduce((a, b) => a + b, 0),
      evens: numbers.filter((n) => n % 2 === 0).length,
      odds: numbers.filter((n) => n % 2 !== 0).length,
      primes: numbers.filter(isPrime).length,
      fibonacci: numbers.filter((n) => FIBONACCI.includes(n)).length,
    };
  },

  // Advanced Sum Analysis (Quartiles, StdDev)
  calculateSumStats(draws: Draw[]): StatSummary {
    const sums = draws
      .map((d) => d.dezenas.reduce((a, b) => a + b, 0))
      .sort((a, b) => a - b);

    return {
      min: math.min(sums),
      max: math.max(sums),
      avg: math.mean(sums),
      median: math.median(sums),
      q1: math.quantileSeq(sums, 0.25) as number,
      q3: math.quantileSeq(sums, 0.75) as number,
      stdDev: math.std(sums) as unknown as number,
    };
  },

  // Frequency Map
  calculateFrequencies(draws: Draw[]): Record<number, number> {
    const freq: Record<number, number> = {};
    for (let i = 1; i <= 60; i++) freq[i] = 0;

    draws.forEach((d) => {
      d.dezenas.forEach((n) => freq[n]++);
    });

    return freq;
  },

  // Retorna a composição de atrasos de um sorteio específico
  // Ex: [1, 5, 'F', 2, 10, 'F']
  calculateDelayComposition(draws: Draw[], index: number): (number | string)[] {
    if (index === 0) return Array(6).fill("F");

    const currentDraw = draws[index];
    const WINDOW = 10;
    const start = Math.max(0, index - WINDOW);
    const previousDraws = draws.slice(start, index);

    return currentDraw.dezenas.map((num) => {
      for (let i = previousDraws.length - 1; i >= 0; i--) {
        if (previousDraws[i].dezenas.includes(num)) {
          return previousDraws.length - i;
        }
      }
      return "F";
    });
  },

  // Identifica o nome do Template (ex: "2 de 0 + 1 de 1 + 3 de 5")
  identifyTemplate(composition: (number | string)[]): string {
    const counts: Record<number, number> = {};

    composition.forEach((val) => {
      // Normaliza: se for 'F' ou 0, trata como 0 (Fora)
      const delay = val === "F" || val === 0 ? 0 : Number(val);
      counts[delay] = (counts[delay] || 0) + 1;
    });

    // Ordenar por atraso (0, 1, 2...)
    const sortedDelays = Object.keys(counts)
      .map(Number)
      .sort((a, b) => a - b);

    const parts = sortedDelays.map((delay) => {
      const count = counts[delay];
      return `${count} de ${delay}`;
    });

    return parts.join(" + ");
  },

  // Calcula estatísticas globais de recorrência e RANKING de TEMPLATES
  calculateRecurrenceStats(draws: Draw[]) {
    const WINDOW = 10;
    const stats: Record<string, number> = {};
    const templateCounts: Record<string, number> = {};

    for (let k = 1; k <= WINDOW; k++) stats[`Atraso ${k}`] = 0;
    stats["FORA"] = 0;

    let analyzedCount = 0;
    // Novo: Armazenar índices de ocorrência para calcular consistência
    const templateIndices: Record<string, number[]> = {};

    for (let i = WINDOW; i < draws.length; i++) {
      const composition = this.calculateDelayComposition(draws, i);
      const template = this.identifyTemplate(composition);

      // Stats individuais
      composition.forEach((val) => {
        const key = val === "F" ? "FORA" : `Atraso ${val}`;
        stats[key]++;
      });

      // Template logic
      templateCounts[template] = (templateCounts[template] || 0) + 1;
      if (!templateIndices[template]) templateIndices[template] = [];
      templateIndices[template].push(i);

      analyzedCount++;
    }

    const delayResults: Record<
      string,
      { count: number; avg: number; everyX: number }
    > = {};
    Object.keys(stats).forEach((key) => {
      const count = stats[key];
      const avg = count / analyzedCount;
      delayResults[key] = { count, avg, everyX: avg > 0 ? 1 / avg : 0 };
    });

    // Pré-calcular o último aparecimento de cada template para eficiência
    // const lastSeen: Record<string, number> = {}; // This block is removed as templateIndices now handles this
    const totalDraws = draws.length;
    // for (let i = totalDraws - 1; i >= WINDOW; i--) {
    //     const comp = this.calculateDelayComposition(draws, i);
    //     const tName = this.identifyTemplate(comp);
    //     if (lastSeen[tName] === undefined) {
    //         lastSeen[tName] = totalDraws - 1 - i;
    //     }
    // }

    // Ranking de Templates
    const templateRanking = Object.entries(templateCounts)
      .map(([name, count]) => {
        const freq = (count / analyzedCount) * 100;
        const avgExpected = analyzedCount / count;

        // Cálculo de consistência (mesma lógica do ClusterEngine)
        const indices = templateIndices[name];
        let sumIntervals = 0;
        for (let i = 1; i < indices.length; i++) {
          sumIntervals += indices[i] - indices[i - 1];
        }
        const avgRealSpacing = count > 1 ? sumIntervals / (count - 1) : 0;

        let confidence = 0;
        if (count > 1 && avgRealSpacing > 0) {
          const consistency =
            Math.min(avgRealSpacing, avgExpected) /
            Math.max(avgRealSpacing, avgExpected);
          confidence = Math.round(consistency * 100);
        }

        const currentDelay = totalDraws - 1 - indices[indices.length - 1];

        // Tiers baseados em contagem e raridade histórica observada (Refinado Fase 4)
        // Meta: Ouro ~30%, Prata ~24%, Bronze ~18% (acumulado ~72%)
        let classification = "Raríssimo";
        if (count >= 5) classification = "Ouro";
        else if (count >= 3) classification = "Prata";
        else if (count >= 2) classification = "Bronze";
        else classification = "Raro"; // 1 ocorrência

        return {
          name,
          count,
          freqValue: freq,
          freq: freq.toFixed(2) + "%",
          everyX: avgExpected.toFixed(1),
          classification,
          expectedInterval: avgExpected,
          avgRealSpacing,
          currentDelay,
          confidence,
        };
      })
      .sort((a, b) => b.count - a.count);

    return {
      delays: delayResults,
      templates: templateRanking,
      saturation: (Object.keys(templateCounts).length / 8008) * 100
    };
  },

  // Calcula estatísticas do funil dinamicamente usando PATTERN_CONFIGS
  calculateFunnelStats(draws: Draw[], patternConfigs: Record<string, any>) {
    // Total Combinations
    const TOTAL_COMBINATIONS = 50063860;
    
    if (!draws || draws.length === 0 || !patternConfigs) {
      return {
        total: TOTAL_COMBINATIONS,
        steps: [],
        finalPool: TOTAL_COMBINATIONS,
        probabilities: { sena: 1/TOTAL_COMBINATIONS, quina: 1/(TOTAL_COMBINATIONS/6), quadra: 1/(TOTAL_COMBINATIONS/15) }
      };
    }
    
    // Order of patterns in the funnel
    const FUNNEL_ORDER = [
      'sum', 'odds', 'primes', 'fibonacci', 'mult3', 'frame', 
      'repeated', 'zeros', 'sameEnding', 'consecutive', 'insideOutside',
      'sameEnding3', 'emptyLines', 'emptyCols', 'emptyQuads'
    ];

    // Calculate cascaded reduction
    let currentPool = TOTAL_COMBINATIONS;
    const steps = FUNNEL_ORDER.map(key => {
      const config = patternConfigs[key];
      if (!config) return null;

      // Calculate distribution
      const distrib = config.getDistrib(draws);
      const total = Object.values(distrib).reduce((a: number, b: any) => a + b, 0) as number;
      
      // Sum coverage of recommended values
      let recCount = 0;
      config.recommended.forEach((val: any) => {
        recCount += distrib[String(val)] || 0;
      });
      
      const coverage = total > 0 ? recCount / total : 0;
      
      // Apply reduction
      const kept = Math.round(currentPool * coverage);
      currentPool = kept;
      
      // Format label with recommended values
      const recStr = config.recommended.join('-');
      return {
        label: `${config.name} (${recStr})`,
        coverage,
        remaining: currentPool,
      };
    }).filter(Boolean);

    return {
      total: TOTAL_COMBINATIONS,
      steps,
      finalPool: currentPool,
      probabilities: {
        sena: 1 / currentPool,
        quina: 1 / (currentPool / 6),
        quadra: 1 / (currentPool / 15),
      },
    };
  },

  // Filtro Macro: Analisa composição de atrasos dado um alvo de "De Dentro"
  analyzeConditionalComposition(draws: Draw[], targetInsideCount: number) {
    const WINDOW = 10;
    const relevantDraws: { draw: Draw; delays: (number | string)[] }[] = [];

    // 1. Filtrar sorteios com a quantidade alvo de "Inside"
    for (let i = WINDOW; i < draws.length; i++) {
      const comp = this.calculateDelayComposition(draws, i);
      const insideCount = comp.filter((v) => typeof v === "number").length;

      if (insideCount === targetInsideCount) {
        relevantDraws.push({ draw: draws[i], delays: comp });
      }
    }

    const totalFound = relevantDraws.length;
    if (totalFound === 0) return { totalFound: 0, delayStats: [] };

    // 2. Calcular frequência de presença de cada atraso
    // Ex: Delay 1 apareceu em 90% dos sorteios filtrados
    const delayCounts: Record<number, number> = {};

    relevantDraws.forEach((item) => {
      const uniqueDelays = new Set(
        item.delays.filter((d) => typeof d === "number")
      );
      uniqueDelays.forEach((d) => {
        delayCounts[d as number] = (delayCounts[d as number] || 0) + 1;
      });
    });

    const delayStats = Object.entries(delayCounts)
      .map(([delay, count]) => ({
        delay: Number(delay),
        count,
        percentage: (count / totalFound) * 100,
      }))
      .sort((a, b) => b.percentage - a.percentage);

    return {
      totalFound,
      percentageOfTotal: (totalFound / (draws.length - WINDOW)) * 100,
      delayStats,
    };
  },

  analyzeAtomicPatterns(draws: Draw[]) {
    const WINDOW = 10; // Max delay we care about
    const stats: Record<string, { count: number; positions: number[] }> = {};
    const totalAnalyzed = draws.length - WINDOW;

    for (let i = WINDOW; i < draws.length; i++) {
      const comp = this.calculateDelayComposition(draws, i);

      const counts: Record<number, number> = {};
      comp.forEach((val) => {
        if (typeof val === "number" && val !== 1) {
          // Exclui atraso 1 (Repetidos)
          counts[val] = (counts[val] || 0) + 1;
        }
      });

      // Register atomic events with their positions (draw index)
      Object.entries(counts).forEach(([delay, count]) => {
        const key = `${count}_de_${delay}`;
        if (!stats[key]) {
          stats[key] = { count: 0, positions: [] };
        }
        stats[key].count++;
        stats[key].positions.push(i);
      });
    }

    // Helper to calculate median
    const calculateMedian = (values: number[]) => {
      if (values.length === 0) return 0;
      const sorted = [...values].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 !== 0
        ? sorted[mid]
        : (sorted[mid - 1] + sorted[mid]) / 2;
    };

    // Convert to array and rank
    return Object.entries(stats)
      .map(([key, data]) => {
        const [qtd, delay] = key.split("_de_").map(Number);

        // Calculate intervals
        const intervals: number[] = [];
        for (let k = 1; k < data.positions.length; k++) {
          intervals.push(data.positions[k] - data.positions[k - 1]);
        }

        const avgInterval = intervals.length
          ? intervals.reduce((a, b) => a + b, 0) / intervals.length
          : 0;
        const medianInterval = calculateMedian(intervals);
        const lastOccurrenceIndex = data.positions[data.positions.length - 1];
        const currentDelay = draws.length - 1 - lastOccurrenceIndex;

        return {
          key, // e.g., "1_de_2"
          qtd, // 1
          delay, // 2
          count: data.count,
          frequency: Math.round(totalAnalyzed / data.count), // Occurs 1 in X
          avgInterval,
          medianInterval,
          currentDelay,
          percentage: (data.count / totalAnalyzed) * 100,
          status: avgInterval > 0 && currentDelay > avgInterval * 1.5 ? 'late' : 
                  (data.count / totalAnalyzed) > (1/54) * 1.5 ? 'hot' : 
                  (data.count / totalAnalyzed) < (1/54) * 0.5 ? 'cold' : 'neutral'
        };
      })
      .sort((a, b) => b.count - a.count); // Rank by most frequent
  },
};
