/**
 * OTIMIZADOR DE FAIXAS DE SOMATÓRIA
 * Testa múltiplas combinações para encontrar a estrutura ótima
 * Executa: npx ts-node src/scripts/optimizeSumRanges.ts
 */

const TOTAL_GAMES = 50063860;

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

interface RangeConfig {
    recMin: number;
    recMax: number;
}

interface AnalysisResult {
    config: RangeConfig;
    recPct: number;
    raroPct: number;
    savedPct: number;
    possibleValues: number;
    estimatedGames: number;
    filterPower: number;
    score: number;
}

function analyzeConfig(draws: Draw[], config: RangeConfig): AnalysisResult {
    const sums = draws.map(d => d.dezenas.reduce((a, b) => a + b, 0));
    const total = draws.length;
    const minReal = Math.min(...sums);
    const maxReal = Math.max(...sums);
    
    // Contar recomendados vs raros
    const recCount = sums.filter(s => s >= config.recMin && s <= config.recMax).length;
    const raroCount = total - recCount;
    const recPct = (recCount / total) * 100;
    const raroPct = (raroCount / total) * 100;
    
    // Simular alertas salvos para raros
    const threshold = 1.5;
    let totalSaved = 0, totalRaro = 0;
    
    // Raro baixo
    const indicesLow: number[] = [];
    draws.forEach((d, idx) => {
        const sum = d.dezenas.reduce((a, b) => a + b, 0);
        if (sum >= minReal && sum < config.recMin) indicesLow.push(idx);
    });
    if (indicesLow.length >= 2) {
        const intervals = [];
        for (let i = 1; i < indicesLow.length; i++) intervals.push(indicesLow[i] - indicesLow[i-1]);
        const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        for (let i = 1; i < indicesLow.length; i++) {
            if (indicesLow[i] - indicesLow[i-1] > avg * threshold) totalSaved++;
        }
        totalRaro += indicesLow.length;
    }
    
    // Raro alto
    const indicesHigh: number[] = [];
    draws.forEach((d, idx) => {
        const sum = d.dezenas.reduce((a, b) => a + b, 0);
        if (sum > config.recMax && sum <= maxReal) indicesHigh.push(idx);
    });
    if (indicesHigh.length >= 2) {
        const intervals = [];
        for (let i = 1; i < indicesHigh.length; i++) intervals.push(indicesHigh[i] - indicesHigh[i-1]);
        const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        for (let i = 1; i < indicesHigh.length; i++) {
            if (indicesHigh[i] - indicesHigh[i-1] > avg * threshold) totalSaved++;
        }
        totalRaro += indicesHigh.length;
    }
    
    const savedPct = totalRaro > 0 ? (totalSaved / totalRaro) * 100 : 0;
    
    // Possibilidades
    const possibleValues = config.recMax - config.recMin + 1;
    const estimatedGames = Math.round((recCount / total) * TOTAL_GAMES);
    const filterPower = (1 - estimatedGames / TOTAL_GAMES) * 100;
    
    // Score: Priorizando FILTRO (queremos MENOS jogos)
    // Peso: Filtro(50%) + Cobertura(30%) + Salvos(20%)
    const score = (filterPower * 0.5) + (recPct * 0.3) + (savedPct * 0.2);
    
    return {
        config,
        recPct,
        raroPct,
        savedPct,
        possibleValues,
        estimatedGames,
        filterPower,
        score
    };
}

async function optimizeSumRanges() {
    console.log('🔬 OTIMIZADOR DE FAIXAS DE SOMATÓRIA\n');
    console.log('Testando combinações para encontrar a estrutura ótima...\n');
    
    const draws = await fetchDraws();
    const sums = draws.map(d => d.dezenas.reduce((a, b) => a + b, 0));
    const minReal = Math.min(...sums);
    const maxReal = Math.max(...sums);
    
    console.log(`📊 Total de sorteios: ${draws.length}`);
    console.log(`📍 Extremos reais: ${minReal} - ${maxReal}\n`);
    
    // Testar diferentes limites para REC
    // recMin: de 120 a 145 (step 1)
    // recMax: de 220 a 245 (step 1)
    const results: AnalysisResult[] = [];
    
    console.log('Testando combinações...');
    let count = 0;
    
    for (let recMin = 120; recMin <= 145; recMin++) {
        for (let recMax = 220; recMax <= 245; recMax++) {
            const result = analyzeConfig(draws, { recMin, recMax });
            results.push(result);
            count++;
        }
    }
    
    console.log(`✅ Testadas ${count} combinações\n`);
    
    // Ordenar por score (maior = melhor)
    results.sort((a, b) => b.score - a.score);
    
    // Top 10
    console.log('='.repeat(100));
    console.log('🏆 TOP 10 MELHORES CONFIGURAÇÕES');
    console.log('='.repeat(100));
    console.log('┌────┬────────────┬──────────┬──────────┬──────────┬────────────────┬────────────┬──────────┐');
    console.log('│ #  │ Faixa REC  │ Rec %    │ Raro %   │ Salvos % │ Jogos Estim.   │ Filtro %   │ SCORE    │');
    console.log('├────┼────────────┼──────────┼──────────┼──────────┼────────────────┼────────────┼──────────┤');
    
    results.slice(0, 10).forEach((r, idx) => {
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '  ';
        console.log(`│ ${medal}${String(idx + 1).padStart(1)} │ ${(r.config.recMin + '-' + r.config.recMax).padStart(10)} │ ${r.recPct.toFixed(1).padStart(7)}% │ ${r.raroPct.toFixed(1).padStart(7)}% │ ${r.savedPct.toFixed(0).padStart(7)}% │ ${r.estimatedGames.toLocaleString().padStart(14)} │ ${r.filterPower.toFixed(1).padStart(9)}% │ ${r.score.toFixed(2).padStart(8)} │`);
    });
    console.log('└────┴────────────┴──────────┴──────────┴──────────┴────────────────┴────────────┴──────────┘');
    
    // Comparar com PERCENTIL atual
    const percentil = analyzeConfig(draws, { recMin: 132, recMax: 233 });
    
    console.log('\n' + '='.repeat(100));
    console.log('📊 COMPARAÇÃO COM PERCENTIL ATUAL (132-233)');
    console.log('='.repeat(100));
    
    const best = results[0];
    console.log(`\n🥇 MELHOR ENCONTRADA: ${best.config.recMin}-${best.config.recMax}`);
    console.log(`   - Cobertura: ${best.recPct.toFixed(1)}% (PERCENTIL: ${percentil.recPct.toFixed(1)}%)`);
    console.log(`   - Filtro: ${best.filterPower.toFixed(1)}% (PERCENTIL: ${percentil.filterPower.toFixed(1)}%)`);
    console.log(`   - Salvos: ${best.savedPct.toFixed(0)}% (PERCENTIL: ${percentil.savedPct.toFixed(0)}%)`);
    console.log(`   - Jogos: ${best.estimatedGames.toLocaleString()} (PERCENTIL: ${percentil.estimatedGames.toLocaleString()})`);
    console.log(`   - Score: ${best.score.toFixed(2)} (PERCENTIL: ${percentil.score.toFixed(2)})`);
    
    if (best.score > percentil.score) {
        console.log(`\n✅ A configuração ${best.config.recMin}-${best.config.recMax} é MELHOR que PERCENTIL!`);
        console.log(`   Diferença de jogos: ${(percentil.estimatedGames - best.estimatedGames).toLocaleString()} a menos`);
    } else {
        console.log(`\n✅ PERCENTIL (132-233) é a MELHOR configuração!`);
    }
}

optimizeSumRanges().catch(console.error);
