/**
 * OTIMIZADOR V2 - Com restrição de cobertura mínima
 * Executa: npx ts-node src/scripts/optimizeV2.ts
 */

const TOTAL_GAMES = 50063860;

interface Draw { dezenas: number[]; }

async function fetchDraws(): Promise<Draw[]> {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map((d: any) => ({
        dezenas: d.dezenas.map(Number).sort((a: number, b: number) => a - b)
    }));
}

interface RangeConfig { recMin: number; recMax: number; }
interface Result {
    config: RangeConfig;
    recPct: number;
    raroPct: number;
    savedPct: number;
    estimatedGames: number;
    filterPower: number;
    score: number;
}

function analyze(draws: Draw[], config: RangeConfig): Result {
    const sums = draws.map(d => d.dezenas.reduce((a, b) => a + b, 0));
    const total = draws.length;
    const minReal = Math.min(...sums);
    const maxReal = Math.max(...sums);
    
    const recCount = sums.filter(s => s >= config.recMin && s <= config.recMax).length;
    const recPct = (recCount / total) * 100;
    const raroPct = 100 - recPct;
    
    // Alertas salvos
    const threshold = 1.5;
    let totalSaved = 0, totalRaro = 0;
    
    [[minReal, config.recMin - 1], [config.recMax + 1, maxReal]].forEach(([min, max]) => {
        const indices: number[] = [];
        draws.forEach((d, idx) => {
            const sum = d.dezenas.reduce((a, b) => a + b, 0);
            if (sum >= min && sum <= max) indices.push(idx);
        });
        if (indices.length >= 2) {
            const intervals = [];
            for (let i = 1; i < indices.length; i++) intervals.push(indices[i] - indices[i-1]);
            const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            for (let i = 1; i < indices.length; i++) {
                if (indices[i] - indices[i-1] > avg * threshold) totalSaved++;
            }
            totalRaro += indices.length;
        }
    });
    
    const savedPct = totalRaro > 0 ? (totalSaved / totalRaro) * 100 : 0;
    const estimatedGames = Math.round((recPct / 100) * TOTAL_GAMES);
    const filterPower = 100 - recPct;
    
    // Score: Filtro(40%) + Cobertura(40%) + Salvos(20%)
    const score = (filterPower * 0.4) + (recPct * 0.4) + (savedPct * 0.2);
    
    return { config, recPct, raroPct, savedPct, estimatedGames, filterPower, score };
}

async function optimizeV2() {
    console.log('🔬 OTIMIZADOR V2 - Com Restrição de Cobertura\n');
    
    const draws = await fetchDraws();
    console.log(`📊 Total de sorteios: ${draws.length}\n`);
    
    const MIN_COVERAGE = 75; // Mínimo 75% de cobertura
    const results: Result[] = [];
    
    console.log(`⚙️ Testando combinações com cobertura >= ${MIN_COVERAGE}%...\n`);
    
    // Testar: recMin de 115 a 140, recMax de 225 a 250
    for (let recMin = 115; recMin <= 140; recMin++) {
        for (let recMax = 225; recMax <= 250; recMax++) {
            const result = analyze(draws, { recMin, recMax });
            if (result.recPct >= MIN_COVERAGE) {
                results.push(result);
            }
        }
    }
    
    console.log(`✅ Encontradas ${results.length} configurações válidas\n`);
    
    // Ordenar por: menos jogos (prioridade ao filtro)
    results.sort((a, b) => a.estimatedGames - b.estimatedGames);
    
    console.log('='.repeat(95));
    console.log('🏆 TOP 15 - MELHORES CONFIGURAÇÕES (Cobertura >= 75%)');
    console.log('='.repeat(95));
    console.log('┌────┬────────────┬──────────┬──────────┬──────────┬────────────────┬────────────┐');
    console.log('│ #  │ Faixa REC  │ Rec %    │ Raro %   │ Salvos % │ Jogos          │ Filtro %   │');
    console.log('├────┼────────────┼──────────┼──────────┼──────────┼────────────────┼────────────┤');
    
    results.slice(0, 15).forEach((r, idx) => {
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '  ';
        console.log(`│ ${medal}${String(idx + 1).padStart(2)} │ ${(r.config.recMin + '-' + r.config.recMax).padStart(10)} │ ${r.recPct.toFixed(1).padStart(7)}% │ ${r.raroPct.toFixed(1).padStart(7)}% │ ${r.savedPct.toFixed(0).padStart(7)}% │ ${r.estimatedGames.toLocaleString().padStart(14)} │ ${r.filterPower.toFixed(1).padStart(9)}% │`);
    });
    console.log('└────┴────────────┴──────────┴──────────┴──────────┴────────────────┴────────────┘');
    
    // Comparar com PERCENTIL e HÍBRIDA
    const percentil = analyze(draws, { recMin: 132, recMax: 233 });
    const hibrida = analyze(draws, { recMin: 120, recMax: 239 });
    const best = results[0];
    
    console.log('\n' + '='.repeat(95));
    console.log('📊 COMPARATIVO FINAL');
    console.log('='.repeat(95));
    console.log('┌────────────────────┬──────────┬──────────┬──────────┬────────────────┬────────────┐');
    console.log('│ Configuração       │ Rec %    │ Raro %   │ Salvos % │ Jogos          │ Filtro %   │');
    console.log('├────────────────────┼──────────┼──────────┼──────────┼────────────────┼────────────┤');
    console.log(`│ 🥇 ÓTIMA ${best.config.recMin}-${best.config.recMax}    │ ${best.recPct.toFixed(1).padStart(7)}% │ ${best.raroPct.toFixed(1).padStart(7)}% │ ${best.savedPct.toFixed(0).padStart(7)}% │ ${best.estimatedGames.toLocaleString().padStart(14)} │ ${best.filterPower.toFixed(1).padStart(9)}% │`);
    console.log(`│ PERCENTIL 132-233  │ ${percentil.recPct.toFixed(1).padStart(7)}% │ ${percentil.raroPct.toFixed(1).padStart(7)}% │ ${percentil.savedPct.toFixed(0).padStart(7)}% │ ${percentil.estimatedGames.toLocaleString().padStart(14)} │ ${percentil.filterPower.toFixed(1).padStart(9)}% │`);
    console.log(`│ HÍBRIDA 120-239    │ ${hibrida.recPct.toFixed(1).padStart(7)}% │ ${hibrida.raroPct.toFixed(1).padStart(7)}% │ ${hibrida.savedPct.toFixed(0).padStart(7)}% │ ${hibrida.estimatedGames.toLocaleString().padStart(14)} │ ${hibrida.filterPower.toFixed(1).padStart(9)}% │`);
    console.log('└────────────────────┴──────────┴──────────┴──────────┴────────────────┴────────────┘');
    
    console.log(`\n📌 CONCLUSÃO:`);
    console.log(`   A melhor configuração com >= 75% de cobertura é: ${best.config.recMin}-${best.config.recMax}`);
    console.log(`   Diferença vs PERCENTIL: ${(percentil.estimatedGames - best.estimatedGames).toLocaleString()} jogos a menos`);
}

optimizeV2().catch(console.error);
