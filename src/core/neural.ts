import { Draw, NeuralScore, GameCandidate } from '../types';
import { StatsEngine } from './stats';
import { PatternsEngine } from './patterns';
import { ClusterEngine } from './clusters';

export const NeuralEngine = {
  // Monte Carlo Simulation
  runMonteCarlo(draws: Draw[], iterations = 1000): Record<number, number> {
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
  },

  // THE GLOBAL SCORING FUNCTION
  calculateNeuralScores(draws: Draw[]): NeuralScore {
    const frequencies = StatsEngine.calculateFrequencies(draws);
    const heatMap = PatternsEngine.calculateHeatIndex(draws);
    const gaps = PatternsEngine.analyzeGaps(draws);
    const monteCarlo = this.runMonteCarlo(draws);
    
    // Zone analysis (simplified for now: dividing 60 numbers into 5 zones of 12)
    const zones: Record<number, number> = {}; // Zone -> delay
    draws.forEach((d, _idx) => {
      [1,2,3,4,5].forEach(z => {
        const start = (z-1)*12 + 1;
        const end = z*12;
        const hasNumberInZone = d.dezenas.some(n => n >= start && n <= end);
        if (hasNumberInZone) zones[z] = 0;
        else zones[z] = (zones[z] || 0) + 1;
      });
    });

    const scores: NeuralScore = {};
    const maxFreq = Math.max(...Object.values(frequencies));

    for (let num = 1; num <= 60; num++) {
      const freqScore = (frequencies[num] / maxFreq) * 100 * 0.20; // 20% weight
      const heatScore = (heatMap[num] || 0) * 0.25; // 25% weight
      
      let gapScore = 0;
      if (gaps[num].isCritical) gapScore = 20; // Boost for critical delay
      else if (gaps[num].current > gaps[num].avg) gapScore = 10;
      
      const mcScore = Math.max(0, monteCarlo[num]) * 0.15; // 15% weight
      
      const zone = Math.ceil(num / 12);
      const zoneScore = (zones[zone] || 0) * 2; // Boost for zones that are failing

      // NEW: Combinatorial Template Bonus (Excel Logic)
      // Ajustado para refletir a nova escala (0.6% max histórico)
      const last10 = draws.slice(-10).reverse();
      const lastAppearance = last10.findIndex(d => d.dezenas.includes(num));
      const myDelay = lastAppearance === -1 ? 'F' : lastAppearance + 1;
      
      const recData = StatsEngine.calculateRecurrenceStats(draws);
      const topTemplates = recData.templates.filter(t => t.count >= 2); // Ouro, Prata, Bronze, Raro (~72% cobertura)
      
      let templateBonus = 0;
      topTemplates.forEach(t => {
          if (t.name.includes(`${myDelay}`)) {
              // Multiplicadores baseados no Tier para priorizar os ~72% de cobertura histórica
              let multiplier = 1.0;
              if (t.classification === 'Ouro') multiplier = 2.0;
              else if (t.classification === 'Prata') multiplier = 1.6;
              else if (t.classification === 'Bronze') multiplier = 1.3;
              else if (t.classification === 'Raro') multiplier = 1.1;

              templateBonus += (t.freqValue * multiplier); 
          }
      });

      scores[num] = {
        total: freqScore + heatScore + gapScore + mcScore + zoneScore + templateBonus,
        components: {
          frequency: freqScore,
          heat: heatScore,
          gap: gapScore,
          monteCarlo: mcScore,
          zone: zoneScore,
          template: templateBonus
        }
      };
    }

    return scores;
  },

  // Identifica o template de um jogo sugerido
  identifyGameTemplate(numbers: number[], draws: Draw[]): string {
      const last10 = draws.slice(-10).reverse();
      const composition = numbers.map(num => {
          const idx = last10.findIndex(d => d.dezenas.includes(num));
          return idx === -1 ? 'F' : idx + 1;
      });
      return StatsEngine.identifyTemplate(composition);
  },

  // Intelligent Game Generator
  generateGames(draws: Draw[]): GameCandidate[] {
    const scores = this.calculateNeuralScores(draws);
    const sumStats = StatsEngine.calculateSumStats(draws);
    const clusters = ClusterEngine.analyzeClusters(draws);
    const trios = ClusterEngine.analyzeTrios(draws);
    const gaps = PatternsEngine.analyzeGaps(draws);

    const sortedNumbers = Object.entries(scores)
      .sort((a, b) => b[1].total - a[1].total)
      .map(([n]) => parseInt(n));

    const bestPool = sortedNumbers.slice(0, 25);
    const criticalGaps = Object.entries(gaps)
      .filter(([_, g]) => g.isCritical)
      .map(([n]) => parseInt(n));

    const games: GameCandidate[] = [];

    // STRATEGY 1: NEURAL MAX (Balanced High Scores)
    games.push(this.generateBalancedGame(
      bestPool, 
      sumStats.median, 
      '🧠 Neural Máximo',
      ['Baseado nos maiores scores compostos', 'Equilíbrio de soma pela mediana'],
      draws
    ));

    // STRATEGY 2: HISTORICAL CLUSTER (Quadra + Fillers)
    const topQuadraEntries = Object.entries(clusters.quadras)
      .sort((a,b) => b[1] - a[1]);
    
    if (topQuadraEntries.length > 0) {
        const topQuadra = topQuadraEntries[0][0].split('-').map(Number);
        games.push(this.fillGame(
          topQuadra,
          bestPool,
          '💎 Cluster Histórico',
          ['Usa a quadra mais frequente da história', 'Completa com números de alto score'],
          draws
        ));
    }

    // STRATEGY 3: TRIO + CRITICAL GAPS
    const topTrioEntries = Object.entries(trios).sort((a,b) => b[1] - a[1]);
    if (topTrioEntries.length > 0) {
        const topTrio = topTrioEntries[0][0].split('-').map(Number);
        const trioBase = [...new Set([...topTrio, ...criticalGaps])].slice(0, 5);
        
        games.push(this.fillGame(
          trioBase,
          bestPool,
          '⚡ Trio + Atrasos Críticos',
          ['Combina trio forte com números muito atrasados', 'Alta probabilidade de quebra de gap'],
          draws
        ));
    }

    // STRATEGY 4: SURPRISE (Monte Carlo + Low Heat)
    const surprisePool = sortedNumbers.filter(n => scores[n].components.monteCarlo > 10).slice(0, 20);
    games.push(this.generateBalancedGame(
      surprisePool,
      sumStats.median,
      '🎲 Monte Carlo Puro',
      ['Baseado puramente em simulação probabilística', 'Foca em desvios positivos da média'],
      draws
    ));

    return games;
  },

  // Helper: Generate a game that sums close to target + Template Validation
  generateBalancedGame(pool: number[], targetSum: number, strategy: string, rationale: string[], draws: Draw[]): GameCandidate {
    let bestGame: number[] = [];
    let minDiff = Infinity;
    let finalTemplate = "";

    const recData = StatsEngine.calculateRecurrenceStats(draws);
    const validTemplates = new Set(recData.templates.filter(t => t.count >= 2).map(t => t.name));

    for (let i = 0; i < 100; i++) { // Mais tentativas para achar algo estruturalmente bom
        const shuffled = [...pool].sort(() => Math.random() - 0.5);
        const game = shuffled.slice(0, 6).sort((a,b) => a-b);
        const sum = game.reduce((a,b) => a+b, 0);
        const diff = Math.abs(sum - targetSum);
        
        const template = this.identifyGameTemplate(game, draws);
        const isStructured = validTemplates.has(template);

        // Prioriza games que somam bem E seguem um template conhecido
        const structuralBonus = isStructured ? 0 : 50; // Penalidade fictícia na diferença se não for estruturado
        
        if (diff + structuralBonus < minDiff) {
            minDiff = diff + structuralBonus;
            bestGame = game;
            finalTemplate = template;
        }

        // Se achou um jogo perfeito em soma e estrutura, para cedo
        if (diff <= 5 && isStructured) break;
    }
    
    return { 
        numbers: bestGame, 
        score: 99, 
        strategy, 
        rationale: [...rationale, `Estrutura: ${finalTemplate}`] 
    };
  },

  // Helper: Fill existing numbers to reached 6 + Template Validation
  fillGame(base: number[], pool: number[], strategy: string, rationale: string[], draws: Draw[]): GameCandidate {
    const recData = StatsEngine.calculateRecurrenceStats(draws);
    const validTemplates = new Set(recData.templates.filter(t => t.count >= 2).map(t => t.name));
    
    let bestGame: number[] = [];
    let finalTemplate = "";

    for (let attempt = 0; attempt < 50; attempt++) {
        const game = new Set(base);
        const shuffledPool = [...pool].sort(() => Math.random() - 0.5);
        
        for (const n of shuffledPool) {
            if (game.size >= 6) break;
            game.add(n);
        }
        
        const gameArray = Array.from(game).sort((a,b) => a-b);
        const template = this.identifyGameTemplate(gameArray, draws);
        
        if (validTemplates.has(template) || attempt === 49) {
            bestGame = gameArray;
            finalTemplate = template;
            if (validTemplates.has(template)) break;
        }
    }
    
    return { 
        numbers: bestGame,
        score: 95,
        strategy,
        rationale: [...rationale, `Estrutura: ${finalTemplate}`]
    };
  }
};
