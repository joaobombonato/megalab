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
  }
};
