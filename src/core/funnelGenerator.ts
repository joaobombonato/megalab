
import { Draw, FunnelResult, FunnelStep } from '../types';
import { ZONE_ORDER, ZONES } from './distribution/index';
import { StatsEngine } from './stats/index';
import { validateAtomicStructure, validateGabaritoPatterns } from './neural/validation';

export const FunnelGenerator = {
    generate(draws: Draw[], strategyName: string = 'Funil Inteligente'): FunnelResult | null {
        const steps: FunnelStep[] = [];
        let currentPool = Array.from({ length: 60 }, (_, i) => i + 1);

        // --- STEP 1: ZONE ELIMINATION (TREND BASED) ---
        // Analyze recent trends (last 12) for Hit/Miss patterns
        const trends = analyzeZoneTrends(draws.slice(-15));
        
        // Strategy: Eliminate 2 main zones + Zone 60 (if weak)
        // Sort by "Likelihood to Fail" (descending)
        const sortedTrends = [...trends].sort((a, b) => b.missScore - a.missScore);

        // Always identify Zone 60 stats separately
        const zone60Trend = trends.find(t => t.zone === 'Zone 60'); // Assuming naming convention 'Zone 60' or check distribution file
        
        // Select top 2 regular zones (excluding 60 for now to ensure we pick "Lines")
        // We filter out 60 from the main candidates to ensure we hit the "2 Empty Lines" target with big zones
        const candidates = sortedTrends.filter(t => !t.zone.includes('60') && !t.zone.includes('Zone 60'));
        
        // Pick top 2 failures
        const zonesToEliminate = [candidates[0], candidates[1]];
        
        // Check if Zone 60 should also be eliminated
        // V3: Aggressive elimination. Default to Eliminate UNLESS it's "Hot" (Hit recently)
        // If missScore is High (>10), eliminate. If it came last draw (recent=1), maybe keep? 
        // User strategy: "geralmente elimino... pois é composta de 1 numero apenas".
        // Let's eliminate if it didn't hit in the very last draw OR if trend says fail.
        const z60RecentHit = draws[draws.length-1].dezenas.includes(60);
        if (!z60RecentHit || (zone60Trend && zone60Trend.missScore > 0)) {
             if (zone60Trend) {
                 zone60Trend.reason = zone60Trend.reason || "Estratégia Padrão (Z60)";
                 zonesToEliminate.push(zone60Trend);
             }
        }

        const eliminatedNames = zonesToEliminate.map(z => z.zone);
        const eliminatedNumbers: number[] = [];

        // Apply elimination
        zonesToEliminate.forEach(z => {
            const numbersInZone = currentPool.filter(n => ZONES[z.zone](n));
            eliminatedNumbers.push(...numbersInZone);
            currentPool = currentPool.filter(n => !ZONES[z.zone](n));
        });

        steps.push({
            stage: 'zones',
            inputSize: 60,
            outputSize: currentPool.length,
            description: `Zonas Eliminadas: ${eliminatedNames.join(', ')}`,
            eliminated: eliminatedNumbers,
            details: zonesToEliminate.map(z => `Zona ${z.zone}: ${z.reason} (Score: ${z.missScore})`)
        });

        // --- STEP 2: INSIDE/OUTSIDE SEPARATION ---
        const last10 = draws.slice(-10);
        const insideSet = new Set<number>();
        last10.forEach(d => d.dezenas.forEach(n => insideSet.add(n)));

        // Split current pool (already filtered by zones)
        const insidePool = currentPool.filter(n => insideSet.has(n));
        const outsidePool = currentPool.filter(n => !insideSet.has(n));

        steps.push({
            stage: 'inside_out',
            inputSize: currentPool.length,
            outputSize: currentPool.length,
            description: `Separação: Dentro (${insidePool.length}) / Fora (${outsidePool.length})`,
            details: [
                `Pool Dentro: ${insidePool.join(', ')}`,
                `Pool Fora: ${outsidePool.join(', ')}`
            ]
        });

        // --- STEP 3 & 4: SELECTION (Inside & Outside) ---
        // Target: Balance roughly 50/50 or 40/60
        let bestGame: number[] = [];
        let bestScore = -Infinity;
        let bestBreakdown = { inside: 0, outside: 0 };
        let bestIssues: string[] = [];
        
        // Frequency map for weighting
        const freqMap = StatsEngine.calculateFrequencies(draws.slice(-100)); // Last 100 draws freq

        // Try multiple combinations
        for (let i = 0; i < 2000; i++) {
            // Randomize split: mostly 2-4 inside
            const rand = Math.random();
            const insideCount = rand < 0.3 ? 2 : (rand < 0.7 ? 3 : 4);
            const outsideCount = 6 - insideCount;

            const selectedInside = this.weightedRandomSelect(insidePool, insideCount, freqMap);
            const selectedOutside = this.weightedRandomSelect(outsidePool, outsideCount, freqMap);
            
            const game = [...selectedInside, ...selectedOutside].sort((a, b) => a - b);

            if (new Set(game).size !== 6) continue;

            const scoreRes = this.scoreGame(game, draws);
            
            if (scoreRes.score > bestScore) {
                bestScore = scoreRes.score;
                bestGame = game;
                bestBreakdown = { inside: insideCount, outside: outsideCount };
                bestIssues = scoreRes.issues;
            }
            
            // Early exit if perfect score
            if (bestScore >= 98) break; 
        }

        if (bestGame.length !== 6) return null;

        steps.push({
            stage: 'selection',
            inputSize: currentPool.length,
            outputSize: 6,
            description: `Seleção: ${bestBreakdown.inside} Dentro / ${bestBreakdown.outside} Fora`,
            selected: bestGame,
            details: [
                `Números: ${bestGame.join(', ')}`,
                `Score Provisório: ${bestScore}`,
                ...bestIssues.slice(0, 3).map(i => `ℹ️ ${i}`)
            ]
        });

        // --- STEP 5: VALIDATION & FINAL WRAP ---
        // Double check atomic structure
        const atomicVal = validateAtomicStructure(bestGame, draws);
        
        // Adjust final score slightly based on atomic
        const finalScore = Math.min(99, Math.max(0, bestScore + (atomicVal / 2)));

        steps.push({
            stage: 'validation',
            inputSize: 6,
            outputSize: 6,
            description: `Validação Estrutural: Score ${Math.round(finalScore)}%`,
            details: [
                atomicVal < 0 ? '⚠️ Estrutura Atômica Incomum' : '✅ Estrutura Atômica Sólida',
                `Filtros Avançados Aplicados`
            ]
        });

        return {
            game: {
                numbers: bestGame,
                score: Math.round(finalScore),
                strategy: strategyName,
                rationale: [
                    steps[0].description,
                    steps[1].description,
                    steps[2].description,
                    `Score Final: ${Math.round(finalScore)}%`
                ]
            },
            steps
        };
    },

    weightedRandomSelect(pool: number[], count: number, weights: Record<number, number>): number[] {
        if (pool.length <= count) return pool;
        const selected = new Set<number>();
        const poolCopy = [...pool];

        // Tournament selection with bias
        while (selected.size < count && poolCopy.length > 0) {
            let candidates: number[] = [];
            // Sample size 2-3
            for(let k=0; k<3; k++) {
                if(poolCopy.length === 0) break;
                const idx = Math.floor(Math.random() * poolCopy.length);
                candidates.push(poolCopy[idx]);
            }
            
            // Sort by weight: preference to higher freq
            candidates.sort((a,b) => (weights[b] || 0) - (weights[a] || 0));
            
            // 70% chance to pick best, 30% runner up (to allow some variance)
            const winner = Math.random() < 0.7 ? candidates[0] : (candidates[1] || candidates[0]);
            
            if (winner) {
                selected.add(winner);
                poolCopy.splice(poolCopy.indexOf(winner), 1);
            }
        }
        
        return Array.from(selected);
    },

    scoreGame(game: number[], _draws: Draw[]): { score: number, issues: string[] } {
        let score = 70; // Base score
        const issues: string[] = [];
        const sum = game.reduce((a, b) => a + b, 0);

        // 1. Sum Check (135-227 ideal)
        if (sum >= 135 && sum <= 227) score += 5;
        else { score -= 15; issues.push(`Soma ruim: ${sum}`); }

        // 2. Odd/Even (Odd 2,3,4)
        const odds = game.filter(n => n % 2 !== 0).length;
        if (odds >= 2 && odds <= 4) score += 5;
        else { score -= 15; issues.push(`Ímpares: ${odds}`); }
        
        // 3. Primes (1-3)
        const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
        const primesCount = game.filter(n => primes.includes(n)).length;
        if (primesCount >= 1 && primesCount <= 3) score += 5;
        else { score -= 5; issues.push(`Primos: ${primesCount}`); }

        // 4. Consecutive (Max 1 pair)
        let consec = 0;
        for(let i=0; i<game.length-1; i++) {
            if(game[i+1] - game[i] === 1) consec++;
        }
        if (consec <= 1) score += 5;
        else { score -= 10; issues.push(`Consecutivos: ${consec}`); }

        // 5. Fibonacci (0-3)
        const fib = [1, 2, 3, 5, 8, 13, 21, 34, 55];
        const fibCount = game.filter(n => fib.includes(n)).length;
        if (fibCount <= 3) score += 5;
        else { score -= 5; issues.push(`Fibonacci: ${fibCount}`); }

        // 6. Multiples of 3 (1-3)
        const mult3 = game.filter(n => n % 3 === 0).length;
        if (mult3 >= 1 && mult3 <= 3) score += 5;
        else { score -= 5; issues.push(`Múltiplos de 3: ${mult3}`); }

        // 7. Frame (Moldura)
        // Top Row (1-10), Bottom Row (51-60), Left Col (End 1), Right Col (End 0)
        const frameCount = game.filter(n => n <= 10 || n >= 51 || n % 10 === 1 || n % 10 === 0).length;
        // Ideal: 2-4 numbers on frame (given it's 28 numbers vs 32 inner)
        if (frameCount >= 1 && frameCount <= 5) score += 5; // Loose constraint to avoid over-filtering
        else { score -= 5; issues.push(`Moldura: ${frameCount}`); }
        
        // --- Gabarito Patterns (Columns/Quadrants) ---
        // This is THE most important structural check
        const gabarito = validateGabaritoPatterns(game);
        if (gabarito.score >= 80) score += 10;
        else { 
            score -= (100 - gabarito.score) / 2; 
            issues.push(...gabarito.issues); 
        }

        return { score, issues };
    }
};

