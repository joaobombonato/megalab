import { Draw } from "../../types";

// Calcula estatísticas do funil dinamicamente usando PATTERN_CONFIGS
export function calculateFunnelStats(draws: Draw[], patternConfigs: Record<string, any>) {
    // Total Combinations
    const TOTAL_COMBINATIONS = 50063860;
    
    if (!draws || draws.length === 0 || !patternConfigs) {
        return {
        total: TOTAL_COMBINATIONS,
        steps: [],
        finalPool: TOTAL_COMBINATIONS,
        probabilities: { sena: 1/TOTAL_COMBINATIONS, quina: 1/(TOTAL_COMBINATIONS/6), quadra: 1/(TOTAL_COMBINATIONS/15) }
        };
    }
    
    // Order of patterns in the funnel
    const FUNNEL_ORDER = [
        'sum', 'odds', 'primes', 'fibonacci', 'mult3', 'frame', 
        'repeated', 'zeros', 'sameEnding', 'consecutive', 'insideOutside',
        'sameEnding3', 'emptyLines', 'emptyCols', 'emptyQuads'
    ];

    // Calculate cascaded reduction
    let currentPool = TOTAL_COMBINATIONS;
    const steps = FUNNEL_ORDER.map(key => {
        const config = patternConfigs[key];
        if (!config) return null;

        // Calculate distribution
        const distrib = config.getDistrib(draws);
        const total = Object.values(distrib).reduce((a: number, b: any) => a + b, 0) as number;
        
        // Sum coverage of recommended values
        let recCount = 0;
        config.recommended.forEach((val: any) => {
        recCount += distrib[String(val)] || 0;
        });
        
        const coverage = total > 0 ? recCount / total : 0;
        
        // Apply reduction
        const kept = Math.round(currentPool * coverage);
        currentPool = kept;
        
        // Format label with recommended values
        const recStr = config.recommended.join('-');
        return {
        label: `${config.name} (${recStr})`,
        coverage,
        remaining: currentPool,
        };
    }).filter(Boolean);

    return {
        total: TOTAL_COMBINATIONS,
        steps,
        finalPool: currentPool,
        probabilities: {
        sena: 1 / currentPool,
        quina: 1 / (currentPool / 6),
        quadra: 1 / (currentPool / 15),
        },
    };
}
