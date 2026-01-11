/**
 * Análise de Viabilidade dos Rankings como Filtros
 * 
 * Este script calcula:
 * 1. Possibilidades TEÓRICAS para cada ranking
 * 2. Possibilidades que JÁ OCORRERAM nos sorteios
 * 3. Cobertura % por tier (Ouro/Prata/Bronze)
 * 
 * Executar: Importar e chamar analyzeRankingViability(draws)
 */

import { Draw } from '../types';

export interface RankingViabilityResult {
    name: string;
    theoreticalPossibilities: number;
    observedPossibilities: number;
    saturation: string; // % de saturação (observado/teórico)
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
}

// Constantes para os quadrantes
const Q1 = [1,2,3,4,5,11,12,13,14,15,21,22,23,24,25];
const Q2 = [6,7,8,9,10,16,17,18,19,20,26,27,28,29,30];
const Q3 = [31,32,33,34,35,41,42,43,44,45,51,52,53,54,55];
const Q4 = [36,37,38,39,40,46,47,48,49,50,56,57,58,59,60];

// Quadrantes combinados para verificação
export const QUADRANT_SETS = { Q1, Q2, Q3, Q4 };

// Valores teóricos de partições (para referência):
// - Linhas (G6): 462 partições de 6 em 6 partes
// - Colunas: 5005 partições de 6 em 10 partes  
// - Quadrantes: 84 partições de 6 em 4 partes

/**
 * Análise do Ranking de Padrões de Zonas
 */
function analyzeZonePatterns(draws: Draw[]): RankingViabilityResult {
    const patterns: Record<string, number> = {};
    
    draws.forEach(d => {
        const zones = [false,false,false,false,false,false];
        d.dezenas.forEach(n => {
            zones[Math.floor((n-1)/10)] = true;
        });
        const key = zones.map((z, i) => z ? `${(i*10)+1}-${(i+1)*10}` : null).filter(Boolean).join(', ');
        patterns[key] = (patterns[key] || 0) + 1;
    });

    const sorted = Object.entries(patterns).sort((a,b) => b[1] - a[1]);
    const total = draws.length;
    
    // Classificar por frequência %
    let ouro = 0, prata = 0, bronze = 0, raro = 0, rarissimo = 0;
    let ouroSum = 0, prataSum = 0, bronzeSum = 0;
    
    sorted.forEach(([_key, count]) => {
        const pct = (count / total) * 100;
        if (pct >= 4) { ouro++; ouroSum += count; }
        else if (pct >= 2) { prata++; prataSum += count; }
        else if (pct >= 1) { bronze++; bronzeSum += count; }
        else if (pct >= 0.5) { raro++; }
        else { rarissimo++; }
    });

    const theoretical = 63; // 2^6 - 1 combinações de presença
    const observed = Object.keys(patterns).length;
    
    return {
        name: 'Padrões de Zonas',
        theoreticalPossibilities: theoretical,
        observedPossibilities: observed,
        saturation: ((observed / theoretical) * 100).toFixed(1) + '%',
        tierCounts: { ouro, prata, bronze, raro, rarissimo },
        tierCoverage: {
            ouro: ((ouroSum / total) * 100).toFixed(1) + '%',
            ouroPlata: (((ouroSum + prataSum) / total) * 100).toFixed(1) + '%',
            ouroPrataBronze: (((ouroSum + prataSum + bronzeSum) / total) * 100).toFixed(1) + '%'
        },
        isViableFilter: true,
        recommendation: 'EXCELENTE - Usar como filtro primário'
    };
}

/**
 * Análise do Ranking de Gabaritos de Linhas (G6)
 */
function analyzeRowGabaritos(draws: Draw[]): RankingViabilityResult {
    const patterns: Record<string, number> = {};
    
    draws.forEach(d => {
        const rows = [0,0,0,0,0,0];
        d.dezenas.forEach(n => rows[Math.floor((n-1)/10)]++);
        const key = rows.join('');
        patterns[key] = (patterns[key] || 0) + 1;
    });

    const sorted = Object.entries(patterns).sort((a,b) => b[1] - a[1]);
    const total = draws.length;
    
    // Classificar por linhas vazias (vácuo estratégico)
    let ouro = 0, prata = 0, bronze = 0, raro = 0, rarissimo = 0;
    let ouroSum = 0, prataSum = 0, bronzeSum = 0;
    
    sorted.forEach(([key, count]) => {
        const zeros = (key.match(/0/g) || []).length;
        if (zeros === 1 || zeros === 2) { ouro++; ouroSum += count; }
        else if (zeros === 0) { prata++; prataSum += count; }
        else if (zeros === 3) { bronze++; bronzeSum += count; }
        else if (zeros === 4) { raro++; }
        else { rarissimo++; }
    });

    const theoretical = 462; // Partições de 6 em 6 partes
    const observed = Object.keys(patterns).length;
    
    return {
        name: 'Gabaritos de Linhas (G6)',
        theoreticalPossibilities: theoretical,
        observedPossibilities: observed,
        saturation: ((observed / theoretical) * 100).toFixed(1) + '%',
        tierCounts: { ouro, prata, bronze, raro, rarissimo },
        tierCoverage: {
            ouro: ((ouroSum / total) * 100).toFixed(1) + '%',
            ouroPlata: (((ouroSum + prataSum) / total) * 100).toFixed(1) + '%',
            ouroPrataBronze: (((ouroSum + prataSum + bronzeSum) / total) * 100).toFixed(1) + '%'
        },
        isViableFilter: true,
        recommendation: 'BOM - Usar como filtro primário (1-2 linhas vazias = ideal)'
    };
}

