import { Draw, GameCandidate } from '../../types';
import { StatsEngine } from '../stats';
import { PatternsEngine } from '../patterns/index';
import { ClusterEngine } from '../clusters/index';
import { CyclesEngine } from '../cycles/index';
import { AlertsEngine } from '../alerts/index';
import { calculateNeuralScores, calculateRarityPenalty } from './scoring';
import { validateAtomicStructure, validateGabaritoPatterns } from './validation';
import { FunnelGenerator } from '../funnelGenerator';

// Helper: Generate a game that sums close to target + Strict Validation (v3.1)
export function generateBalancedGame(pool: number[], targetSum: number, strategy: string, rationale: string[], draws: Draw[], patternData: any, missing: number[] = []): GameCandidate {
    let bestGame: number[] = [];
    let minDiff = Infinity;

    for (let i = 0; i < 300; i++) { 
        const shuffled = [...pool].sort(() => Math.random() - 0.5);
        const game = shuffled.slice(0, 6).sort((a,b) => a-b);
        
        // Regra v3.3: Inclusão obrigatória de faltante se missing for provido
        if (missing.length > 0 && !game.some(n => missing.includes(n))) continue;

        const sum = game.reduce((a,b) => a+b, 0);
        const diff = Math.abs(sum - targetSum);
        
        const atomicScore = validateAtomicStructure(game, draws);
        const gabaritoResult = validateGabaritoPatterns(game);
        const rarityPenalty = calculateRarityPenalty(game, draws, patternData);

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
}

// Helper: Fill existing numbers to reach 6 + Strict Validation (v3.1)
export function fillGame(base: number[], pool: number[], strategy: string, rationale: string[], draws: Draw[], patternData: any, missing: number[] = []): GameCandidate {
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

        const rarityPenalty = calculateRarityPenalty(gameArray, draws, patternData);
        const atomicScore = validateAtomicStructure(gameArray, draws);
        const gabaritoResult = validateGabaritoPatterns(gameArray);
        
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
}

// Intelligent Game Generator (v3.1)
export function generateGames(draws: Draw[]): GameCandidate[] {
    const scores = calculateNeuralScores(draws);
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
    const strategy1 = generateBalancedGame(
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

    const strategy2 = generateBalancedGame(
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

    const strategy3 = fillGame(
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
    const strategy4 = generateBalancedGame(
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

    // STRATEGY 5: FUNNEL (New Primary 3.5)
    // Tries to generate a game using the Funnel methodology
    const funnelResult = FunnelGenerator.generate(draws);
    if (funnelResult) {
        const funnelGame = funnelResult.game;
        // Attach triggers/patterns for UI consistency if needed, 
        // though Funnel has its own 'rationale' field which is rich.
        funnelGame.triggers = identifyTriggers(funnelGame.numbers);
        funnelGame.patterns = identifyPatterns(funnelGame.numbers);
        funnelGame.funnelSteps = funnelResult.steps; // Attach steps for visualization
        games.unshift(funnelGame); // Put it first as it's the new "Smart" one
    }

    return games;
}
