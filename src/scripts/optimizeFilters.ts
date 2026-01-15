/**
 * OTIMIZADOR DE FILTROS - Encontrar parâmetros ótimos para todos os 15 filtros
 * Executa: npx ts-node src/scripts/optimizeFilters.ts
 */

interface Draw {
    concurso: number;
    dezenas: number[];
}

async function fetchDraws(): Promise<Draw[]> {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map((d: any) => ({
        concurso: d.concurso,
        dezenas: d.dezenas.map(Number).sort((a: number, b: number) => a - b)
    }));
}

// Constantes de padrões
const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);
const FRAME = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);
const MULT3 = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);

interface FilterConfig {
    id: string;
    name: string;
    minPossible: number;
    maxPossible: number;
    currentMin: number;
    currentMax: number;
    needsContext?: boolean;
}

const FILTER_CONFIGS: FilterConfig[] = [
    { id: 'sum', name: 'Somatória', minPossible: 21, maxPossible: 345, currentMin: 135, currentMax: 227 },
    { id: 'odds', name: 'Ímpares', minPossible: 0, maxPossible: 6, currentMin: 1, currentMax: 4 },
    { id: 'primes', name: 'Primos', minPossible: 0, maxPossible: 6, currentMin: 1, currentMax: 3 },
    { id: 'fibonacci', name: 'Fibonacci', minPossible: 0, maxPossible: 6, currentMin: 0, currentMax: 2 },
    { id: 'mult3', name: 'Múlt. 3', minPossible: 0, maxPossible: 6, currentMin: 1, currentMax: 3 },
    { id: 'frame', name: 'Moldura', minPossible: 0, maxPossible: 6, currentMin: 2, currentMax: 4 },
    { id: 'repeated', name: 'Repetidos', minPossible: 0, maxPossible: 6, currentMin: 0, currentMax: 1, needsContext: true },
    { id: 'zeros', name: 'Finais Zero', minPossible: 0, maxPossible: 6, currentMin: 0, currentMax: 1 },
    { id: 'sameEnding', name: 'Finais Iguais', minPossible: 0, maxPossible: 3, currentMin: 0, currentMax: 2 },
    { id: 'consecutive', name: 'Consecutivos', minPossible: 0, maxPossible: 5, currentMin: 0, currentMax: 1 },
    { id: 'insideOutside', name: 'Fora D10', minPossible: 0, maxPossible: 6, currentMin: 1, currentMax: 3, needsContext: true },
    { id: 'sameEnding3', name: 'Finais Triplos', minPossible: 0, maxPossible: 2, currentMin: 0, currentMax: 0 },
    { id: 'emptyLines', name: 'Linhas Vazias', minPossible: 0, maxPossible: 5, currentMin: 1, currentMax: 3 },
    { id: 'emptyCols', name: 'Colunas Vazias', minPossible: 0, maxPossible: 9, currentMin: 4, currentMax: 6 },
    { id: 'emptyQuads', name: 'Quadrantes Vazios', minPossible: 0, maxPossible: 3, currentMin: 0, currentMax: 1 },
];