/**
 * Análise do Ranking de Gabaritos de Colunas
 */
function analyzeColumnGabaritos(draws: Draw[]): RankingViabilityResult {
    const patterns: Record<string, number> = {};
    
    draws.forEach(d => {
        const cols = Array(10).fill(0);
        d.dezenas.forEach(n => {
            const lastDigit = n % 10;
            cols[lastDigit === 0 ? 9 : lastDigit - 1]++;
        });
        const key = cols.join('-');
        patterns[key] = (patterns[key] || 0) + 1;
    });

    const sorted = Object.entries(patterns).sort((a,b) => b[1] - a[1]);
    const total = draws.length;
    
    // Classificar por colunas vazias
    let ouro = 0, prata = 0, bronze = 0, raro = 0, rarissimo = 0;
    let ouroSum = 0, prataSum = 0, bronzeSum = 0;
    
    sorted.forEach(([key, count]) => {
        const zeros = (key.match(/0/g) || []).length;
        if (zeros === 4 || zeros === 5) { ouro++; ouroSum += count; }
        else if (zeros === 3 || zeros === 6) { prata++; prataSum += count; }
        else if (zeros === 2 || zeros === 7) { bronze++; bronzeSum += count; }
        else if (zeros === 1 || zeros === 8) { raro++; }
        else { rarissimo++; }
    });

    const theoretical = 5005; // Partições de 6 em 10 partes
    const observed = Object.keys(patterns).length;
    
    return {
        name: 'Gabaritos de Colunas',
        theoreticalPossibilities: theoretical,
        observedPossibilities: observed,
        saturation: ((observed / theoretical) * 100).toFixed(1) + '%',
        tierCounts: { ouro, prata, bronze, raro, rarissimo },
        tierCoverage: {
            ouro: ((ouroSum / total) * 100).toFixed(1) + '%',
            ouroPlata: (((ouroSum + prataSum) / total) * 100).toFixed(1) + '%',
            ouroPrataBronze: (((ouroSum + prataSum + bronzeSum) / total) * 100).toFixed(1) + '%'
        },
        isViableFilter: observed < 2000,
        recommendation: observed < 2000 
            ? 'MODERADO - Usar como validação secundária' 
            : 'BAIXO - Muitas possibilidades, usar só para validação'
    };
}

/**
 * Análise do Ranking de Gabaritos de Quadrantes
 */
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

    const sorted = Object.entries(patterns).sort((a,b) => b[1] - a[1]);
    const total = draws.length;
    
    // Classificar por frequência %
    let ouro = 0, prata = 0, bronze = 0, raro = 0, rarissimo = 0;
    let ouroSum = 0, prataSum = 0, bronzeSum = 0;
    
    sorted.forEach(([_key, count]) => {
        const pct = (count / total) * 100;
        if (pct >= 10) { ouro++; ouroSum += count; }
        else if (pct >= 5) { prata++; prataSum += count; }
        else if (pct >= 2) { bronze++; bronzeSum += count; }
        else if (pct >= 1) { raro++; }
        else { rarissimo++; }
    });

    const theoretical = 84; // Partições de 6 em 4 partes
    const observed = Object.keys(patterns).length;
    
    return {
        name: 'Gabaritos de Quadrantes',
        theoreticalPossibilities: theoretical,
        observedPossibilities: observed,
        saturation: ((observed / theoretical) * 100).toFixed(1) + '%',
        tierCounts: { ouro, prata, bronze, raro, rarissimo },
        tierCoverage: {
            ouro: ((ouroSum / total) * 100).toFixed(1) + '%',
            ouroPlata: (((ouroSum + prataSum) / total) * 100).toFixed(1) + '%',
            ouroPrataBronze: (((ouroSum + prataSum + bronzeSum) / total) * 100).toFixed(1) + '%'
        },
        isViableFilter: true,
        recommendation: 'EXCELENTE - Saturado, usar como filtro primário'
    };
}

/**
 * Função principal que analisa todos os rankings
 */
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
        conclusion: viableCount >= 3 
            ? 'RECOMENDAÇÃO: Usar Zonas, Linhas e Quadrantes como filtros primários para geração de jogos.'
            : 'ATENÇÃO: Revisar critérios de classificação dos rankings.'
    };
}

/**
 * Exibe relatório formatado no console
 */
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
        console.log(`   ${r.isViableFilter ? '✅' : '⚠️'} ${r.recommendation}`);
        console.log('');
    });
    
    console.log('='.repeat(60));
    console.log(`\n${result.conclusion}\n`);
}
