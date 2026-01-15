/**
 * ANÁLISE COMPLETA DOS 6 FILTROS AJUSTÁVEIS
 * Mesma análise que fizemos para soma
 * Executa: npx ts-node src/scripts/analyze6Filters.ts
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

const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);

interface FilterDef {
    id: string;
    name: string;
    getValue: (game: number[]) => number;
    currentRec: number[];
    currentRare: number[];
    optimalRec: number[];
    optimalRare: number[];
}

const FILTERS: FilterDef[] = [
    {
        id: 'odds',
        name: 'Ímpares',
        getValue: (game) => game.filter(n => n % 2 !== 0).length,
        currentRec: [1, 2, 3, 4],
        currentRare: [0, 5, 6],
        optimalRec: [2, 3, 4],
        optimalRare: [0, 1, 5, 6]
    },
    {
        id: 'primes',
        name: 'Primos',
        getValue: (game) => game.filter(n => PRIMES.has(n)).length,
        currentRec: [1, 2, 3],
        currentRare: [0, 4, 5, 6],
        optimalRec: [0, 1, 2],
        optimalRare: [3, 4, 5, 6]
    },
    {
        id: 'fibonacci',
        name: 'Fibonacci',
        getValue: (game) => game.filter(n => FIBONACCI.has(n)).length,
        currentRec: [0, 1, 2],
        currentRare: [3, 4, 5, 6],
        optimalRec: [0, 1],
        optimalRare: [2, 3, 4, 5, 6]
    },
    {
        id: 'sameEnding',
        name: 'Finais Iguais',
        getValue: (game) => {
            const endings: Record<number, number> = {};
            game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            return Object.values(endings).filter(c => c >= 2).length;
        },
        currentRec: [0, 1, 2],
        currentRare: [3],
        optimalRec: [0, 1],
        optimalRare: [2, 3]
    },
    {
        id: 'emptyLines',
        name: 'Linhas Vazias',
        getValue: (game) => {
            const rows = [0, 0, 0, 0, 0, 0];
            game.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
            return rows.filter(r => r === 0).length;
        },
        currentRec: [1, 2, 3],
        currentRare: [0, 4, 5],
        optimalRec: [1, 2],
        optimalRare: [0, 3, 4, 5]
    },
    {
        id: 'emptyCols',
        name: 'Colunas Vazias',
        getValue: (game) => {
            const cols = Array(10).fill(0);
            game.forEach(n => { cols[n % 10]++; });
            return cols.filter(c => c === 0).length;
        },
        currentRec: [4, 5, 6],
        currentRare: [0, 1, 2, 3, 7, 8, 9],
        optimalRec: [5, 6],
        optimalRare: [0, 1, 2, 3, 4, 7, 8, 9]
    }
];

function analyzeFilter(draws: Draw[], filter: FilterDef, recValues: number[], rareValues: number[]) {
    const total = draws.length;
    const values = draws.map(d => filter.getValue(d.dezenas));
    
    // Contagem
    const recCount = values.filter(v => recValues.includes(v)).length;
    const rareCount = values.filter(v => rareValues.includes(v)).length;
    
    // Alertas salvos (raros que estavam atrasados)
    const threshold = 1.5;
    let totalSaved = 0, totalRaro = 0;
    
    rareValues.forEach(rareVal => {
        const indices: number[] = [];
        draws.forEach((d, idx) => {
            if (filter.getValue(d.dezenas) === rareVal) indices.push(idx);
        });
        
        if (indices.length < 2) return;
        
        const intervals: number[] = [];
        for (let i = 1; i < indices.length; i++) {
            intervals.push(indices[i] - indices[i - 1]);
        }
        
        const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        
        for (let i = 1; i < indices.length; i++) {
            if (indices[i] - indices[i - 1] > avgInterval * threshold) {
                totalSaved++;
            }
        }
        totalRaro += indices.length;
    });
    
    return {
        recPct: (recCount / total) * 100,
        raroPct: (rareCount / total) * 100,
        savedPct: totalRaro > 0 ? (totalSaved / totalRaro) * 100 : 0,
        valoresRec: recValues.length,
        filterPower: (rareCount / total) * 100, // Quanto filtra
        reduction: (rareCount / total) * 100
    };
}

async function analyze6Filters() {
    console.log('🔬 ANÁLISE COMPLETA DOS 6 FILTROS AJUSTÁVEIS\n');
    
    const draws = await fetchDraws();
    console.log(`📊 Total de sorteios: ${draws.length}\n`);
    
    for (const filter of FILTERS) {
        console.log('='.repeat(90));
        console.log(`📍 ${filter.name.toUpperCase()}`);
        console.log('='.repeat(90));
        
        const current = analyzeFilter(draws, filter, filter.currentRec, filter.currentRare);
        const optimal = analyzeFilter(draws, filter, filter.optimalRec, filter.optimalRare);
        
        console.log('\n┌────────────────┬──────────┬──────────┬──────────┬──────────┬──────────┬──────────┐');
        console.log('│ Config         │ Rec %    │ Raro %   │ Salvos % │ Valores  │ Filtro % │ Redução  │');
        console.log('├────────────────┼──────────┼──────────┼──────────┼──────────┼──────────┼──────────┤');
        console.log(`│ ATUAL          │ ${current.recPct.toFixed(1).padStart(7)}% │ ${current.raroPct.toFixed(1).padStart(7)}% │ ${current.savedPct.toFixed(0).padStart(7)}% │ ${String(current.valoresRec).padStart(8)} │ ${current.filterPower.toFixed(1).padStart(7)}% │ ${current.reduction.toFixed(1).padStart(7)}% │`);
        console.log(`│ ÓTIMO          │ ${optimal.recPct.toFixed(1).padStart(7)}% │ ${optimal.raroPct.toFixed(1).padStart(7)}% │ ${optimal.savedPct.toFixed(0).padStart(7)}% │ ${String(optimal.valoresRec).padStart(8)} │ ${optimal.filterPower.toFixed(1).padStart(7)}% │ ${optimal.reduction.toFixed(1).padStart(7)}% │`);
        console.log('└────────────────┴──────────┴──────────┴──────────┴──────────┴──────────┴──────────┘');
        
        // Trade-off
        const recDiff = current.recPct - optimal.recPct;
        const filterDiff = optimal.filterPower - current.filterPower;
        const drawsLost = Math.round((recDiff / 100) * draws.length);
        
        console.log(`\n📌 TRADE-OFF:`);
        console.log(`   Perda de cobertura: ${recDiff.toFixed(1)}% (${drawsLost} sorteios)`);
        console.log(`   Ganho de filtro: +${filterDiff.toFixed(1)}%`);
        console.log(`   Atual: [${filter.currentRec.join(', ')}] REC | [${filter.currentRare.join(', ')}] RARO`);
        console.log(`   Ótimo: [${filter.optimalRec.join(', ')}] REC | [${filter.optimalRare.join(', ')}] RARO`);
        
        // Recomendação
        console.log(`\n💡 RECOMENDAÇÃO: ${recDiff <= 10 ? 'PODE AJUSTAR' : 'MANTER ATUAL'}`);
        console.log('');
    }
    
    // Resumo final
    console.log('\n' + '='.repeat(90));
    console.log('🏆 RESUMO - RECOMENDAÇÕES');
    console.log('='.repeat(90));
    console.log('\n┌────────────────────┬─────────────────┬─────────────────┬────────────────┐');
    console.log('│ Filtro             │ Config Atual    │ Config Sugerida │ Ação           │');
    console.log('├────────────────────┼─────────────────┼─────────────────┼────────────────┤');
    
    for (const filter of FILTERS) {
        const current = analyzeFilter(draws, filter, filter.currentRec, filter.currentRare);
        const optimal = analyzeFilter(draws, filter, filter.optimalRec, filter.optimalRare);
        const recDiff = current.recPct - optimal.recPct;
        
        const atualStr = `[${filter.currentRec.join(',')}]`.padEnd(15);
        const otimoStr = `[${filter.optimalRec.join(',')}]`.padEnd(15);
        const acao = recDiff <= 10 ? '⚡ AJUSTAR' : '✅ MANTER';
        
        console.log(`│ ${filter.name.padEnd(18)} │ ${atualStr} │ ${otimoStr} │ ${acao.padStart(14)} │`);
    }
    console.log('└────────────────────┴─────────────────┴─────────────────┴────────────────┘');
}

analyze6Filters().catch(console.error);
