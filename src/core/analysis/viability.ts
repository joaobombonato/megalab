import { Draw } from '../../types';

export type TierType = 'ouro' | 'prata' | 'bronze' | 'raro' | 'rarissimo';

export interface PatternTier {
    pattern: string;
    count: number;
    pct: number;
    tier: TierType;
    rank: number;
}

export interface RankingViabilityResult {
    name: string;
    theoreticalPossibilities: number;
    observedPossibilities: number;
    saturation: string;
    tierCounts: {
        ouro: number;
        prata: number;
        bronze: number;
        raro: number;
        rarissimo: number;
    };
    tierCoverage: {
        ouro: string;
        ouroPlata: string;
        ouroPrataBronze: string;
    };
    isViableFilter: boolean;
    recommendation: string;
    alertEnabled: boolean;
    alertTiers: TierType[];
    patternTiers: PatternTier[];
}

const Q1 = [1,2,3,4,5,11,12,13,14,15,21,22,23,24,25];
const Q2 = [6,7,8,9,10,16,17,18,19,20,26,27,28,29,30];
const Q3 = [31,32,33,34,35,41,42,43,44,45,51,52,53,54,55];
const Q4 = [36,37,38,39,40,46,47,48,49,50,56,57,58,59,60];

export const QUADRANT_SETS = { Q1, Q2, Q3, Q4 };

function classifyByPosition(patterns: Record<string, number>, total: number): PatternTier[] {
    const sorted = Object.entries(patterns).sort((a, b) => b[1] - a[1]);
    let cumPct = 0;
    const result: PatternTier[] = [];
    
    sorted.forEach(([pattern, count], idx) => {
        const pct = (count / total) * 100;
        cumPct += pct;
        let tier: TierType;
        if (cumPct <= 40) tier = 'ouro';
        else if (cumPct <= 70) tier = 'prata';
        else if (cumPct <= 90) tier = 'bronze';
        else if (cumPct <= 98) tier = 'raro';
        else tier = 'rarissimo';
        result.push({ pattern, count, pct, tier, rank: idx + 1 });
    });
    return result;
}

function calculateTierStats(patternTiers: PatternTier[], total: number) {
    const tierCounts = { ouro: 0, prata: 0, bronze: 0, raro: 0, rarissimo: 0 };
    const tierSums = { ouro: 0, prata: 0, bronze: 0, raro: 0, rarissimo: 0 };
    
    patternTiers.forEach(p => {
        tierCounts[p.tier]++;
        tierSums[p.tier] += p.count;
    });
    
    return {
        tierCounts,
        tierCoverage: {
            ouro: ((tierSums.ouro / total) * 100).toFixed(1) + '%',
            ouroPlata: (((tierSums.ouro + tierSums.prata) / total) * 100).toFixed(1) + '%',
            ouroPrataBronze: (((tierSums.ouro + tierSums.prata + tierSums.bronze) / total) * 100).toFixed(1) + '%'
        }
    };
}

function analyzeZonePatterns(draws: Draw[]): RankingViabilityResult {
    const patterns: Record<string, number> = {};
    draws.forEach(d => {
        const zones = [false,false,false,false,false,false];
        d.dezenas.forEach(n => {
            zones[Math.floor((n-1)/10)] = true;
        });
        const key = zones.map((z, i) => z ? `Z${i+1}` : null).filter(Boolean).join(',');
        patterns[key] = (patterns[key] || 0) + 1;
    });
    const total = draws.length;
    const patternTiers = classifyByPosition(patterns, total);
    const { tierCounts, tierCoverage } = calculateTierStats(patternTiers, total);
    return {
        name: 'Padrões de Zonas',
        theoreticalPossibilities: 63,
        observedPossibilities: Object.keys(patterns).length,
        saturation: ((Object.keys(patterns).length / 63) * 100).toFixed(1) + '%',
        tierCounts,
        tierCoverage,
        isViableFilter: true,
        recommendation: 'EXCELENTE - Usar como filtro primário',
        alertEnabled: true,
        alertTiers: ['ouro'],
        patternTiers
    };
}

function analyzeRowGabaritos(draws: Draw[]): RankingViabilityResult {
    const patterns: Record<string, number> = {};
    draws.forEach(d => {
        const rows = [0,0,0,0,0,0];
        d.dezenas.forEach(n => rows[Math.floor((n-1)/10)]++);
        const key = rows.join('');
        patterns[key] = (patterns[key] || 0) + 1;
    });
    const total = draws.length;
    const patternTiers = classifyByPosition(patterns, total);
    const { tierCounts, tierCoverage } = calculateTierStats(patternTiers, total);
    return {
        name: 'Gabaritos de Linhas (G6)',
        theoreticalPossibilities: 462,
        observedPossibilities: Object.keys(patterns).length,
        saturation: ((Object.keys(patterns).length / 462) * 100).toFixed(1) + '%',
        tierCounts,
        tierCoverage,
        isViableFilter: true,
        recommendation: 'BOM - Usar como filtro, SEM alertas (ratio muito alto)',
        alertEnabled: false,
        alertTiers: [],
        patternTiers
    };
}

