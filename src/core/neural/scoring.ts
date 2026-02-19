import { Draw, NeuralScore } from '../../types';
import { StatsEngine } from '../stats/index';
import { PatternsEngine } from '../patterns/index';
import { CyclesEngine } from '../cycles/index';
import { PATTERN_CONFIGS } from '../alerts/index';
import { runMonteCarlo } from './monte-carlo';

// THE GLOBAL SCORING FUNCTION
export function calculateNeuralScores(draws: Draw[]): NeuralScore {
    const frequencies = StatsEngine.calculateFrequencies(draws);
    const heatMap = PatternsEngine.calculateHeatIndex(draws);
    const gaps = PatternsEngine.analyzeGaps(draws);
    const monteCarlo = runMonteCarlo(draws);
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
}

// Calculate penalty for rare patterns unless they are in alert
export function calculateRarityPenalty(numbers: number[], draws: Draw[], patternData: any): number {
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
