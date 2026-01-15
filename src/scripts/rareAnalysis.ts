/**
 * ANÁLISE DE VALORES RARÍSSIMOS
 * Verifica: quantos sorteios têm pelo menos um desses valores?
 * E qual o problema dos alertas sempre ativos?
 * Executa: npx ts-node src/scripts/rareAnalysis.ts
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
const MULT3 = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);
const FRAME = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);

function getValues(draw: Draw) {
    const g = draw.dezenas;
    return {
        odds: g.filter(n => n % 2 !== 0).length,
        primes: g.filter(n => PRIMES.has(n)).length,
        fib: g.filter(n => FIBONACCI.has(n)).length,
        mult3: g.filter(n => MULT3.has(n)).length,
        frame: g.filter(n => FRAME.has(n)).length,
        emptyLines: (() => { const r = [0,0,0,0,0,0]; g.forEach(n => { r[Math.floor((n-1)/10)]++; }); return r.filter(x => x === 0).length; })(),
        emptyCols: (() => { const c = Array(10).fill(0); g.forEach(n => { c[n % 10]++; }); return c.filter(x => x === 0).length; })(),
    };
}

async function rareAnalysis() {
    console.log('🔬 ANÁLISE DE VALORES RARÍSSIMOS\n');
    
    const draws = await fetchDraws();
    const total = draws.length;
    
    // Definir raríssimos
    const rarissimosDef = {
        odds: [0, 6],
        primes: [4, 5, 6],
        fib: [3, 4],
        mult3: [4, 5, 6],
        frame: [0, 5, 6],
        emptyLines: [0, 4, 5],
        emptyCols: [0, 1, 2, 7, 8, 9],
    };
    
    // Contar ocorrências
    let sorteiosComRarissimo = 0;
    let sorteiosComMultiplos = 0;
    const countByFilter: Record<string, number> = {};
    
    Object.keys(rarissimosDef).forEach(k => { countByFilter[k] = 0; });
    
    draws.forEach(draw => {
        const vals = getValues(draw);
        let temRarissimo = 0;
        
        Object.entries(rarissimosDef).forEach(([key, rarissimos]) => {
            const val = (vals as any)[key];
            if (rarissimos.includes(val)) {
                temRarissimo++;
                countByFilter[key]++;
            }
        });
        
        if (temRarissimo > 0) sorteiosComRarissimo++;
        if (temRarissimo > 1) sorteiosComMultiplos++;
    });
    
    console.log('='.repeat(80));
    console.log('📊 QUANTOS SORTEIOS TÊM VALORES RARÍSSIMOS?');
    console.log('='.repeat(80));
    
    console.log(`\nTotal de sorteios: ${total}`);
    console.log(`Sorteios com PELO MENOS 1 raríssimo: ${sorteiosComRarissimo} (${((sorteiosComRarissimo/total)*100).toFixed(1)}%)`);
    console.log(`Sorteios com 2+ raríssimos: ${sorteiosComMultiplos} (${((sorteiosComMultiplos/total)*100).toFixed(1)}%)`);
    
    console.log('\n📋 Detalhamento por filtro:');
    Object.entries(countByFilter).forEach(([key, count]) => {
        const pct = ((count / total) * 100).toFixed(1);
        console.log(`   ${key}: ${count} (${pct}%)`);
    });
    
    // Análise do problema dos alertas sempre ativos
    console.log('\n\n' + '='.repeat(80));
    console.log('⚠️ PROBLEMA DOS ALERTAS SEMPRE ATIVOS');
    console.log('='.repeat(80));
    
    const startIdx = 200;
    const analyzed = draws.length - startIdx;
    
    function checkAlwaysActive(filterName: string, values: number[], rarissimos: number[]) {
        let alertasSempreAtivos = 0;
        let alertasTotal = 0;
        
        for (const rarVal of rarissimos) {
            let timesAlertWasActive = 0;
            
            for (let idx = startIdx; idx < draws.length; idx++) {
                // Calcular delay e média
                const occurrences: number[] = [];
                for (let i = 0; i < idx; i++) {
                    if (values[i] === rarVal) occurrences.push(i);
                }
                
                const delay = occurrences.length > 0 ? idx - occurrences[occurrences.length - 1] - 1 : idx;
                let avgInterval = 50;
                if (occurrences.length >= 2) {
                    let totalGap = 0;
                    for (let i = 1; i < occurrences.length; i++) totalGap += occurrences[i] - occurrences[i - 1];
                    avgInterval = totalGap / (occurrences.length - 1);
                }
                
                if (delay > avgInterval) timesAlertWasActive++;
            }
            
            const pctActive = (timesAlertWasActive / analyzed) * 100;
            if (pctActive > 50) {
                console.log(`   ${filterName} val=${rarVal}: Alerta ativo ${pctActive.toFixed(0)}% do tempo`);
                alertasSempreAtivos++;
            }
            alertasTotal++;
        }
        
        return { alertasSempreAtivos, alertasTotal };
    }
    
    console.log('\n📋 Alertas que ficam ativos >50% do tempo:');
    
    const oddsVals = draws.map(d => d.dezenas.filter(n => n % 2 !== 0).length);
    const primesVals = draws.map(d => d.dezenas.filter(n => PRIMES.has(n)).length);
    const fibVals = draws.map(d => d.dezenas.filter(n => FIBONACCI.has(n)).length);
    const mult3Vals = draws.map(d => d.dezenas.filter(n => MULT3.has(n)).length);
    const frameVals = draws.map(d => d.dezenas.filter(n => FRAME.has(n)).length);
    const emptyLinesVals = draws.map(d => { const r = [0,0,0,0,0,0]; d.dezenas.forEach(n => { r[Math.floor((n-1)/10)]++; }); return r.filter(x => x === 0).length; });
    const emptyColsVals = draws.map(d => { const c = Array(10).fill(0); d.dezenas.forEach(n => { c[n % 10]++; }); return c.filter(x => x === 0).length; });
    
    checkAlwaysActive('Ímpares', oddsVals, [0, 6]);
    checkAlwaysActive('Primos', primesVals, [4, 5, 6]);
    checkAlwaysActive('Fibonacci', fibVals, [3, 4]);
    checkAlwaysActive('Múlt.3', mult3Vals, [4, 5, 6]);
    checkAlwaysActive('Moldura', frameVals, [0, 5, 6]);
    checkAlwaysActive('LinhasVazias', emptyLinesVals, [0, 4, 5]);
    checkAlwaysActive('ColunasVazias', emptyColsVals, [0, 1, 2, 7, 8, 9]);
    
    // Sugestão final
    console.log('\n\n' + '='.repeat(80));
    console.log('💡 SUGESTÃO');
    console.log('='.repeat(80));
    console.log(`
Os valores "raríssimos" têm dois problemas:
1. Ocorrem raramente → alertas quase NUNCA acertam
2. Por serem raros, sempre estão "atrasados" → alertas SEMPRE ativos

SOLUÇÃO: Não rastrear esses valores como raros/extras.
- Considerá-los "fora do escopo" do sistema
- Quando acontecem, são "outliers" não previsíveis
- Isso LIMPA os alertas e melhora a taxa de acerto
`);
}

rareAnalysis().catch(console.error);