function getFilterValue(filterId: string, draw: Draw, idx: number, allDraws: Draw[]): number {
    const game = draw.dezenas;
    
    switch (filterId) {
        case 'sum': return game.reduce((a, b) => a + b, 0);
        case 'odds': return game.filter(n => n % 2 !== 0).length;
        case 'primes': return game.filter(n => PRIMES.has(n)).length;
        case 'fibonacci': return game.filter(n => FIBONACCI.has(n)).length;
        case 'mult3': return game.filter(n => MULT3.has(n)).length;
        case 'frame': return game.filter(n => FRAME.has(n)).length;
        case 'repeated': {
            if (idx === 0) return 0;
            return game.filter(n => allDraws[idx - 1].dezenas.includes(n)).length;
        }
        case 'zeros': return game.filter(n => n % 10 === 0).length;
        case 'sameEnding': {
            const endings: Record<number, number> = {};
            game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            return Object.values(endings).filter(c => c >= 2).length;
        }
        case 'consecutive': {
            let count = 0;
            const sorted = [...game].sort((a, b) => a - b);
            for (let i = 0; i < sorted.length - 1; i++) if (sorted[i + 1] - sorted[i] === 1) count++;
            return count;
        }
        case 'insideOutside': {
            if (idx < 10) return 0;
            const last10 = allDraws.slice(idx - 10, idx);
            const numbersInLast10 = new Set<number>();
            last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));
            return game.filter(n => !numbersInLast10.has(n)).length;
        }
        case 'sameEnding3': {
            const endings: Record<number, number> = {};
            game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            return Object.values(endings).filter(c => c >= 3).length;
        }
        case 'emptyLines': {
            const rows = [0, 0, 0, 0, 0, 0];
            game.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
            return rows.filter(r => r === 0).length;
        }
        case 'emptyCols': {
            const cols = Array(10).fill(0);
            game.forEach(n => { cols[n % 10]++; });
            return cols.filter(c => c === 0).length;
        }
        case 'emptyQuads': {
            const getQuad = (n: number) => {
                const row = Math.floor((n - 1) / 10);
                const col = (n - 1) % 10;
                if (row < 3) return col < 5 ? 1 : 2;
                return col < 5 ? 3 : 4;
            };
            const quads = new Set(game.map(n => getQuad(n)));
            return 4 - quads.size;
        }
        default: return 0;
    }
}

function analyzeFilter(draws: Draw[], filter: FilterConfig): {
    distribution: Record<number, { count: number; pct: number }>;
    coverage: number;
    optimal: { min: number; max: number; coverage: number };
} {
    const startIdx = filter.needsContext ? 10 : 0;
    const total = draws.length - startIdx;
    const values: number[] = [];
    
    for (let i = startIdx; i < draws.length; i++) {
        values.push(getFilterValue(filter.id, draws[i], i, draws));
    }
    
    // Distribuição
    const dist: Record<number, { count: number; pct: number }> = {};
    for (let v = filter.minPossible; v <= filter.maxPossible; v++) {
        const count = values.filter(x => x === v).length;
        if (count > 0) {
            dist[v] = { count, pct: (count / total) * 100 };
        }
    }
    
    // Cobertura atual
    const covered = values.filter(v => v >= filter.currentMin && v <= filter.currentMax).length;
    const coverage = (covered / total) * 100;
    
    // Encontrar range ótimo (>= 75% cobertura com menor range possível)
    let bestMin = filter.currentMin;
    let bestMax = filter.currentMax;
    let bestCoverage = 0;
    let minSize = Infinity;
    
    for (let min = filter.minPossible; min <= filter.maxPossible; min++) {
        for (let max = min; max <= filter.maxPossible; max++) {
            const cov = values.filter(v => v >= min && v <= max).length;
            const covPct = (cov / total) * 100;
            const size = max - min + 1;
            
            if (covPct >= 75 && size < minSize) {
                minSize = size;
                bestMin = min;
                bestMax = max;
                bestCoverage = covPct;
            }
        }
    }
    
    return {
        distribution: dist,
        coverage,
        optimal: { min: bestMin, max: bestMax, coverage: bestCoverage }
    };
}

