/**
 * CÁLCULO DE MILHÕES DE JOGOS POR CONFIGURAÇÃO
 * Compara Fibonacci 0-1 vs 0-2 em termos de redução de jogos
 * Executa: npx ts-node src/scripts/gamesReductionByConfig.ts
 */

const TOTAL_GAMES = 50_063_860;

interface Draw { dezenas: number[]; }

async function fetchDraws(): Promise<Draw[]> {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map((d: any) => ({
        dezenas: d.dezenas.map(Number).sort((a: number, b: number) => a - b)
    }));
}

const FIBONACCI = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);
const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);

async function calculateGamesReduction() {
    console.log('🔬 CÁLCULO DE MILHÕES DE JOGOS POR CONFIGURAÇÃO\n');
    console.log(`Total teórico C(60,6) = ${TOTAL_GAMES.toLocaleString()}\n`);
    
    const draws = await fetchDraws();
    const total = draws.length;
    
    const fibValues = draws.map(d => d.dezenas.filter(n => FIBONACCI.has(n)).length);
    const primosValues = draws.map(d => d.dezenas.filter(n => PRIMES.has(n)).length);
    
    function analyzeConfig(name: string, values: number[], recRange: number[]) {
        const passed = values.filter(v => recRange.includes(v)).length;
        const passedPct = passed / total;
        const estimatedGames = Math.round(passedPct * TOTAL_GAMES);
        
        return { name, recRange: recRange.join('-'), passed, passedPct, estimatedGames };
    }
    
    // FIBONACCI
    console.log('='.repeat(80));
    console.log('📊 FIBONACCI - COMPARAÇÃO DE MILHÕES DE JOGOS');
    console.log('='.repeat(80));
    
    const fibConfigs = [
        analyzeConfig('0-1', fibValues, [0, 1]),
        analyzeConfig('0-2', fibValues, [0, 1, 2]),
    ];
    
    console.log('\n┌────────────────┬────────────────┬────────────────┬────────────────┬────────────────┐');
    console.log('│ Config         │ Sorteios OK    │ % Histórico    │ Jogos Possív.  │ Redução        │');
    console.log('├────────────────┼────────────────┼────────────────┼────────────────┼────────────────┤');
    
    fibConfigs.forEach(c => {
        const reduction = TOTAL_GAMES - c.estimatedGames;
        const reductionPct = ((reduction / TOTAL_GAMES) * 100).toFixed(1);
        console.log(`│ Fib ${c.recRange.padEnd(10)} │ ${String(c.passed).padStart(14)} │ ${(c.passedPct * 100).toFixed(1).padStart(13)}% │ ${c.estimatedGames.toLocaleString().padStart(14)} │ ${(reduction / 1_000_000).toFixed(1).padStart(12)}M │`);
    });
    console.log('└────────────────┴────────────────┴────────────────┴────────────────┴────────────────┘');
    
    const fib01Games = fibConfigs[0].estimatedGames;
    const fib02Games = fibConfigs[1].estimatedGames;
    const fibDiff = fib02Games - fib01Games;
    
    console.log(`\n📌 Diferença: ${(fibDiff / 1_000_000).toFixed(1)}M jogos a MENOS com 0-1`);
    console.log(`   0-1: ${(fib01Games / 1_000_000).toFixed(1)}M jogos`);
    console.log(`   0-2: ${(fib02Games / 1_000_000).toFixed(1)}M jogos`);
    
    // PRIMOS
    console.log('\n\n' + '='.repeat(80));
    console.log('📊 PRIMOS - COMPARAÇÃO DE MILHÕES DE JOGOS');
    console.log('='.repeat(80));
    
    const primosConfigs = [
        analyzeConfig('1-3', primosValues, [1, 2, 3]),
        analyzeConfig('0-2', primosValues, [0, 1, 2]),
        analyzeConfig('0-3', primosValues, [0, 1, 2, 3]),
    ];
    
    console.log('\n┌────────────────┬────────────────┬────────────────┬────────────────┬────────────────┐');
    console.log('│ Config         │ Sorteios OK    │ % Histórico    │ Jogos Possív.  │ Redução        │');
    console.log('├────────────────┼────────────────┼────────────────┼────────────────┼────────────────┤');
    
    primosConfigs.forEach(c => {
        const reduction = TOTAL_GAMES - c.estimatedGames;
        console.log(`│ Pri ${c.recRange.padEnd(10)} │ ${String(c.passed).padStart(14)} │ ${(c.passedPct * 100).toFixed(1).padStart(13)}% │ ${c.estimatedGames.toLocaleString().padStart(14)} │ ${(reduction / 1_000_000).toFixed(1).padStart(12)}M │`);
    });
    console.log('└────────────────┴────────────────┴────────────────┴────────────────┴────────────────┘');
    
    // Resumo final
    console.log('\n\n' + '='.repeat(80));
    console.log('💡 TRADE-OFF FINAL');
    console.log('='.repeat(80));
    
    console.log(`
FIBONACCI:
  - 0-1: ~${(fib01Games / 1_000_000).toFixed(1)}M jogos (79.2% cobertura) - MAIS RESTRITIVO
  - 0-2: ~${(fib02Games / 1_000_000).toFixed(1)}M jogos (96.4% cobertura) - MENOS RESTRITIVO
  - Diferença: ${(fibDiff / 1_000_000).toFixed(1)}M jogos

PRIMOS:
  - 1-3: ~${(primosConfigs[0].estimatedGames / 1_000_000).toFixed(1)}M jogos (83.1% cobertura)
  - 0-2: ~${(primosConfigs[1].estimatedGames / 1_000_000).toFixed(1)}M jogos (77.7% cobertura)
  - 0-3: ~${(primosConfigs[2].estimatedGames / 1_000_000).toFixed(1)}M jogos (94.5% cobertura) - AMPLO

LEMBRE-SE: Isso é multiplicativo com os outros filtros!
Se você tem 15 filtros, a redução total é MUITO maior.
`);
}

calculateGamesReduction().catch(console.error);
