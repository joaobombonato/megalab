import { Draw } from '../../types';
import { StatsEngine } from '../stats';

export function runMonteCarlo(draws: Draw[], iterations = 1000): Record<number, number> {
    const frequencies = StatsEngine.calculateFrequencies(draws);
    const totalDraws = draws.length * 6;
    const weights: Record<number, number> = {};
    
    // Calculate raw probabilities
    for (let i = 1; i <= 60; i++) {
        weights[i] = frequencies[i] / totalDraws;
    }

    const simCounts: Record<number, number> = {};
    for (let i = 1; i <= 60; i++) simCounts[i] = 0;

    // Run simulation
    for (let i = 0; i < iterations; i++) {
        const game = new Set<number>();
        while (game.size < 6) {
        const rand = Math.random();
        let cumProb = 0;
        // Weighted random selection
        for (let num = 1; num <= 60; num++) {
            cumProb += weights[num];
            if (rand <= cumProb) {
            game.add(num);
            break;
            }
        }
        }
        game.forEach(n => simCounts[n]++);
    }

    // Normalize results (deviations from expected)
    const normalized: Record<number, number> = {};
    const expected = (iterations * 6) / 60;
    for (let i = 1; i <= 60; i++) {
        normalized[i] = ((simCounts[i] - expected) / expected) * 100;
    }

    return normalized;
}
