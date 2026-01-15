/**
 * SCRIPTS DE DECISÃO PARA FILTROS
 * Analisa: Primos, Fibonacci, Repetidos, Finais Iguais
 * Executa: npx ts-node src/scripts/decisionScripts.ts
 */

interface Draw { dezenas: number[]; }

async function fetchDraws(): Promise<Draw[]> {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map((d: any) => ({
        dezenas: d.dezenas.map(Number).sort((a: number, b: number) => a - b)
    }));
}

const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);

function getDelay(values: number[], targetVal: number, upToIdx: number): { delay: number; avg: number } {
    const occurrences: number[] = [];
    for (let i = 0; i < upToIdx; i++) {
        if (values[i] === targetVal) occurrences.push(i);
    }
    
    const delay = occurrences.length > 0 ? upToIdx - occurrences[occurrences.length - 1] - 1 : upToIdx;
    let avg = 50;
    if (occurrences.length >= 2) {
        let total = 0;
        for (let i = 1; i < occurrences.length; i++) total += occurrences[i] - occurrences[i - 1];
        avg = total / (occurrences.length - 1);
    }
    return { delay, avg };
}

function analyzeFilter(name: string, values: number[], options: { min: number; max: number }[]) {
    const total = values.length;
    
    console.log(`\n${'='.repeat(80)}`);
    console.log(`📊 ${name.toUpperCase()}`);
    console.log('='.repeat(80));
    
    // Distribuição
    const dist: Record<number, number> = {};
    values.forEach(v => { dist[v] = (dist[v] || 0) + 1; });
    
    console.log('\n📈 Distribuição:');
    Object.entries(dist).sort((a, b) => Number(a[0]) - Number(b[0])).forEach(([val, count]) => {
        const pct = ((count / total) * 100).toFixed(1);
        const bar = '█'.repeat(Math.round((count / total) * 50));
        console.log(`   ${val}: ${String(count).padStart(4)} (${pct.padStart(5)}%) ${bar}`);
    });
    
    // Testar cada opção
    console.log('\n🎯 Opções de Range:');
    console.log('┌────────────┬────────────┬────────────┬────────────┬────────────┐');
    console.log('│ Range      │ Cobertura  │ Com Alerta │ Perdidos   │ Recomendo  │');
    console.log('├────────────┼────────────┼────────────┼────────────┼────────────┤');
    
    const startIdx = 100;
    
    for (const opt of options) {
        let passedDirect = 0;
        let passedWithAlert = 0;
        let lost = 0;
        
        for (let idx = startIdx; idx < values.length; idx++) {
            const val = values[idx];
            const inRange = val >= opt.min && val <= opt.max;
            
            if (inRange) {
                passedDirect++;
                passedWithAlert++;
            } else {
                // Valor raro - verificar se estava atrasado
                const { delay, avg } = getDelay(values, val, idx);
                if (delay > avg) {
                    passedWithAlert++;
                } else {
                    lost++;
                }
            }
        }
        
        const analyzed = values.length - startIdx;
        const directPct = ((passedDirect / analyzed) * 100).toFixed(1);
        const withAlertPct = ((passedWithAlert / analyzed) * 100).toFixed(1);
        const lostPct = ((lost / analyzed) * 100).toFixed(1);
        
        const recommend = parseFloat(withAlertPct) >= 70 && parseFloat(lostPct) <= 35 ? '✅ SIM' : '⚠️ NÃO';
        
        console.log(`│ ${(opt.min + '-' + opt.max).padStart(10)} │ ${directPct.padStart(9)}% │ ${withAlertPct.padStart(9)}% │ ${lostPct.padStart(9)}% │ ${recommend.padStart(10)} │`);
    }
    
    console.log('└────────────┴────────────┴────────────┴────────────┴────────────┘');
}

async function runDecisionScripts() {
    console.log('🔬 SCRIPTS DE DECISÃO PARA FILTROS\n');
    
    const draws = await fetchDraws();
    console.log(`📊 Total de sorteios: ${draws.length}\n`);
    
    // === PRIMOS ===
    const primosValues = draws.map(d => d.dezenas.filter(n => PRIMES.has(n)).length);
    analyzeFilter('Primos', primosValues, [
        { min: 0, max: 2 },  // Proposto
        { min: 1, max: 3 },  // Atual histórico
        { min: 0, max: 3 },  // Amplo
        { min: 1, max: 2 },  // Restrito
    ]);
    
    // === FIBONACCI ===
    const fibValues = draws.map(d => d.dezenas.filter(n => FIBONACCI.has(n)).length);
    analyzeFilter('Fibonacci', fibValues, [
        { min: 0, max: 1 },  // Proposto
        { min: 0, max: 2 },  // Atual
    ]);
    
    // === REPETIDOS ===
    const repValues: number[] = [0]; // Primeiro não tem anterior
    for (let i = 1; i < draws.length; i++) {
        const prev = draws[i - 1].dezenas;
        const curr = draws[i].dezenas;
        repValues.push(curr.filter(n => prev.includes(n)).length);
    }
    analyzeFilter('Repetidos', repValues, [
        { min: 0, max: 1 },  // Atual
        { min: 0, max: 2 },  // Amplo
    ]);
    
    // === FINAIS IGUAIS ===
    const finaisValues = draws.map(d => {
        const endings: Record<number, number> = {};
        d.dezenas.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
        return Object.values(endings).filter(c => c >= 2).length;
    });
    analyzeFilter('Finais Iguais', finaisValues, [
        { min: 0, max: 1 },  // Proposto restrito
        { min: 0, max: 2 },  // Atual
        { min: 1, max: 2 },  // Só 1-2
    ]);
    
    // === CONSECUTIVOS ===
    const consecValues = draws.map(d => {
        let count = 0;
        const sorted = [...d.dezenas].sort((a, b) => a - b);
        for (let i = 0; i < sorted.length - 1; i++) {
            if (sorted[i + 1] - sorted[i] === 1) count++;
        }
        return count;
    });
    analyzeFilter('Consecutivos', consecValues, [
        { min: 0, max: 1 },  // Atual
        { min: 0, max: 2 },  // Amplo
    ]);
    
    console.log('\n\n' + '='.repeat(80));
    console.log('📌 LEGENDA:');
    console.log('='.repeat(80));
    console.log(`
- Cobertura: % de sorteios que passam SEM usar alertas
- Com Alerta: % de sorteios cobertos (passam + recuperados por alerta)
- Perdidos: % de sorteios com raro SEM alerta ativo
- Recomendo: ✅ SIM se Com Alerta >= 70% e Perdidos <= 35%
`);
}

runDecisionScripts().catch(console.error);
