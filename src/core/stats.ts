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

  // Identifica o nome do Template (ex: "2 de 3 + 1 de 5")
  identifyTemplate(composition: (number | string)[]): string {
      const counts: Record<number, number> = {};
      let insideCount = 0;

      composition.forEach(val => {
          if (typeof val === 'number') {
              counts[val] = (counts[val] || 0) + 1;
              insideCount++;
          }
      });

      if (insideCount === 0) return "Somente números de fora";

      // Ordenar por atraso (1, 2, 3...)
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
  }
};