// Helper: Analyze trends (Hit/Miss sequences) to predict failures
function analyzeZoneTrends(draws: Draw[]): { zone: string, missScore: number, reason: string }[] {
    const sequenceLength = 10;
    const history = draws.slice(-sequenceLength);
    
    return ZONE_ORDER.map(zoneName => {
        let missScore = 0;
        let debugReason = [];

        // 1. Build Sequence (Right is most recent)
        // 1 = Hit, 0 = Miss
        const sequence = history.map(d => {
            const hasNumber = d.dezenas.some(n => ZONES[zoneName](n));
            return hasNumber ? 1 : 0;
        });

        const recent = sequence[sequence.length - 1]; // Last draw result
        // const previous = sequence[sequence.length - 2]; 

        // 2. Short-term Pattern Matching
        
        // Pattern: "Came 2, Failed 2, Came 2" -> Predict Fail
        // Look for [1,1,0,0,1,1] end pattern
        if (sequence.slice(-6).join('') === '110011') {
            missScore += 40;
            debugReason.push("Padrão 2-2-2 detectado");
        }
        
        // Pattern: "Oscillation" 0,1,0,1,0,1 -> Next 0?
        if (sequence.slice(-4).join('') === '0101') {
            missScore += 30;
            debugReason.push("Oscilação detectada");
        }

        // 3. Repeat Last State check
        // If last was Hit (1), and in this zone, Hits are usually singleton?
        // Check "Burstiness": How often do we have 11 vs 10?
        let singleHits = 0;
        let doubleHits = 0;
        for(let i=0; i<sequence.length-1; i++) {
            if (sequence[i] === 1) {
                if (sequence[i+1] === 0) singleHits++;
                else doubleHits++;
            }
        }
        
        if (recent === 1) {
            // Last was a Hit. Will it fade?
            if (singleHits > doubleHits) {
                missScore += 20; // Usually fails after 1 hit
                debugReason.push("Tendência de Hit Único");
            } else {
                missScore -= 10; // Usually streaks
            }
        } else {
            // Last was Miss. Will it continue?
            const missStreak = sequence.reverse().findIndex(x => x === 1); // 0,0,0...
            if (missStreak >= 2) {
                missScore -= 10; // Due for a hit? Or dead?
                // If "Cold Zone" logic applies
            }
        }

        // Data from user: "10-19: H M M M H H M M H H" -> Next M
        // Our seq: ...110011 -> Matches 2-2-2 pattern above (+40)

        // General Frequency penalty/bonus
        const freq = sequence.filter(x => x === 1).length;
        if (freq > 7) missScore += 15; // Too hot, must cool
        if (freq < 2) missScore -= 15; // Too cold, must return

        return {
            zone: zoneName,
            missScore: Math.max(0, missScore),
            reason: debugReason.length > 0 ? debugReason.join(', ') : 'Análise de Padrão'
        };
    });
}
