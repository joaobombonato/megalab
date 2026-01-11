import { Draw, NeuralScore, GameCandidate } from '../types';
import { StatsEngine } from './stats';
import { PatternsEngine } from './patterns';
import { ClusterEngine } from './clusters';
import { CyclesEngine } from './cycles';
import { AlertsEngine, PATTERN_CONFIGS } from './alerts';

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
    const missingNumbers = CyclesEngine.getMissingInCycle(draws);
    
    // Recent frequency (last 10 draws)
    const recentDraws = draws.slice(-10);
    const recentFreq: Record<number, number> = {};
    for (let i = 1; i <= 60; i++) recentFreq[i] = 0;
    recentDraws.forEach(d => d.dezenas.forEach(n => recentFreq[n]++));

    // Zone & Location analysis (Row/Column Heatmap + Zone Failures)
    const zones: Record<number, number> = {}; // Zone (1-5) -> delay
    const rows: Record<number, number> = {}; // Row (0-5) -> delay
    const cols: Record<number, number> = {}; // Col (0-9) -> delay

    for (let r=0; r<6; r++) rows[r] = 0;
    for (let c=0; c<10; c++) cols[c] = 0;
    [1,2,3,4,5].forEach(z => zones[z] = 0);

    draws.forEach((d) => {
      // 1. Zones (Groups of 12)
      [1,2,3,4,5].forEach(z => {
        const start = (z-1)*12 + 1;
        const end = z*12;
        if (d.dezenas.some(n => n >= start && n <= end)) zones[z] = 0;
        else zones[z]++;
      });

      // 2. Rows (1-10, 11-20...)
      for (let r=0; r<6; r++) {
        const start = r*10 + 1;
        const end = (r+1)*10;
        if (d.dezenas.some(n => n >= start && n <= end)) rows[r] = 0;
        else rows[r]++;
      }

      // 3. Columns (Ends in 1, Ends in 2...)
      for (let c=0; c<10; c++) {
        const lastDigit = (c + 1) % 10;
        if (d.dezenas.some(n => n % 10 === lastDigit)) cols[c] = 0;
        else cols[c]++;
      }
    });

    const scores: NeuralScore = {};
    const maxFreq = Math.max(...Object.values(frequencies));
    const recData = StatsEngine.calculateRecurrenceStats(draws);
    const topTemplates = recData.templates.filter(t => t.count >= 2); 
    const last10 = draws.slice(-10).reverse();

    for (let num = 1; num <= 60; num++) {
      const freqScore = (frequencies[num] / maxFreq) * 100 * 0.15; 
      const heatScore = (heatMap[num] || 0) * 0.20; 
      
      let gapScore = 0;
      if (gaps[num].isCritical) gapScore = 20; 
      else if (gaps[num].current > gaps[num].avg) gapScore = 10;
      
      const mcScore = Math.max(0, monteCarlo[num]) * 0.10; 
      
      const cycleScore = missingNumbers.includes(num) ? 25 : 0;

      const rFreq = recentFreq[num];
      let recentFreqScore = 0;
      if (rFreq === 1) recentFreqScore = 5;
      else if (rFreq === 2) recentFreqScore = 15;
      else if (rFreq === 0) recentFreqScore = 20; 

      const zone = Math.ceil(num / 12);
      const row = Math.floor((num - 1) / 10);
      const col = (num - 1) % 10;
      
      const spatialScore = ((zones[zone] || 0) * 1.5) + ((rows[row] || 0) * 1.0) + ((cols[col] || 0) * 1.0);

      const lastAppearance = last10.findIndex(d => d.dezenas.includes(num));
      const myDelay = lastAppearance === -1 ? 'F' : lastAppearance + 1;
      
      let templateBonus = 0;
      topTemplates.forEach(t => {
          if (t.name.includes(`${myDelay}`)) {
              let multiplier = 1.0;
              if (t.classification === 'Ouro') multiplier = 2.0;
              else if (t.classification === 'Prata') multiplier = 1.6;
              else if (t.classification === 'Bronze') multiplier = 1.3;
              else if (t.classification === 'Raro') multiplier = 1.1;
              templateBonus += (t.freqValue * multiplier); 
          }
      });

      scores[num] = {
        total: freqScore + heatScore + gapScore + mcScore + spatialScore + templateBonus + cycleScore + recentFreqScore,
        components: {
          frequency: freqScore,
          heat: heatScore,
          gap: gapScore,
          monteCarlo: mcScore,
          zone: spatialScore,
          template: templateBonus,
          cycle: cycleScore + recentFreqScore 
        }
      };

      const isFrequent = frequencies[num] > (maxFreq * 0.7); 
      const isLate = gaps[num].current > gaps[num].avg;
      
      if (isFrequent && isLate) {
          scores[num].total += 15;
          scores[num].components.template += 15;
      }
    }

    return scores;
  },

  // Validador de Gabaritos: Valida padrões de Linhas, Colunas e Quadrantes
  validateGabaritoPatterns(numbers: number[]): { score: number; issues: string[] } {
      const issues: string[] = [];
      let score = 0;

      // 1. Validar Linhas (ideal: 1-2 linhas vazias)
      const rows = [0, 0, 0, 0, 0, 0];
      numbers.forEach(n => {
          const rowIndex = Math.floor((n - 1) / 10);
          if (rowIndex >= 0 && rowIndex < 6) rows[rowIndex]++;
      });
      const emptyRows = rows.filter(r => r === 0).length;
      
      if (emptyRows === 1 || emptyRows === 2) {
          score += 30; // Ouro - padrão ideal
      } else if (emptyRows === 0) {
          score += 15; // Prata - todas preenchidas
      } else if (emptyRows === 3) {
          score += 5; // Bronze
      } else {
          issues.push(`${emptyRows} linhas vazias (ideal: 1-2)`);
          score -= 20; // Raro/Raríssimo - penalidade
      }

      // 2. Validar Colunas (ideal: 4-5 colunas vazias)
      const cols = Array(10).fill(0);
      numbers.forEach(n => {
          const lastDigit = n % 10;
          cols[lastDigit === 0 ? 9 : lastDigit - 1]++;
      });
      const emptyCols = cols.filter(c => c === 0).length;
      
      if (emptyCols === 4 || emptyCols === 5) {
          score += 25; // Ouro
      } else if (emptyCols === 3 || emptyCols === 6) {
          score += 15; // Prata
      } else if (emptyCols === 2 || emptyCols === 7) {
          score += 5; // Bronze
      } else {
          issues.push(`${emptyCols} colunas vazias (ideal: 4-5)`);
          score -= 15;
      }

      // 3. Validar Quadrantes (verificar equilíbrio)
      const Q1 = [1,2,3,4,5,11,12,13,14,15,21,22,23,24,25];
      const Q2 = [6,7,8,9,10,16,17,18,19,20,26,27,28,29,30];
      const Q3 = [31,32,33,34,35,41,42,43,44,45,51,52,53,54,55];
      const Q4 = [36,37,38,39,40,46,47,48,49,50,56,57,58,59,60];
      
      const q = [0, 0, 0, 0];
      numbers.forEach(n => {
          if (Q1.includes(n)) q[0]++;
          else if (Q2.includes(n)) q[1]++;
          else if (Q3.includes(n)) q[2]++;
          else if (Q4.includes(n)) q[3]++;
      });
      
      const emptyQuads = q.filter(qv => qv === 0).length;
      const maxInQuad = Math.max(...q);
      
      // Penalizar jogos muito concentrados
      if (emptyQuads >= 2) {
          issues.push(`${emptyQuads} quadrantes vazios (muito concentrado)`);
          score -= 30;
      } else if (maxInQuad >= 4) {
          issues.push(`${maxInQuad} números no mesmo quadrante (desequilibrado)`);
          score -= 15;
      } else if (emptyQuads === 0) {
          score += 20; // Equilibrado - todos os quadrantes têm números
      } else {
          score += 10; // Normal
      }

      return { score, issues };
  },

  // Validador Atômico: Penaliza jogos com estruturas "alienígenas"
  validateAtomicStructure(numbers: number[], draws: Draw[]): number {
      const atomicStats = StatsEngine.analyzeAtomicPatterns(draws);
      
      // Construir o perfil atômico deste jogo candidato
      // Ex: Quantos números tem atraso 1? Quantos tem atraso 2?
      const delayCounts: Record<number, number> = {};
      const last10 = draws.slice(-10).reverse();
      
      numbers.forEach(num => {
          const idx = last10.findIndex(d => d.dezenas.includes(num));
          const delay = idx === -1 ? 11 : idx + 1; // 11 represents "Outside Window"
          delayCounts[delay] = (delayCounts[delay] || 0) + 1;
      });

      let penalties = 0;
      let bonuses = 0;

      // Analisar cada "cluster" do jogo (ex: "tenho 3 números de atraso 2")
      Object.entries(delayCounts).forEach(([delay, count]) => {
          const key = `${count}_de_${delay}`; // "3_de_2"
          const stat = atomicStats.find(s => s.key === key);

          if (!stat) {
              // Padrão NUNCA visto ou muito raro -> Penalidade severa
              penalties += 50; 
          } else {
              // Se o padrão existe, quão frequente ele é?
              // stat.percentage diz a % histórica.
              // Se for muito comum (> 5%), bonifica. Se for raro (< 1%), penaliza levemente.
              if (stat.percentage > 5) bonuses += 10;
              else if (stat.percentage < 1) penalties += 5;
          }
      });

      return bonuses - penalties;
  },

  // Identifica o template de um jogo sugerido
  identifyGameTemplate(numbers: number[], draws: Draw[]): string {
      const last10 = draws.slice(-10).reverse();
      const composition = numbers.map(num => {
          const idx = last10.findIndex(d => d.dezenas.includes(num));
          return idx === -1 ? 0 : idx + 1; // 0 for Outside, 1-10 for inside
      });
      return StatsEngine.identifyTemplate(composition);
  },

  // Intelligent Game Generator (v3.1)
  generateGames(draws: Draw[]): GameCandidate[] {
    const scores = this.calculateNeuralScores(draws);
    const sumStats = StatsEngine.calculateSumStats(draws);
    const trios = ClusterEngine.analyzeTrios(draws);
    const gaps = PatternsEngine.analyzeGaps(draws);
    const patternData = AlertsEngine.calculatePatternData(draws);

    const sortedNumbers = Object.entries(scores)
      .sort((a, b) => b[1].total - a[1].total)
      .map(([n]) => parseInt(n));

    const bestPool = sortedNumbers.slice(0, 25);
    const criticalGaps = Object.entries(gaps)
      .filter(([_, g]) => g.isCritical)
      .map(([n]) => parseInt(n));

    const games: GameCandidate[] = [];

    // Identify common triggers in the pool for this generation session
    const identifyTriggers = (numbers: number[]) => {
        const triggers: string[] = [];
        const numSet = new Set(numbers);
        
        // 1. Critical Gaps (Individual Delays)
        const myCriticals = numbers.filter(n => gaps[n]?.isCritical);
        if (myCriticals.length > 0) {
            triggers.push(`Atraso Individual: ${myCriticals.join(', ')}`);
        }

        // Get full cluster data for alert validation
        const fullClusters = ClusterEngine.analyzeAllClusters(draws);
        
        // Helper to check if a cluster is in alert
        const isInAlert = (item: any) => 
            item && 
            item.currentDelay > item.avgExpected && 
            item.avgRealSpacing > 0 && 
            item.currentDelay > item.avgRealSpacing && 
            item.confidence >= 50;

        // 2. Alert Pairs (Duplas em Alerta)
        const alertPairs = fullClusters.pairs
            .filter((p: any) => {
                const pairNums = p.key.split('-').map(Number);
                return pairNums.every((n: number) => numSet.has(n)) && isInAlert(p);
            })
            .map((p: any) => p.key);

        if (alertPairs.length > 0) {
            triggers.push(`Duplas em Alerta: ${alertPairs.slice(0, 2).join(', ')}`);
        }

        // 3. Alert Trios (Trincas em Alerta)
        const alertTrios = fullClusters.trios
            .filter((t: any) => {
                const trioNums = t.key.split('-').map(Number);
                return trioNums.every((n: number) => numSet.has(n)) && isInAlert(t);
            })
            .map((t: any) => t.key);

        if (alertTrios.length > 0) {
            triggers.push(`Trincas em Alerta: ${alertTrios.slice(0, 2).join(', ')}`);
        }

        // 4. Triple Finals Alert (Finais Triplos)
        const endings: Record<number, number> = {};
        numbers.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
        const triosCount = Object.values(endings).filter(c => c >= 3).length;
        if (triosCount > 0) {
            const data = patternData['sameEnding3'];
            if (data && data.delays[triosCount] > parseFloat(data.avgIntervals[triosCount])) {
                triggers.push(`Finais Triplos em Alerta: ${triosCount} trincas`);
            }
        }

        return triggers;
    };

    // Identify non-alert/common historical patterns for transparency
    const identifyPatterns = (numbers: number[]) => {
        const patterns: string[] = [];
        const numSet = new Set(numbers);
        const fullClusters = ClusterEngine.analyzeAllClusters(draws);
        
        // 1. Common Pairs/Trios (Top Frequency, not necessarily alert)
        const commonPairs = fullClusters.pairs
            .filter((p: any) => {
                const pairNums = p.key.split('-').map(Number);
                return pairNums.every((n: number) => numSet.has(n)) && p.count >= 5; // Min frequency
            })
            .sort((a: any, b: any) => b.count - a.count)
            .map((p: any) => p.key);

        if (commonPairs.length > 0) patterns.push(`Duplas Históricas: ${commonPairs.slice(0, 3).join(', ')}`);

        // 2. Sequences (D2, D3)
        const sorted = [...numbers].sort((a,b) => a-b);
        const sequences: string[] = [];
        for (let i = 0; i < sorted.length - 1; i++) {
            if (sorted[i+1] - sorted[i] === 1) {
                if (i < sorted.length - 2 && sorted[i+2] - sorted[i+1] === 1) {
                    sequences.push(`${sorted[i]}-${sorted[i+1]}-${sorted[i+2]}`);
                    i += 2; // skip
                } else {
                    sequences.push(`${sorted[i]}-${sorted[i+1]}`);
                    i += 1; // skip
                }
            }
        }
        if (sequences.length > 0) patterns.push(`Sequências (D2/D3): ${sequences.join(', ')}`);

        return patterns;
    };

    const missing = CyclesEngine.getMissingInCycle(draws);
    const closedCycles = CyclesEngine.findClosedCycles(draws);
    const cycleStats = CyclesEngine.calculateCycleStats(closedCycles);
    const currentDrawsInCycle = draws.length - CyclesEngine.getCycleStartIdx(draws);
    const forceCycle = missing.length <= 5 || currentDrawsInCycle >= parseFloat(cycleStats.avgDuration) * 0.70;

    // STRATEGY 1: NEURAL MAX (Strict Recommended)
    const strategy1 = this.generateBalancedGame(
      bestPool, 
      sumStats.median, 
      '🧠 Neural Máximo',
      ['Uso rigoroso de padrões Recomendados', 'Equilíbrio Atômico v3.1', 'Nenhum Raro permitido sem alerta'],
      draws,
      patternData,
      forceCycle ? missing : []
    );
    strategy1.triggers = identifyTriggers(strategy1.numbers);
    strategy1.patterns = identifyPatterns(strategy1.numbers);
    games.push(strategy1);

    // STRATEGY 2: SYNERGY (Clusters in Alert)
    // Pivot from fixed Quadra to Dynamic Synergy
    const synergyNumbers = sortedNumbers.filter(n => {
        let count = 0;
        if (criticalGaps.includes(n)) count++;
        // Check if number is in any alert pair/trio
        const fullClusters = ClusterEngine.analyzeAllClusters(draws);
        const isInAlertCluster = [...fullClusters.pairs, ...fullClusters.trios].some(c => {
            const keys = c.key.split('-').map(Number);
            return keys.includes(n) && c.currentDelay > c.avgExpected;
        });
        if (isInAlertCluster) count++;
        return count >= 1;
    }).slice(0, 15);

    const strategy2 = this.generateBalancedGame(
      synergyNumbers.length >= 6 ? synergyNumbers : bestPool,
      sumStats.median,
      '🛡️ Sinergia de Alertas',
      ['Focado em números que resolvem múltiplos alertas', 'Máxima pressão estatística', 'Pivot de Clusters v3.1'],
      draws,
      patternData,
      forceCycle ? missing : []
    );
    strategy2.triggers = identifyTriggers(strategy2.numbers);
    strategy2.patterns = identifyPatterns(strategy2.numbers);
    games.push(strategy2);

    // STRATEGY 3: CYCLE BREAKER (Trio + Missing)
    const topTrioEntries = Object.entries(trios).sort((a,b) => b[1] - a[1]);
    const trioBase = topTrioEntries.length > 0 ? topTrioEntries[0][0].split('-').map(Number) : [];
    const strategy3Base = [...new Set([...trioBase, ...missing])].slice(0, 5);

    const strategy3 = this.fillGame(
      strategy3Base,
      bestPool,
      '⚡ Quebra de Ciclo',
      ['Prioriza o fechamento do ciclo atual', 'Inclusão obrigatória de dezenas faltantes', 'Equilíbrio entre tendências'],
      draws,
      patternData,
      forceCycle ? missing : []
    );
    strategy3.triggers = identifyTriggers(strategy3.numbers);
    strategy3.patterns = identifyPatterns(strategy3.numbers);
    games.push(strategy3);

    // STRATEGY 4: SURPRISE (Monte Carlo Pure)
    const strategy4 = this.generateBalancedGame(
      sortedNumbers.slice(-30).reverse(), // Foco em desvios e frio
      sumStats.median,
      '🎲 Monte Carlo Puro',
      ['Simulações de desvio padrão', 'Check Anti-Alienígena (Atômico)', 'Padrões recomendados garantidos'],
      draws,
      patternData,
      forceCycle ? missing : []
    );
    strategy4.triggers = identifyTriggers(strategy4.numbers);
    strategy4.patterns = identifyPatterns(strategy4.numbers);
    games.push(strategy4);

    return games;
  },

  // Helper: Generate a game that sums close to target + Strict Validation (v3.1)
  generateBalancedGame(pool: number[], targetSum: number, strategy: string, rationale: string[], draws: Draw[], patternData: any, missing: number[] = []): GameCandidate {
    let bestGame: number[] = [];
    let minDiff = Infinity;

    for (let i = 0; i < 300; i++) { 
        const shuffled = [...pool].sort(() => Math.random() - 0.5);
        const game = shuffled.slice(0, 6).sort((a,b) => a-b);
        
        // Regra v3.3: Inclusão obrigatória de faltante se missing for provido
        if (missing.length > 0 && !game.some(n => missing.includes(n))) continue;

        const sum = game.reduce((a,b) => a+b, 0);
        const diff = Math.abs(sum - targetSum);
        
        const atomicScore = this.validateAtomicStructure(game, draws);
        const gabaritoResult = this.validateGabaritoPatterns(game);
        const rarityPenalty = this.calculateRarityPenalty(game, draws, patternData);

        // v3.4: Inclui score de Gabaritos na avaliação
        const totalCost = diff + rarityPenalty - atomicScore - gabaritoResult.score; 
        
        if (totalCost < minDiff) {
            minDiff = totalCost;
            bestGame = game;
        }

        // Critério de parada: jogo ideal encontrado
        if (diff <= 5 && rarityPenalty === 0 && atomicScore >= 5 && gabaritoResult.score >= 40) break;
    }
    
    return { 
        numbers: bestGame.length > 0 ? bestGame : pool.slice(0, 6).sort((a,b) => a-b), 
        score: 99, 
        strategy, 
        rationale: rationale
    };
  },

  // Helper: Fill existing numbers to reach 6 + Strict Validation (v3.1)
  fillGame(base: number[], pool: number[], strategy: string, rationale: string[], draws: Draw[], patternData: any, missing: number[] = []): GameCandidate {
    let bestGame: number[] = [];
    let minPenalty = Infinity;

    for (let attempt = 0; attempt < 200; attempt++) {
        const game = new Set(base);
        const shuffledPool = [...pool].sort(() => Math.random() - 0.5);
        for (const n of shuffledPool) {
            if (game.size >= 6) break;
            game.add(n);
        }
        
        const gameArray = Array.from(game).sort((a,b) => a-b);

        // Regra v3.3: Inclusão obrigatória de faltante se missing for provido
        if (missing.length > 0 && !gameArray.some(n => missing.includes(n))) continue;

        const rarityPenalty = this.calculateRarityPenalty(gameArray, draws, patternData);
        const atomicScore = this.validateAtomicStructure(gameArray, draws);
        const gabaritoResult = this.validateGabaritoPatterns(gameArray);
        
        // v3.4: Inclui score de Gabaritos na avaliação
        const totalPenalty = rarityPenalty - atomicScore - gabaritoResult.score;

        if (totalPenalty < minPenalty) {
            minPenalty = totalPenalty;
            bestGame = gameArray;
        }

        // Critério de parada: jogo ideal encontrado
        if (rarityPenalty === 0 && atomicScore >= 5 && gabaritoResult.score >= 40) break;
    }
    
    return { 
        numbers: bestGame.length > 0 ? bestGame : base.slice(0, 6).sort((a,b) => a-b),
        score: 95,
        strategy,
        rationale: rationale
    };
  },

  // NEW: Calculate penalty for rare patterns unless they are in alert
  calculateRarityPenalty(numbers: number[], draws: Draw[], patternData: any): number {
      let penalty = 0;

      Object.keys(PATTERN_CONFIGS).forEach(id => {
          const config = PATTERN_CONFIGS[id];
          const data = patternData[id];
          if (!data) return;

          const val = config.getValue({ dezenas: numbers } as any, draws.length, draws);
          const isRecommended = config.recommended.includes(val);
          
          if (!isRecommended) {
              // It's RARE (Extra). Is it in alert?
              const delay = data.delays[val];
              const avg = parseFloat(data.avgIntervals[val]);
              const inAlert = !isNaN(avg) && delay > avg;

              if (!inAlert) {
                  penalty += 200; // MASSIVE penalty for Raros without alert
              }
          }
      });

      return penalty;
  }
};
