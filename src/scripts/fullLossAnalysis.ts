/**
 * ANÁLISE COMPLETA COM % PERDIDOS TOTAIS
 * Inclui TODOS os valores fora do range (mesmo os muito raros)
 * Executa: npx ts-node src/scripts/fullLossAnalysis.ts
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

async function fullLossAnalysis() {
    console.log('🔬 ANÁLISE COMPLETA COM % PERDIDOS TOTAIS\n');
    
    const draws = await fetchDraws();
    const startIdx = 200;
    const total = draws.length - startIdx;
    
    const primosValues = draws.map(d => d.dezenas.filter(n => PRIMES.has(n)).length);
    const fibValues = draws.map(d => d.dezenas.filter(n => FIBONACCI.has(n)).length);
    
    // Contar distribuição
    function getDistribution(values: number[]): Record<number, number> {
        const dist: Record<number, number> = {};
        values.slice(startIdx).forEach(v => { dist[v] = (dist[v] || 0) + 1; });
        return dist;
    }
    
    const primosDist = getDistribution(primosValues);
    const fibDist = getDistribution(fibValues);
    
    console.log('📊 DISTRIBUIÇÃO PRIMOS:');
    Object.entries(primosDist).sort((a,b) => Number(a[0]) - Number(b[0])).forEach(([v, c]) => {
        console.log(`   ${v}: ${c} (${((c/total)*100).toFixed(1)}%)`);
    });
    
    console.log('\n📊 DISTRIBUIÇÃO FIBONACCI:');
    Object.entries(fibDist).sort((a,b) => Number(a[0]) - Number(b[0])).forEach(([v, c]) => {
        console.log(`   ${v}: ${c} (${((c/total)*100).toFixed(1)}%)`);
    });
    
    function analyzeConfigFull(
        name: string, 
        values: number[], 
        recRange: number[], 
        rarosUteis: number[],
        rarosMuitoRaros: number[]
    ) {
        let passedDirect = 0;
        let passedWithAlert = 0;
        let rareWithAlert = 0;
        let rareWithoutAlert = 0;
        let muitoRarosCount = 0;
        
        for (let idx = startIdx; idx < values.length; idx++) {
            const val = values[idx];
            
            if (recRange.includes(val)) {
                passedDirect++;
                passedWithAlert++;
            } else if (rarosUteis.includes(val)) {
                const { delay, avg } = getDelayAndAvg(values, val, idx);
                if (delay > avg) {
                    passedWithAlert++;
                    rareWithAlert++;
                } else {
                    rareWithoutAlert++;
                }
            } else if (rarosMuitoRaros.includes(val)) {
                muitoRarosCount++;
                // Mesmo muito raros, verifica alerta
                const { delay, avg } = getDelayAndAvg(values, val, idx);
                if (delay > avg) {
                    passedWithAlert++;
                }
            }
        }
        
        const totalPerdidos = rareWithoutAlert + muitoRarosCount;
        
        return {
            name,
            recRange: recRange.join(','),
            rarosUteis: rarosUteis.length > 0 ? rarosUteis.join(',') : '-',
            passedDirect,
            passedWithAlert,
            rareWithAlert,
            rareWithoutAlert,
            muitoRarosCount,
            totalPerdidos,
            directPct: ((passedDirect/total)*100).toFixed(1),
            alertPct: ((passedWithAlert/total)*100).toFixed(1),
            perdidosPct: ((totalPerdidos/total)*100).toFixed(1)
        };
    }
    
    // PRIMOS
    console.log('\n\n' + '='.repeat(100));
    console.log('📊 PRIMOS - ANÁLISE COMPLETA');
    console.log('='.repeat(100));
    
    const primosConfigs = [
        analyzeConfigFull('1-3 (raro=0)', primosValues, [1,2,3], [0], [4,5,6]),
        analyzeConfigFull('0-2 (raro=3)', primosValues, [0,1,2], [3], [4,5,6]),
        analyzeConfigFull('0-3 (sem raros)', primosValues, [0,1,2,3], [], [4,5,6]),
    ];
    
    console.log('\n┌──────────────────┬───────────┬───────────┬───────────┬───────────┬────────────┬────────────┐');
    console.log('│ Config           │ Cob.Dir.  │ Com Alert │ Raro s/Al │ Muito Rar │ TOT.PERD.  │ % PERDIDOS │');
    console.log('├──────────────────┼───────────┼───────────┼───────────┼───────────┼────────────┼────────────┤');
    
    primosConfigs.forEach(c => {
        console.log(`│ ${c.name.padEnd(16)} │ ${c.directPct.padStart(8)}% │ ${c.alertPct.padStart(8)}% │ ${String(c.rareWithoutAlert).padStart(9)} │ ${String(c.muitoRarosCount).padStart(9)} │ ${String(c.totalPerdidos).padStart(10)} │ ${c.perdidosPct.padStart(9)}% │`);
    });
    console.log('└──────────────────┴───────────┴───────────┴───────────┴───────────┴────────────┴────────────┘');
    
    // FIBONACCI
    console.log('\n\n' + '='.repeat(100));
    console.log('📊 FIBONACCI - ANÁLISE COMPLETA');
    console.log('='.repeat(100));
    
    const fibConfigs = [
        analyzeConfigFull('0-1 (raro=2)', fibValues, [0,1], [2], [3,4]),
        analyzeConfigFull('0-2 (raro=3)', fibValues, [0,1,2], [3], [4]),
        analyzeConfigFull('0-2 (sem raros)', fibValues, [0,1,2], [], [3,4]),
    ];
    
    console.log('\n┌──────────────────┬───────────┬───────────┬───────────┬───────────┬────────────┬────────────┐');
    console.log('│ Config           │ Cob.Dir.  │ Com Alert │ Raro s/Al │ Muito Rar │ TOT.PERD.  │ % PERDIDOS │');
    console.log('├──────────────────┼───────────┼───────────┼───────────┼───────────┼────────────┼────────────┤');
    
    fibConfigs.forEach(c => {
        console.log(`│ ${c.name.padEnd(16)} │ ${c.directPct.padStart(8)}% │ ${c.alertPct.padStart(8)}% │ ${String(c.rareWithoutAlert).padStart(9)} │ ${String(c.muitoRarosCount).padStart(9)} │ ${String(c.totalPerdidos).padStart(10)} │ ${c.perdidosPct.padStart(9)}% │`);
    });
    console.log('└──────────────────┴───────────┴───────────┴───────────┴───────────┴────────────┴────────────┘');
    
    console.log(`\n\n📌 Legenda:`);
    console.log(`   - Cob.Dir.: Cobertura direta (só valores recomendados)`);
    console.log(`   - Com Alert: Cobertura incluindo recuperados por alerta`);
    console.log(`   - Raro s/Al: Sorteios com raro ÚTIL que NÃO tinha alerta`);
    console.log(`   - Muito Rar: Sorteios com valores MUITO raros (4,5,6 etc)`);
    console.log(`   - TOT.PERD.: Total perdidos = Raro s/Al + Muito Rar`);
    console.log(`   - % PERDIDOS: Total perdidos / Total sorteios (${total})`);
}

fullLossAnalysis().catch(console.error);
