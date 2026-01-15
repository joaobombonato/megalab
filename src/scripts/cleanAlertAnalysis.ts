/**
 * ANÁLISE SEM VALORES MUITO RAROS
 * Primos: ignorar 4,5,6 (muito raros para serem úteis)
 * Fibonacci: ignorar 4 (muito raro)
 * Executa: npx ts-node src/scripts/cleanAlertAnalysis.ts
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

async function cleanAnalysis() {
    console.log('🔬 ANÁLISE LIMPA - SEM VALORES MUITO RAROS\n');
    
    const draws = await fetchDraws();
    const startIdx = 200;
    const total = draws.length - startIdx;
    
    const primosValues = draws.map(d => d.dezenas.filter(n => PRIMES.has(n)).length);
    const fibValues = draws.map(d => d.dezenas.filter(n => FIBONACCI.has(n)).length);
    
    function analyzeConfig(name: string, values: number[], recRange: number[], rarosUteis: number[]) {
        console.log(`\n${'='.repeat(80)}`);
        console.log(`📊 ${name}`);
        console.log(`Recomendados: [${recRange.join(', ')}]`);
        console.log(`Raros ÚTEIS: [${rarosUteis.join(', ')}] (ignorando os muito raros)`);
        console.log('='.repeat(80));
        
        let passedDirect = 0;
        let passedWithAlert = 0;
        let rareWithAlert = 0;
        let rareWithoutAlert = 0;
        
        for (let idx = startIdx; idx < values.length; idx++) {
            const val = values[idx];
            const inRec = recRange.includes(val);
            const isRaroUtil = rarosUteis.includes(val);
            
            if (inRec) {
                passedDirect++;
                passedWithAlert++;
            } else if (isRaroUtil) {
                // É um raro ÚTIL - verificar alerta
                const { delay, avg } = getDelayAndAvg(values, val, idx);
                if (delay > avg) {
                    passedWithAlert++;
                    rareWithAlert++;
                } else {
                    rareWithoutAlert++;
                }
            }
            // Se não é rec nem raro útil (ex: 4,5,6) - IGNORAR completamente
        }
        
        const directPct = ((passedDirect / total) * 100).toFixed(1);
        const withAlertPct = ((passedWithAlert / total) * 100).toFixed(1);
        const rareAlertPct = rarosUteis.length > 0 
            ? ((rareWithAlert / (rareWithAlert + rareWithoutAlert)) * 100).toFixed(1)
            : 'N/A';
        
        console.log(`\n📈 Resultados:`);
        console.log(`   Cobertura direta (só REC):   ${passedDirect}/${total} (${directPct}%)`);
        console.log(`   Cobertura com alertas:       ${passedWithAlert}/${total} (${withAlertPct}%)`);
        console.log(`   Taxa acerto alerta raro:     ${rareWithAlert}/${rareWithAlert + rareWithoutAlert} (${rareAlertPct}%)`);
        console.log(`   Perdidos (raro sem alerta):  ${rareWithoutAlert}`);
    }
    
    // PRIMOS - Diferentes configurações
    console.log('\n\n' + '#'.repeat(80));
    console.log('# PRIMOS - COMPARAÇÃO');
    console.log('#'.repeat(80));
    
    analyzeConfig('PRIMOS 1-3 (raro útil = 0)', primosValues, [1, 2, 3], [0]);
    analyzeConfig('PRIMOS 0-2 (raro útil = 3)', primosValues, [0, 1, 2], [3]);
    analyzeConfig('PRIMOS 0-3 (sem raros úteis)', primosValues, [0, 1, 2, 3], []);
    
    // FIBONACCI - Diferentes configurações
    console.log('\n\n' + '#'.repeat(80));
    console.log('# FIBONACCI - COMPARAÇÃO');
    console.log('#'.repeat(80));
    
    analyzeConfig('FIBONACCI 0-1 (raro útil = 2)', fibValues, [0, 1], [2]);
    analyzeConfig('FIBONACCI 0-2 (raro útil = 3)', fibValues, [0, 1, 2], [3]);
    analyzeConfig('FIBONACCI 0-2 (sem raros úteis)', fibValues, [0, 1, 2], []);
    
    // Resumo final
    console.log('\n\n' + '='.repeat(80));
    console.log('💡 CONCLUSÃO');
    console.log('='.repeat(80));
    console.log(`
PRIMOS:
- 0-2 com raro 3: Alerta do 3 acerta ~37% quando ativo
- 1-3 com raro 0: Alerta do 0 acerta ~37% quando ativo  
- Recomendação: Use 0-3 (ignora valores muito raros 4,5,6)

FIBONACCI:
- 0-1 com raro 2: Alerta do 2 acerta ~33% quando ativo
- 0-2: Quase 100% cobertura direta
- Recomendação: Use 0-2 (não precisa de alertas)
`);
}

cleanAnalysis().catch(console.error);
