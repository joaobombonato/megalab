import { Draw, GapStats, HeatMap, TransitionMatrix } from '../types';

export const PatternsEngine = {
  // Analyze temporal gaps (delays)
  analyzeGaps(draws: Draw[]): GapStats {
    const stats: GapStats = {};
    
    for (let num = 1; num <= 60; num++) {
      const gaps: number[] = [];
      let lastIndex = -1;

      draws.forEach((d, idx) => {
        if (d.dezenas.includes(num)) {
          if (lastIndex !== -1) {
            gaps.push(idx - lastIndex);
          }
          lastIndex = idx;
        }
      });

      const currentDelay = draws.length - 1 - lastIndex;
      const avg = gaps.length > 0 ? gaps.reduce((a,b) => a+b,0) / gaps.length : 0;
      const max = gaps.length > 0 ? Math.max(...gaps) : 0;

      stats[num] = {
        avg,
        max,
        current: currentDelay,
        history: gaps,
        // Critical if current delay is > 1.5x average delay
        isCritical: currentDelay > avg * 1.5
      };
    }

    return stats;
  },

  // Calculate Heat Index (Weighted Recency)
  calculateHeatIndex(draws: Draw[], window = 20): HeatMap {
    const heat: HeatMap = {};
    const recentDraws = draws.slice(-window);
    
    for (let num = 1; num <= 60; num++) {
      let score = 0;
      recentDraws.forEach((d, idx) => {
        if (d.dezenas.includes(num)) {
          // Linear weight: more recent = higher score
          // idx varies from 0 to window-1
          score += (idx + 1) / window;
        }
      });
      // Normalize to 0-100 roughly
      heat[num] = Math.min(100, (score / (window * 0.2)) * 100); 
    }
    
    return heat;
  },

  // Conditional Probability (Transition Matrix)
  calculateTransitions(draws: Draw[]): TransitionMatrix {
    const matrix: TransitionMatrix = {};
    
    // Initialize matrix
    for (let i = 1; i <= 60; i++) matrix[i] = {};

    for (let i = 0; i < draws.length - 1; i++) {
      const current = draws[i].dezenas;
      const next = draws[i+1].dezenas;

      current.forEach(fromNum => {
        next.forEach(toNum => {
          matrix[fromNum][toNum] = (matrix[fromNum][toNum] || 0) + 1;
        });
      });
    }

    // Convert counts to probabilities (percentages)
    for (let i = 1; i <= 60; i++) {
      const transitions = matrix[i];
      const total = Object.values(transitions).reduce((a, b) => a + b, 0);
      if (total > 0) {
        for (const target in transitions) {
          transitions[target] = (transitions[target] / total) * 100;
        }
      }
    }

    return matrix;
  }
};