async function optimizeFilters() {
    console.log('🔬 OTIMIZADOR DE FILTROS - Análise Completa\n');
    
    const draws = await fetchDraws();
    console.log(`📊 Total de sorteios: ${draws.length}\n`);
    
    console.log('='.repeat(100));
    console.log('📋 ANÁLISE POR FILTRO');
    console.log('='.repeat(100));
    
    const results: any[] = [];
    
    for (const filter of FILTER_CONFIGS) {
        if (filter.id === 'sum') {
            // Soma já foi otimizada separadamente
            results.push({
                ...filter,
                coverage: 75.1,
                optimal: { min: 135, max: 227, coverage: 75.1 },
                needsChange: false
            });
            continue;
        }
        
        const analysis = analyzeFilter(draws, filter);
        const needsChange = analysis.optimal.min !== filter.currentMin || 
                           analysis.optimal.max !== filter.currentMax;
        
        results.push({
            ...filter,
            distribution: analysis.distribution,
            coverage: analysis.coverage,
            optimal: analysis.optimal,
            needsChange
        });
    }
    
    // Tabela comparativa
    console.log('\n┌────────────────────┬─────────────┬─────────────┬────────────┬────────────┬───────────┐');
    console.log('│ Filtro             │ Atual       │ Cob. Atual  │ Ótimo      │ Cob. Ótimo │ Mudar?    │');
    console.log('├────────────────────┼─────────────┼─────────────┼────────────┼────────────┼───────────┤');
    
    results.forEach(r => {
        const atualStr = `${r.currentMin}-${r.currentMax}`.padStart(11);
        const otimoStr = `${r.optimal.min}-${r.optimal.max}`.padStart(10);
        const mudar = r.needsChange ? '⚠️ SIM' : '  OK';
        console.log(`│ ${r.name.padEnd(18)} │ ${atualStr} │ ${r.coverage.toFixed(1).padStart(10)}% │ ${otimoStr} │ ${r.optimal.coverage.toFixed(1).padStart(9)}% │ ${mudar.padStart(9)} │`);
    });
    
    console.log('└────────────────────┴─────────────┴─────────────┴────────────┴────────────┴───────────┘');
    
    // Filtros que precisam de ajuste
    const needChange = results.filter(r => r.needsChange);
    
    if (needChange.length > 0) {
        console.log('\n' + '='.repeat(100));
        console.log('⚠️ FILTROS QUE PRECISAM DE AJUSTE');
        console.log('='.repeat(100));
        
        needChange.forEach(r => {
            console.log(`\n📍 ${r.name}:`);
            console.log(`   Atual: ${r.currentMin}-${r.currentMax} (${r.coverage.toFixed(1)}%)`);
            console.log(`   Ótimo: ${r.optimal.min}-${r.optimal.max} (${r.optimal.coverage.toFixed(1)}%)`);
            console.log(`   Distribuição:`);
            Object.entries(r.distribution || {}).forEach(([val, data]: any) => {
                console.log(`     ${val}: ${data.count} (${data.pct.toFixed(1)}%)`);
            });
        });
    } else {
        console.log('\n✅ Todos os filtros já estão otimizados!');
    }
    
    // Simulação combinada
    console.log('\n' + '='.repeat(100));
    console.log('🧪 SIMULAÇÃO COMBINADA (Todos os filtros ativos)');
    console.log('='.repeat(100));
    
    const startIdx = 10;
    let passedCurrent = 0;
    let passedOptimal = 0;
    
    for (let i = startIdx; i < draws.length; i++) {
        let passCurrent = true;
        let passOptimal = true;
        
        for (const r of results) {
            const value = getFilterValue(r.id, draws[i], i, draws);
            
            if (value < r.currentMin || value > r.currentMax) {
                passCurrent = false;
            }
            if (value < r.optimal.min || value > r.optimal.max) {
                passOptimal = false;
            }
        }
        
        if (passCurrent) passedCurrent++;
        if (passOptimal) passedOptimal++;
    }
    
    const total = draws.length - startIdx;
    console.log(`\n📊 Com parâmetros ATUAIS: ${passedCurrent}/${total} (${((passedCurrent/total)*100).toFixed(1)}%)`);
    console.log(`📊 Com parâmetros ÓTIMOS: ${passedOptimal}/${total} (${((passedOptimal/total)*100).toFixed(1)}%)`);
}

optimizeFilters().catch(console.error);
