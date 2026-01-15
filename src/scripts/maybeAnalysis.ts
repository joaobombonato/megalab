/**
 * ANÁLISE FOCADA DOS VALORES "TALVEZ"
 * Analisar se vale a pena manter alertas para esses valores específicos
 * Executa: npx ts-node src/scripts/maybeAnalysis.ts
 */

interface Draw { dezenas: number[]; }

async function fetchDraws(): Promise<Draw[]> {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map((d: any) => ({
        dezenas: d.dezenas.map(Number).sort((a: number, b: number) => a - b)
    }));
}

const PRIMES_SET = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI_SET = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);
const MULT3_SET = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);
const FRAME_SET = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);

function getDelayAndAvg(values: number[], targetVal: number, upToIdx: number): { delay: number; avg: number } {
    const occurrences: number[] = [];
    for (let i = 0; i < upToIdx; i++) {
        if (values[i] === targetVal) occurrences.push(i);
    }
    
    const delay = occurrences.length > 0 ? upToIdx - occurrences[occurrences.length - 1] - 1 : upToIdx;
    let avg = 50;
    if (occurrences.length >= 2) {
        let totalGap = 0;
        for (let i = 1; i < occurrences.length; i++) totalGap += occurrences[i] - occurrences[i - 1];
        avg = totalGap / (occurrences.length - 1);
    }
    return { delay, avg };
}

async function maybeAnalysis() {
    console.log('🔬 ANÁLISE FOCADA DOS VALORES "TALVEZ"\n');
    console.log('Para cada valor, verificar se vale manter como raro com alerta.\n');
    
    const draws = await fetchDraws();
    const startIdx = 200;
    const total = draws.length;
    const analyzed = draws.length - startIdx;
    
    // Calcular valores para cada filtro
    const getFilterValues = {
        'Ímpares': (d: Draw) => d.dezenas.filter(n => n % 2 !== 0).length,
        'Primos': (d: Draw) => d.dezenas.filter(n => PRIMES_SET.has(n)).length,
        'Fibonacci': (d: Draw) => d.dezenas.filter(n => FIBONACCI_SET.has(n)).length,
        'Múlt.3': (d: Draw) => d.dezenas.filter(n => MULT3_SET.has(n)).length,
        'Moldura': (d: Draw) => d.dezenas.filter(n => FRAME_SET.has(n)).length,
        'LinhasVazias': (d: Draw) => { const r = [0,0,0,0,0,0]; d.dezenas.forEach(n => { r[Math.floor((n-1)/10)]++; }); return r.filter(x => x === 0).length; },
        'ColunasVazias': (d: Draw) => { const c = Array(10).fill(0); d.dezenas.forEach(n => { c[n % 10]++; }); return c.filter(x => x === 0).length; },
    };
    
    function analyzeValue(filterName: string, values: number[], targetVal: number) {
        // Quantas vezes ocorreu
        const occurrences = values.filter(v => v === targetVal).length;
        const occPct = ((occurrences / total) * 100).toFixed(1);
        
        // Quantas vezes alerta estava ativo ANTES de ocorrer
        let timesOccurred = 0;
        let timesAlertActive = 0;
        let timesAlertHit = 0;
        
        for (let idx = startIdx; idx < values.length; idx++) {
            const { delay, avg } = getDelayAndAvg(values, targetVal, idx);
            const alertActive = delay > avg;
            
            if (alertActive) timesAlertActive++;
            
            if (values[idx] === targetVal) {
                timesOccurred++;
                if (alertActive) timesAlertHit++;
            }
        }
        
        const alertHitRate = timesAlertActive > 0 ? ((timesAlertHit / timesAlertActive) * 100).toFixed(1) : '0.0';
        const alertActivePct = ((timesAlertActive / analyzed) * 100).toFixed(0);
        
        return {
            filterName,
            value: targetVal,
            occurrences,
            occPct,
            occInAnalyzed: timesOccurred,
            alertActive: timesAlertActive,
            alertActivePct,
            alertHit: timesAlertHit,
            alertHitRate,
        };
    }
    
    // Valores a analisar (conforme usuário definiu)
    const toAnalyze = [
        { filter: 'Ímpares', values: [0, 1] },          // 0 talvez, 1 já como raro
        { filter: 'Primos', values: [4] },              // 4 talvez
        { filter: 'Fibonacci', values: [3] },           // 3 talvez
        { filter: 'Múlt.3', values: [0, 4] },           // 0 e 4 talvez
        { filter: 'Moldura', values: [1, 5] },          // 1 e 5 talvez
        { filter: 'LinhasVazias', values: [0] },        // 0 talvez
        { filter: 'ColunasVazias', values: [7] },       // 7 talvez
    ];
    
    console.log('='.repeat(100));
    console.log('📊 ANÁLISE DE CADA VALOR "TALVEZ"');
    console.log('='.repeat(100));
    
    console.log('\n┌────────────────┬───────┬───────────┬───────────┬────────────────┬────────────────┬────────────────┐');
    console.log('│ Filtro         │ Valor │ Ocorrênc. │ % Total   │ Alerta Ativo % │ Aceitou Alerta │ Taxa Acerto    │');
    console.log('├────────────────┼───────┼───────────┼───────────┼────────────────┼────────────────┼────────────────┤');
    
    toAnalyze.forEach(item => {
        const filterValues = draws.map(d => (getFilterValues as any)[item.filter](d));
        
        item.values.forEach(val => {
            const result = analyzeValue(item.filter, filterValues, val);
            console.log(`│ ${result.filterName.padEnd(14)} │ ${String(result.value).padStart(5)} │ ${String(result.occurrences).padStart(9)} │ ${result.occPct.padStart(8)}% │ ${result.alertActivePct.padStart(13)}% │ ${String(result.alertHit).padStart(14)} │ ${result.alertHitRate.padStart(13)}% │`);
        });
    });
    
    console.log('└────────────────┴───────┴───────────┴───────────┴────────────────┴────────────────┴────────────────┘');
    
    // Tabela resumo de decisão
    console.log('\n\n' + '='.repeat(100));
    console.log('💡 SUGESTÃO DE DECISÃO');
    console.log('='.repeat(100));
    console.log(`
CRITÉRIOS PARA MANTER COMO RARO COM ALERTA:
- Taxa de Acerto > 15% = BOM (vale a pena o alerta)
- Taxa de Acerto 5-15% = MÉDIO (depende)
- Taxa de Acerto < 5% = RUIM (melhor ignorar)

Alerta Ativo % muito alto (> 60%) = alerta "poluído" (sempre ativo)
`);

    // Resumo final com estrutura atualizada
    console.log('\n' + '='.repeat(100));
    console.log('📋 ESTRUTURA SUGERIDA');
    console.log('='.repeat(100));
    console.log(`
| Filtro         | Recomendados  | Raros (alerta)   | Ignorar        |
|----------------|---------------|------------------|----------------|
| Ímpares        | 2, 3, 4       | 1, 5             | 0, 6           |
| Primos         | 0, 1, 2, 3    | (talvez 4)       | 5, 6           |
| Fibonacci      | 0, 1, 2       | (talvez 3)       | 4              |
| Múlt.3         | 1, 2, 3       | (talvez 0, 4)    | 5, 6           |
| Moldura        | 2, 3, 4       | (talvez 1, 5)    | 0, 6           |
| Linhas Vazias  | 1, 2, 3       | (talvez 0)       | 4, 5           |
| Colunas Vazias | 4, 5, 6       | (talvez 7)       | 0,1,2,3,8,9    |
`);
}

maybeAnalysis().catch(console.error);