function analyzeColumnGabaritos(draws: Draw[]): RankingViabilityResult {
    const patterns: Record<string, number> = {};
    draws.forEach(d => {
        const cols = Array(10).fill(0);
        d.dezenas.forEach(n => {
            const lastDigit = n % 10;
            cols[lastDigit === 0 ? 9 : lastDigit - 1]++;
        });
        const key = cols.join('');
        patterns[key] = (patterns[key] || 0) + 1;
    });
    const total = draws.length;
    const patternTiers = classifyByPosition(patterns, total);
    const { tierCounts, tierCoverage } = calculateTierStats(patternTiers, total);
    return {
        name: 'Gabaritos de Colunas',
        theoreticalPossibilities: 5005,
        observedPossibilities: Object.keys(patterns).length,
        saturation: ((Object.keys(patterns).length / 5005) * 100).toFixed(1) + '%',
        tierCounts,
        tierCoverage,
        isViableFilter: false,
        recommendation: 'BAIXO - Saturação muito baixa, ignorar na geração',
        alertEnabled: false,
        alertTiers: [],
        patternTiers
    };
}

function analyzeQuadrantGabaritos(draws: Draw[]): RankingViabilityResult {
    const patterns: Record<string, number> = {};
    draws.forEach(d => {
        const q = [0,0,0,0];
        d.dezenas.forEach(n => {
            if (Q1.includes(n)) q[0]++;
            else if (Q2.includes(n)) q[1]++;
            else if (Q3.includes(n)) q[2]++;
            else if (Q4.includes(n)) q[3]++;
        });
        const key = q.join('-');
        patterns[key] = (patterns[key] || 0) + 1;
    });
    const total = draws.length;
    const patternTiers = classifyByPosition(patterns, total);
    const { tierCounts, tierCoverage } = calculateTierStats(patternTiers, total);
    return {
        name: 'Gabaritos de Quadrantes',
        theoreticalPossibilities: 84,
        observedPossibilities: Object.keys(patterns).length,
        saturation: ((Object.keys(patterns).length / 84) * 100).toFixed(1) + '%',
        tierCounts,
        tierCoverage,
        isViableFilter: true,
        recommendation: 'EXCELENTE - Saturado, usar como filtro primário com alertas',
        alertEnabled: true,
        alertTiers: ['ouro', 'prata'],
        patternTiers
    };
}

export function getPatternTier(ranking: RankingViabilityResult, pattern: string): TierType | null {
    const found = ranking.patternTiers.find(p => p.pattern === pattern);
    return found ? found.tier : null;
}

export function shouldAlert(ranking: RankingViabilityResult, pattern: string): boolean {
    if (!ranking.alertEnabled) return false;
    const tier = getPatternTier(ranking, pattern);
    if (!tier) return false;
    return ranking.alertTiers.includes(tier);
}

export function analyzeRankingViability(draws: Draw[]): {
    summary: string;
    rankings: RankingViabilityResult[];
    conclusion: string;
} {
    const rankings = [
        analyzeZonePatterns(draws),
        analyzeRowGabaritos(draws),
        analyzeColumnGabaritos(draws),
        analyzeQuadrantGabaritos(draws)
    ];
    const viableCount = rankings.filter(r => r.isViableFilter).length;
    return {
        summary: `Análise de ${draws.length} sorteios - ${viableCount}/${rankings.length} rankings viáveis como filtros`,
        rankings,
        conclusion: 'Usar Zonas, Linhas e Quadrantes como filtros. Alertas apenas para Zonas (Ouro) e Quadrantes (Ouro+Prata).'
    };
}

export function printViabilityReport(draws: Draw[]): void {
    const result = analyzeRankingViability(draws);
    console.log('\n=== RELATÓRIO DE VIABILIDADE DE FILTROS ===\n');
    console.log(result.summary);
    console.log('\n' + '='.repeat(60) + '\n');
    result.rankings.forEach(r => {
        console.log(`📊 ${r.name}`);
        console.log(`   Teórico: ${r.theoreticalPossibilities} | Observado: ${r.observedPossibilities} | Saturação: ${r.saturation}`);
        console.log(`   Tiers: Ouro=${r.tierCounts.ouro}, Prata=${r.tierCounts.prata}, Bronze=${r.tierCounts.bronze}`);
        console.log(`   Cobertura O+P+B: ${r.tierCoverage.ouroPrataBronze}`);
        console.log(`   Alertas: ${r.alertEnabled ? r.alertTiers.join(', ') : 'Desabilitado'}`);
        console.log(`   ${r.isViableFilter ? '✅' : '⚠️'} ${r.recommendation}`);
        console.log('');
    });
    console.log('='.repeat(60));
    console.log(`\n${result.conclusion}\n`);
}
