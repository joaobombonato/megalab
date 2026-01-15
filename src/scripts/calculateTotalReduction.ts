/**
 * CÁLCULO DE REDUÇÃO TOTAL DE JOGOS COM OS 6 AJUSTES
 * Executa: npx ts-node src/scripts/calculateTotalReduction.ts
 */

const TOTAL_GAMES = 50_063_860;

interface Draw {
    dezenas: number[];
}

async function fetchDraws(): Promise<Draw[]> {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map((d: any) => ({
        dezenas: d.dezenas.map(Number).sort((a: number, b: number) => a - b)
    }));
}

const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);

interface FilterConfig {
    name: string;
    getValue: (game: number[]) => number;
    currentRec: number[];
    newRec: number[];
}

const FILTERS: FilterConfig[] = [
    {
        name: 'Somatória',
        getValue: (game) => game.reduce((a, b) => a + b, 0),
        currentRec: [135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227],
        newRec: [135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227] // Já otimizada
    },
    {
        name: 'Ímpares',
        getValue: (game) => game.filter(n => n % 2 !== 0).length,
        currentRec: [1, 2, 3, 4],
        newRec: [2, 3, 4] // Ajuste
    },
    {
        name: 'Primos',
        getValue: (game) => game.filter(n => PRIMES.has(n)).length,
        currentRec: [1, 2, 3],
        newRec: [0, 1, 2] // Ajuste
    },
    {
        name: 'Fibonacci',
        getValue: (game) => game.filter(n => FIBONACCI.has(n)).length,
        currentRec: [0, 1, 2],
        newRec: [0, 1] // Ajuste
    },
    {
        name: 'Finais Iguais',
        getValue: (game) => {
            const endings: Record<number, number> = {};
            game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            return Object.values(endings).filter(c => c >= 2).length;
        },
        currentRec: [0, 1, 2],
        newRec: [0, 1] // Ajuste
    },
    {
        name: 'Linhas Vazias',
        getValue: (game) => {
            const rows = [0, 0, 0, 0, 0, 0];
            game.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
            return rows.filter(r => r === 0).length;
        },
        currentRec: [1, 2, 3],
        newRec: [1, 2] // Ajuste
    },
    {
        name: 'Colunas Vazias',
        getValue: (game) => {
            const cols = Array(10).fill(0);
            game.forEach(n => { cols[n % 10]++; });
            return cols.filter(c => c === 0).length;
        },
        currentRec: [4, 5, 6],
        newRec: [5, 6] // Ajuste
    }
];

async function calculateTotalReduction() {
    console.log('🔬 CÁLCULO DE REDUÇÃO TOTAL DE JOGOS\n');
    console.log(`Total teórico C(60,6) = ${TOTAL_GAMES.toLocaleString()}\n`);
    
    const draws = await fetchDraws();
    const total = draws.length;
    
    console.log('='.repeat(90));
    console.log('📊 COMPARATIVO POR FILTRO (baseado em dados históricos)');
    console.log('='.repeat(90));
    
    let currentCombined = 1;
    let newCombined = 1;
    
    console.log('\n┌────────────────────┬────────────────┬────────────────┬────────────────┐');
    console.log('│ Filtro             │ % Atual        │ % Novo         │ Diferença      │');
    console.log('├────────────────────┼────────────────┼────────────────┼────────────────┤');
    
    FILTERS.forEach(f => {
        const values = draws.map(d => f.getValue(d.dezenas));
        
        const currentPct = values.filter(v => f.currentRec.includes(v)).length / total;
        const newPct = values.filter(v => f.newRec.includes(v)).length / total;
        
        currentCombined *= currentPct;
        newCombined *= newPct;
        
        const diff = ((currentPct - newPct) * 100).toFixed(1);
        
        console.log(`│ ${f.name.padEnd(18)} │ ${(currentPct * 100).toFixed(1).padStart(13)}% │ ${(newPct * 100).toFixed(1).padStart(13)}% │ ${diff.padStart(13)}% │`);
    });
    
    console.log('└────────────────────┴────────────────┴────────────────┴────────────────┘');
    
    // Calcular jogos estimados
    const currentGames = Math.round(currentCombined * TOTAL_GAMES);
    const newGames = Math.round(newCombined * TOTAL_GAMES);
    const reduction = currentGames - newGames;
    
    console.log('\n' + '='.repeat(90));
    console.log('🎲 JOGOS POSSÍVEIS (estimativa combinada)');
    console.log('='.repeat(90));
    
    console.log(`\n📊 Com parâmetros ATUAIS: ~${currentGames.toLocaleString()} jogos`);
    console.log(`📊 Com parâmetros NOVOS:  ~${newGames.toLocaleString()} jogos`);
    console.log(`\n✅ REDUÇÃO: ${reduction.toLocaleString()} jogos (${((reduction/currentGames)*100).toFixed(1)}%)`);
    
    // Simulação direta com dados históricos
    console.log('\n' + '='.repeat(90));
    console.log('🧪 SIMULAÇÃO DIRETA (todos os filtros juntos)');
    console.log('='.repeat(90));
    
    let passedCurrent = 0;
    let passedNew = 0;
    
    draws.forEach(d => {
        let okCurrent = true;
        let okNew = true;
        
        FILTERS.forEach(f => {
            const val = f.getValue(d.dezenas);
            if (!f.currentRec.includes(val)) okCurrent = false;
            if (!f.newRec.includes(val)) okNew = false;
        });
        
        if (okCurrent) passedCurrent++;
        if (okNew) passedNew++;
    });
    
    const currentGamesDirect = Math.round((passedCurrent / total) * TOTAL_GAMES);
    const newGamesDirect = Math.round((passedNew / total) * TOTAL_GAMES);
    const reductionDirect = currentGamesDirect - newGamesDirect;
    
    console.log(`\n📊 Sorteios que passam (ATUAL): ${passedCurrent}/${total} (${((passedCurrent/total)*100).toFixed(1)}%)`);
    console.log(`📊 Sorteios que passam (NOVO):  ${passedNew}/${total} (${((passedNew/total)*100).toFixed(1)}%)`);
    console.log(`\n📊 Jogos estimados (ATUAL): ~${currentGamesDirect.toLocaleString()}`);
    console.log(`📊 Jogos estimados (NOVO):  ~${newGamesDirect.toLocaleString()}`);
    console.log(`\n✅ REDUÇÃO DIRETA: ${reductionDirect.toLocaleString()} jogos`);
    console.log(`   Isso é ${(reductionDirect / 1_000_000).toFixed(1)} MILHÕES de jogos a menos!`);
    
    // Contexto
    console.log('\n' + '='.repeat(90));
    console.log('📌 CONTEXTO');
    console.log('='.repeat(90));
    console.log(`\nPara cada sorteio "perdido" (15), você elimina:`);
    console.log(`   ${Math.round(reductionDirect / 15).toLocaleString()} jogos por sorteio`);
    console.log(`\nIsso significa:`);
    console.log(`   15 sorteios × alertas = podem ser recuperados`);
    console.log(`   ${(reductionDirect / 1_000_000).toFixed(1)}M jogos = NÃO precisam ser gerados`);
}

calculateTotalReduction().catch(console.error);
