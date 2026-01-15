/**
 * CÁLCULO DE JOGOS POSSÍVEIS (Combinações C(60,6) por faixa de soma)
 * Executa: npx ts-node src/scripts/calculateGames.ts
 */

// Total de jogos possíveis: C(60,6) = 50.063.860
const TOTAL_GAMES = 50063860;

// Distribuição aproximada de somas (baseado em simulação Monte Carlo)
// Cada soma tem uma probabilidade diferente de ocorrer
function estimateGamesForSumRange(minSum: number, maxSum: number): number {
    // Distribuição aproximada: soma média ~182.5, desvio padrão ~22
    // Usamos distribuição normal para estimar
    const mean = 182.5;
    const stdDev = 22;
    
    // Função de distribuição cumulativa normal (aproximação)
    function normalCDF(x: number): number {
        const z = (x - mean) / stdDev;
        return 0.5 * (1 + Math.sign(z) * Math.sqrt(1 - Math.exp(-2 * z * z / Math.PI)));
    }
    
    const pLow = normalCDF(minSum);
    const pHigh = normalCDF(maxSum + 1);
    const probability = pHigh - pLow;
    
    return Math.round(probability * TOTAL_GAMES);
}

// Método mais preciso: usar contagem real baseada em dados históricos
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

async function calculateGames() {
    console.log('🎲 CÁLCULO DE JOGOS POSSÍVEIS POR ESTRUTURA\n');
    console.log(`📊 Total de jogos possíveis C(60,6) = ${TOTAL_GAMES.toLocaleString()}\n`);
    
    const draws = await fetchDraws();
    const sums = draws.map(d => d.dezenas.reduce((a, b) => a + b, 0));
    
    // Estruturas e suas faixas RECOMENDADAS
    const structures = [
        { 
            name: 'HÍBRIDA (atual)', 
            recRanges: [[120, 149], [150, 179], [180, 209], [210, 239]],
            totalRecRange: [120, 239]
        },
        { 
            name: 'LOTOLOTO', 
            recRanges: [[115, 133], [134, 174], [175, 215], [216, 250]],
            totalRecRange: [115, 250]
        },
        { 
            name: 'PERCENTIL (nova)', 
            recRanges: [[132, 154], [155, 183], [184, 210], [211, 233]],
            totalRecRange: [132, 233]
        }
    ];
    
    console.log('='.repeat(80));
    console.log('📋 JOGOS POSSÍVEIS (estimativa baseada em distribuição normal)');
    console.log('='.repeat(80));
    
    console.log('\n┌────────────────────┬────────────────┬────────────────┬────────────────┐');
    console.log('│ Estrutura          │ Faixa REC      │ Jogos Estim.   │ % do Total     │');
    console.log('├────────────────────┼────────────────┼────────────────┼────────────────┤');
    
    structures.forEach(s => {
        const [min, max] = s.totalRecRange;
        const games = estimateGamesForSumRange(min, max);
        const pct = ((games / TOTAL_GAMES) * 100).toFixed(1);
        console.log(`│ ${s.name.padEnd(18)} │ ${(min + '-' + max).padStart(14)} │ ${games.toLocaleString().padStart(14)} │ ${pct.padStart(13)}% │`);
    });
    
    console.log('└────────────────────┴────────────────┴────────────────┴────────────────┘');
    
    // Método baseado em dados históricos (extrapolação)
    console.log('\n' + '='.repeat(80));
    console.log('📋 JOGOS POSSÍVEIS (estimativa baseada em dados históricos)');
    console.log('='.repeat(80));
    
    console.log('\n┌────────────────────┬────────────┬────────────────┬────────────────┬────────────────┐');
    console.log('│ Estrutura          │ Faixa REC  │ % Histórico    │ Jogos Estim.   │ Redução %      │');
    console.log('├────────────────────┼────────────┼────────────────┼────────────────┼────────────────┤');
    
    structures.forEach(s => {
        const [min, max] = s.totalRecRange;
        const historicCount = sums.filter(sum => sum >= min && sum <= max).length;
        const historicPct = historicCount / draws.length;
        const estimatedGames = Math.round(historicPct * TOTAL_GAMES);
        const reduction = ((1 - historicPct) * 100).toFixed(1);
        
        console.log(`│ ${s.name.padEnd(18)} │ ${(min + '-' + max).padStart(10)} │ ${(historicPct * 100).toFixed(1).padStart(13)}% │ ${estimatedGames.toLocaleString().padStart(14)} │ ${reduction.padStart(13)}% │`);
    });
    
    console.log('└────────────────────┴────────────┴────────────────┴────────────────┴────────────────┘');
    
    // Comparativo final
    console.log('\n' + '='.repeat(80));
    console.log('🏆 COMPARATIVO DE REDUÇÃO DE JOGOS');
    console.log('='.repeat(80));
    
    const results = structures.map(s => {
        const [min, max] = s.totalRecRange;
        const historicCount = sums.filter(sum => sum >= min && sum <= max).length;
        const historicPct = historicCount / draws.length;
        const estimatedGames = Math.round(historicPct * TOTAL_GAMES);
        return { name: s.name, range: `${min}-${max}`, games: estimatedGames, reduction: (1 - historicPct) * 100 };
    }).sort((a, b) => a.games - b.games);
    
    console.log('\n📊 RANKING (menos jogos = melhor filtro):');
    results.forEach((r, idx) => {
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉';
        console.log(`   ${medal} ${r.name}: ${r.games.toLocaleString()} jogos (${r.range}) - Redução: ${r.reduction.toFixed(1)}%`);
    });
    
    console.log('\n📌 DIFERENÇAS:');
    const best = results[0];
    results.slice(1).forEach(r => {
        const diff = r.games - best.games;
        console.log(`   ${best.name} tem ${diff.toLocaleString()} jogos A MENOS que ${r.name}`);
    });
}

calculateGames().catch(console.error);
