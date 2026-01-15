/**
 * ANÁLISE DETALHADA DE ALERTAS POR VALOR RARO
 * Para cada valor raro de Primos/Fibonacci, qual a taxa de acerto do alerta?
 * Executa: npx ts-node src/scripts/alertAccuracyByValue.ts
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

function getDelayAndAvg(values: number[], targetVal: number, upToIdx: number): { delay: number; avg: number } {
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

async function analyzeAlertAccuracyByValue() {
    console.log('🔬 ANÁLISE DE TAXA DE ACERTO DOS ALERTAS POR VALOR RARO\n');
    console.log('Pergunta: Se o valor X é raro e o alerta está ativo, quantas vezes ele SAI?\n');
    
    const draws = await fetchDraws();
    const startIdx = 200;
    
    // Primos
    const primosValues = draws.map(d => d.dezenas.filter(n => PRIMES.has(n)).length);
    
    // Fibonacci
    const fibValues = draws.map(d => d.dezenas.filter(n => FIBONACCI.has(n)).length);
    
    function analyzeFilter(name: string, values: number[], recRange: { min: number; max: number }) {
        console.log(`\n${'='.repeat(80)}`);
        console.log(`📊 ${name.toUpperCase()} (Recomendado: ${recRange.min}-${recRange.max})`);
        console.log('='.repeat(80));
        
        // Identificar valores raros
        const allValues = new Set(values);
        const rareValues = [...allValues].filter(v => v < recRange.min || v > recRange.max).sort((a,b) => a-b);
        
        console.log(`\nValores RAROS: [${rareValues.join(', ')}]`);
        
        console.log('\n┌────────────┬────────────────┬────────────────┬────────────────┬────────────────┐');
        console.log('│ Valor Raro │ Vezes Ocorreu  │ Alertas Ativos │ Alerta Acertou │ Taxa de Acerto │');
        console.log('├────────────┼────────────────┼────────────────┼────────────────┼────────────────┤');
        
        for (const rareVal of rareValues) {
            let timesOccurred = 0;
            let timesAlertWasActive = 0;
            let timesAlertHit = 0;
            
            for (let idx = startIdx; idx < values.length; idx++) {
                const { delay, avg } = getDelayAndAvg(values, rareVal, idx);
                const alertActive = delay > avg;
                
                if (alertActive) {
                    timesAlertWasActive++;
                    
                    // O valor raro SAIU neste sorteio?
                    if (values[idx] === rareVal) {
                        timesAlertHit++;
                        timesOccurred++;
                    }
                } else if (values[idx] === rareVal) {
                    timesOccurred++;
                }
            }
            
            const hitRate = timesAlertWasActive > 0 
                ? ((timesAlertHit / timesAlertWasActive) * 100).toFixed(1) 
                : '0.0';
            
            console.log(`│ ${String(rareVal).padStart(10)} │ ${String(timesOccurred).padStart(14)} │ ${String(timesAlertWasActive).padStart(14)} │ ${String(timesAlertHit).padStart(14)} │ ${hitRate.padStart(13)}% │`);
        }
        
        console.log('└────────────┴────────────────┴────────────────┴────────────────┴────────────────┘');
        
        console.log(`
📌 Legenda:
   - Vezes Ocorreu: quantas vezes esse valor raro apareceu
   - Alertas Ativos: quantas vezes o alerta estava ativo (delay > média)
   - Alerta Acertou: das vezes que o alerta estava ativo, quantas o valor SAIU
   - Taxa de Acerto: Alerta Acertou / Alertas Ativos
`);
    }
    
    // Primos com diferentes configurações
    console.log('\n\n' + '#'.repeat(80));
    console.log('# CONFIGURAÇÃO: PRIMOS 0-2 (raro = 3, 4, 5, 6)');
    console.log('#'.repeat(80));
    analyzeFilter('Primos 0-2', primosValues, { min: 0, max: 2 });
    
    console.log('\n\n' + '#'.repeat(80));
    console.log('# CONFIGURAÇÃO: PRIMOS 1-3 (raro = 0, 4, 5, 6)');
    console.log('#'.repeat(80));
    analyzeFilter('Primos 1-3', primosValues, { min: 1, max: 3 });
    
    // Fibonacci
    console.log('\n\n' + '#'.repeat(80));
    console.log('# CONFIGURAÇÃO: FIBONACCI 0-1 (raro = 2, 3, 4)');
    console.log('#'.repeat(80));
    analyzeFilter('Fibonacci 0-1', fibValues, { min: 0, max: 1 });
    
    console.log('\n\n' + '#'.repeat(80));
    console.log('# CONFIGURAÇÃO: FIBONACCI 0-2 (raro = 3, 4)');
    console.log('#'.repeat(80));
    analyzeFilter('Fibonacci 0-2', fibValues, { min: 0, max: 2 });
}

analyzeAlertAccuracyByValue().catch(console.error);
