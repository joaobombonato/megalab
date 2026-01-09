import { Draw, StatSummary } from '../types';
import * as math from 'mathjs';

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
      evens: numbers.filter(n => n % 2 === 0).length,
      odds: numbers.filter(n => n % 2 !== 0).length,
      primes: numbers.filter(isPrime).length,
      fibonacci: numbers.filter(n => FIBONACCI.includes(n)).length,
    };
  },

  // Advanced Sum Analysis (Quartiles, StdDev)
  calculateSumStats(draws: Draw[]): StatSummary {
    const sums = draws.map(d => d.dezenas.reduce((a, b) => a + b, 0)).sort((a, b) => a - b);
    
    return {
      min: math.min(sums),
      max: math.max(sums),
      avg: math.mean(sums),
      median: math.median(sums),
      q1: math.quantileSeq(sums, 0.25) as number,
      q3: math.quantileSeq(sums, 0.75) as number,
      stdDev: math.std(sums) as unknown as number
    };
  },

  // Frequency Map
  calculateFrequencies(draws: Draw[]): Record<number, number> {
    const freq: Record<number, number> = {};
    for (let i = 1; i <= 60; i++) freq[i] = 0;
    
    draws.forEach(d => {
      d.dezenas.forEach(n => freq[n]++);
    });
    
    return freq;
  },

  // Retorna a composição de atrasos de um sorteio específico
  // Ex: [1, 5, 'F', 2, 10, 'F']
  calculateDelayComposition(draws: Draw[], index: number): (number | string)[] {
    if (index === 0) return Array(6).fill('F');
    
    const currentDraw = draws[index];
    const WINDOW = 10;
    const start = Math.max(0, index - WINDOW);
    const previousDraws = draws.slice(start, index);
    
    return currentDraw.dezenas.map(num => {
      for (let i = previousDraws.length - 1; i >= 0; i--) {
        if (previousDraws[i].dezenas.includes(num)) {
          return previousDraws.length - i;
        }
      }
      return 'F';
    });
  },

  // Identifica o nome do Template (ex: "2 de 0 + 1 de 1 + 3 de 5")
  identifyTemplate(composition: (number | string)[]): string {
      const counts: Record<number, number> = {};

      composition.forEach(val => {
          // Normaliza: se for 'F' ou 0, trata como 0 (Fora)
          const delay = (val === 'F' || val === 0) ? 0 : Number(val);
          counts[delay] = (counts[delay] || 0) + 1;
      });

      // Ordenar por atraso (0, 1, 2...)
      const sortedDelays = Object.keys(counts).map(Number).sort((a,b) => a-b);
      
      const parts = sortedDelays.map(delay => {
          const count = counts[delay];
          return `${count} de ${delay}`;
      });

      return parts.join(' + ');
  },

  // Calcula estatísticas globais de recorrência e RANKING de TEMPLATES
  calculateRecurrenceStats(draws: Draw[]) {
    const WINDOW = 10;
    const stats: Record<string, number> = {};
    const templateCounts: Record<string, number> = {};
    
    for (let k = 1; k <= WINDOW; k++) stats[`Atraso ${k}`] = 0;
    stats['FORA'] = 0;

    let analyzedCount = 0;
    // Novo: Armazenar índices de ocorrência para calcular consistência
    const templateIndices: Record<string, number[]> = {};
    
    for (let i = WINDOW; i < draws.length; i++) {
        const composition = this.calculateDelayComposition(draws, i);
        const template = this.identifyTemplate(composition);
        
        // Stats individuais
        composition.forEach(val => {
            const key = val === 'F' ? 'FORA' : `Atraso ${val}`;
            stats[key]++;
        });

        // Template logic
        templateCounts[template] = (templateCounts[template] || 0) + 1;
        if (!templateIndices[template]) templateIndices[template] = [];
        templateIndices[template].push(i);
        
        analyzedCount++;
    }

    const delayResults: Record<string, { count: number; avg: number; everyX: number }> = {};
    Object.keys(stats).forEach(key => {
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
                sumIntervals += (indices[i] - indices[i-1]);
            }
            const avgRealSpacing = count > 1 ? sumIntervals / (count - 1) : 0;
            
            let confidence = 0;
            if (count > 1 && avgRealSpacing > 0) {
                const consistency = Math.min(avgRealSpacing, avgExpected) / Math.max(avgRealSpacing, avgExpected);
                confidence = Math.round(consistency * 100);
            }

            const currentDelay = totalDraws - 1 - indices[indices.length - 1];

            // Tiers baseados em contagem e raridade histórica observada
            let classification = "Raríssimo";
            if (count >= 10) classification = "Ouro";
            else if (count >= 5) classification = "Prata";
            else if (count >= 3) classification = "Bronze";
            else if (count >= 2) classification = "Raro";
            
            return {
                name,
                count,
                freqValue: freq,
                freq: freq.toFixed(2) + '%',
                everyX: avgExpected.toFixed(1),
                classification,
                expectedInterval: avgExpected,
                avgRealSpacing,
                currentDelay,
                confidence
            };
        })
        .sort((a, b) => b.count - a.count);

    return {
        delays: delayResults,
        templates: templateRanking
    };
  },

  // --- NEW: Funnel & Conditional Logic ---

  // Constants for Filter Coverage (approximated from user data/historical stats)
  FILTER_STATS: {
    sum: { label: 'Soma (132-233)', coverage: 0.80, reductionFactor: 0.20 },
    odds: { label: 'Ímpares (2-4)', coverage: 0.791, reductionFactor: 0.209 },
    primes: { label: 'Primos (1-3)', coverage: 0.993, reductionFactor: 0.007 },
    fibonacci: { label: 'Fibonacci (0-2)', coverage: 0.964, reductionFactor: 0.036 },
    multiples3: { label: 'Múltiplos de 3 (1-3)', coverage: 0.852, reductionFactor: 0.148 },
    border: { label: 'Moldura (1-4)', coverage: 0.921, reductionFactor: 0.079 },
    repeated: { label: 'Repetidos (0-1)', coverage: 0.885, reductionFactor: 0.115 }, // Estimated based on typical lottery stats
    zeroEnd: { label: 'Finais Zero (0-1)', coverage: 0.910, reductionFactor: 0.09 },
    sameEnd: { label: 'Finais Iguais (0-2)', coverage: 0.991, reductionFactor: 0.009 },
    consecutive: { label: 'Consecutivos (0-1)', coverage: 0.929, reductionFactor: 0.071 },
    inside: { label: 'Dentro (1-3)', coverage: 0.822, reductionFactor: 0.178 },
  },

  calculateFunnelStats() {
    // Total Combinations
    const TOTAL_COMBINATIONS = 50063860;
    
    // Calculate cascaded reduction
    let currentPool = TOTAL_COMBINATIONS;
    const steps = Object.values(this.FILTER_STATS).map(stat => {
        const kept = Math.round(currentPool * stat.coverage);
        currentPool = kept;
        return {
            label: stat.label,
            coverage: stat.coverage,
            remaining: currentPool
        };
    });

    return {
        total: TOTAL_COMBINATIONS,
        steps,
        finalPool: currentPool,
        probabilities: {
            sena: 1 / currentPool,
            quina: 1 / (currentPool / 6), // Approximation (simplified)
            quadra: 1 / (currentPool / 15) // Approximation (simplified)
        }
    };
  },

  // Filtro Macro: Analisa composição de atrasos dado um alvo de "De Dentro"
  analyzeConditionalComposition(draws: Draw[], targetInsideCount: number) {
      const WINDOW = 10;
      const relevantDraws: { draw: Draw, delays: (number|string)[] }[] = [];

      // 1. Filtrar sorteios com a quantidade alvo de "Inside"
      for (let i = WINDOW; i < draws.length; i++) {
          const comp = this.calculateDelayComposition(draws, i);
          const insideCount = comp.filter(v => typeof v === 'number').length;
          
          if (insideCount === targetInsideCount) {
              relevantDraws.push({ draw: draws[i], delays: comp });
          }
      }

      const totalFound = relevantDraws.length;
      if (totalFound === 0) return { totalFound: 0, delayStats: [] };

      // 2. Calcular frequência de presença de cada atraso
      // Ex: Delay 1 apareceu em 90% dos sorteios filtrados
      const delayCounts: Record<number, number> = {};
      
      relevantDraws.forEach(item => {
          const uniqueDelays = new Set(item.delays.filter(d => typeof d === 'number'));
          uniqueDelays.forEach(d => {
              delayCounts[d as number] = (delayCounts[d as number] || 0) + 1;
          });
      });

      const delayStats = Object.entries(delayCounts)
          .map(([delay, count]) => ({
              delay: Number(delay),
              count,
              percentage: (count / totalFound) * 100
          }))
          .sort((a, b) => b.percentage - a.percentage);

      return {
          totalFound,
          percentageOfTotal: (totalFound / (draws.length - WINDOW)) * 100,
          delayStats
      };
  },

  analyzeAtomicPatterns(draws: Draw[]) {
    const WINDOW = 10; // Max delay we care about
    const stats: Record<string, { count: number, positions: number[] }> = {};
    const totalAnalyzed = draws.length - WINDOW;

    for (let i = WINDOW; i < draws.length; i++) {
      const comp = this.calculateDelayComposition(draws, i);
      
      const counts: Record<number, number> = {};
      comp.forEach(val => {
        if (typeof val === 'number') {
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
        return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    };

    // Convert to array and rank
    return Object.entries(stats)
      .map(([key, data]) => {
          const [qtd, delay] = key.split('_de_').map(Number);
          
          // Calculate intervals
          const intervals: number[] = [];
          for (let k = 1; k < data.positions.length; k++) {
              intervals.push(data.positions[k] - data.positions[k - 1]);
          }
          
          const avgInterval = intervals.length ? intervals.reduce((a,b)=>a+b,0) / intervals.length : 0;
          const medianInterval = calculateMedian(intervals);
          const lastOccurrenceIndex = data.positions[data.positions.length - 1];
          const currentDelay = (draws.length - 1) - lastOccurrenceIndex;

          return {
              key, // e.g., "1_de_2"
              qtd, // 1
              delay, // 2
              count: data.count,
              frequency: Math.round(totalAnalyzed / data.count), // Occurs 1 in X
              avgInterval,
              medianInterval,
              currentDelay,
              percentage: (data.count / totalAnalyzed) * 100
          };
      })
      .sort((a, b) => b.count - a.count); // Rank by most frequent
  }
};
