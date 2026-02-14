import { Draw } from "../../types";
import { calculateDelayComposition } from "./recurrence";

// Frequency Map
export function calculateFrequencies(draws: Draw[]): Record<number, number> {
    const freq: Record<number, number> = {};
    for (let i = 1; i <= 60; i++) freq[i] = 0;

    draws.forEach((d) => {
        d.dezenas.forEach((n) => freq[n]++);
    });

    return freq;
}

export function analyzeAtomicPatterns(draws: Draw[]) {
    const WINDOW = 10; // Max delay we care about
    const stats: Record<string, { count: number; positions: number[] }> = {};
    const totalAnalyzed = draws.length - WINDOW;

    for (let i = WINDOW; i < draws.length; i++) {
        const comp = calculateDelayComposition(draws, i);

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
}
