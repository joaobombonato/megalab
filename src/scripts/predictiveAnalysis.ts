/**
 * ANÁLISE PREDITIVA REAL DOS ALERTAS
 * Pergunta: ANTES do sorteio, se eu olhar os alertas ativos, quantos vão acertar?
 * Foco nos 15 filtros de valores
 * Executa: npx ts-node src/scripts/predictiveAnalysis.ts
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

interface Filter {
    id: string;
    name: string;
    getValue: (game: number[], idx?: number, draws?: Draw[]) => number;
    recMin: number;
    recMax: number;
}

const FILTERS: Filter[] = [
    { id: 'sum', name: 'Somatória', getValue: g => g.reduce((a,b) => a+b, 0), recMin: 135, recMax: 227 },
    { id: 'odds', name: 'Ímpares', getValue: g => g.filter(n => n % 2 !== 0).length, recMin: 2, recMax: 4 },
    { id: 'primes', name: 'Primos', getValue: g => PRIMES.size > 0 ? g.filter(n => PRIMES.has(n)).length : 0, recMin: 0, recMax: 2 },
    { id: 'fibonacci', name: 'Fibonacci', getValue: g => g.filter(n => FIBONACCI.has(n)).length, recMin: 0, recMax: 1 },
    { id: 'mult3', name: 'Múlt. 3', getValue: g => g.filter(n => MULT3.has(n)).length, recMin: 1, recMax: 3 },
    { id: 'frame', name: 'Moldura', getValue: g => g.filter(n => FRAME.has(n)).length, recMin: 2, recMax: 4 },
    { id: 'zeros', name: 'Finais Zero', getValue: g => g.filter(n => n % 10 === 0).length, recMin: 0, recMax: 1 },
    { id: 'sameEnding', name: 'Finais Iguais', getValue: g => { const e: Record<number,number> = {}; g.forEach(n => { const x = n % 10; e[x] = (e[x]||0)+1; }); return Object.values(e).filter(c => c >= 2).length; }, recMin: 0, recMax: 1 },
    { id: 'consecutive', name: 'Consecutivos', getValue: g => { let c = 0; const s = [...g].sort((a,b)=>a-b); for(let i=0;i<s.length-1;i++) if(s[i+1]-s[i]===1) c++; return c; }, recMin: 0, recMax: 1 },
    { id: 'emptyLines', name: 'Linhas Vazias', getValue: g => { const r = [0,0,0,0,0,0]; g.forEach(n => { r[Math.floor((n-1)/10)]++; }); return r.filter(x => x === 0).length; }, recMin: 1, recMax: 2 },
    { id: 'emptyCols', name: 'Colunas Vazias', getValue: g => { const c = Array(10).fill(0); g.forEach(n => { c[n % 10]++; }); return c.filter(x => x === 0).length; }, recMin: 5, recMax: 6 },
    { id: 'emptyQuads', name: 'Quadr. Vazios', getValue: g => { const getQ = (n: number) => { const r = Math.floor((n-1)/10); const c = (n-1)%10; if(r<3) return c<5?1:2; return c<5?3:4; }; return 4 - new Set(g.map(n => getQ(n))).size; }, recMin: 0, recMax: 1 },
];

function getFilterStats(filter: Filter, value: number, draws: Draw[], upToIdx: number): { delay: number; avg: number; isAlert: boolean } {
    const occurrences: number[] = [];
    for (let i = 0; i < upToIdx; i++) {
        if (filter.getValue(draws[i].dezenas, i, draws) === value) {
            occurrences.push(i);
        }
    }
    
    const delay = occurrences.length > 0 ? upToIdx - occurrences[occurrences.length - 1] - 1 : upToIdx;
    
    let avg = 50;
    if (occurrences.length >= 2) {
        let total = 0;
        for (let i = 1; i < occurrences.length; i++) {
            total += occurrences[i] - occurrences[i - 1];
        }
        avg = total / (occurrences.length - 1);
    }
    
    return { delay, avg, isAlert: delay > avg };
}

async function predictiveAnalysis() {
    console.log('🔬 ANÁLISE PREDITIVA REAL DOS ALERTAS\n');
    console.log('Pergunta: Se eu olhar os alertas ANTES do sorteio, qual a taxa de acerto?\n');
    
    const draws = await fetchDraws();
    const startIdx = 200;
    
    // Estatísticas por cenário
    let sorteiosSemRaro = 0;           // Todos os filtros OK
    let sorteiosComRaroESemAlerta = 0; // Raro saiu mas NÃO estava atrasado
    let sorteiosComRaroEComAlerta = 0; // Raro saiu E estava atrasado
    
    // Quantos alertas ativos por sorteio (média)
    let totalAlertasAtivos = 0;
    let totalAlertasQueAcertaram = 0;
    
    for (let idx = startIdx; idx < draws.length; idx++) {
        const currentDraw = draws[idx];
        const pastDraws = draws.slice(0, idx);
        
        let temRaro = false;
        let raroTinhaAlerta = false;
        let alertasAtivosAgora = 0;
        let alertasQueAcertaram = 0;
        
        for (const filter of FILTERS) {
            const currentValue = filter.getValue(currentDraw.dezenas, idx, draws);
            const isRare = currentValue < filter.recMin || currentValue > filter.recMax;
            
            // Contar alertas ativos ANTES do sorteio
            for (let v = 0; v <= 10; v++) {
                if (v < filter.recMin || v > filter.recMax) {
                    const stats = getFilterStats(filter, v, pastDraws, idx);
                    if (stats.isAlert) {
                        alertasAtivosAgora++;
                        if (v === currentValue && isRare) {
                            alertasQueAcertaram++;
                        }
                    }
                }
            }
            
            if (isRare) {
                temRaro = true;
                const stats = getFilterStats(filter, currentValue, pastDraws, idx);
                if (stats.isAlert) {
                    raroTinhaAlerta = true;
                }
            }
        }
        
        totalAlertasAtivos += alertasAtivosAgora;
        totalAlertasQueAcertaram += alertasQueAcertaram;
        
        if (!temRaro) {
            sorteiosSemRaro++;
        } else if (raroTinhaAlerta) {
            sorteiosComRaroEComAlerta++;
        } else {
            sorteiosComRaroESemAlerta++;
        }
    }
    
    const total = draws.length - startIdx;
    const mediaAlertasAtivos = totalAlertasAtivos / total;
    
    console.log('='.repeat(80));
    console.log('📊 DISTRIBUIÇÃO DOS SORTEIOS');
    console.log('='.repeat(80));
    console.log(`\nTotal de sorteios analisados: ${total}`);
    console.log(`\n┌────────────────────────────────────────────────┬────────────┬────────────┐`);
    console.log(`│ Cenário                                        │ Quantidade │ Percentual │`);
    console.log(`├────────────────────────────────────────────────┼────────────┼────────────┤`);
    console.log(`│ ✅ Sem raro (todos filtros OK)                  │ ${String(sorteiosSemRaro).padStart(10)} │ ${((sorteiosSemRaro/total)*100).toFixed(1).padStart(9)}% │`);
    console.log(`│ ⚠️ Com raro E alerta ativo (recuperável)        │ ${String(sorteiosComRaroEComAlerta).padStart(10)} │ ${((sorteiosComRaroEComAlerta/total)*100).toFixed(1).padStart(9)}% │`);
    console.log(`│ ❌ Com raro MAS sem alerta (perdido)            │ ${String(sorteiosComRaroESemAlerta).padStart(10)} │ ${((sorteiosComRaroESemAlerta/total)*100).toFixed(1).padStart(9)}% │`);
    console.log(`└────────────────────────────────────────────────┴────────────┴────────────┘`);
    
    const cobertura = sorteiosSemRaro + sorteiosComRaroEComAlerta;
    console.log(`\n📊 COBERTURA TOTAL: ${cobertura}/${total} (${((cobertura/total)*100).toFixed(1)}%)`);
    
    console.log('\n' + '='.repeat(80));
    console.log('📊 ESTATÍSTICAS DE ALERTAS');
    console.log('='.repeat(80));
    console.log(`\nMédia de alertas ativos por sorteio: ${mediaAlertasAtivos.toFixed(1)}`);
    console.log(`Total de alertas que acertaram: ${totalAlertasQueAcertaram}`);
    console.log(`Taxa de acerto por alerta: ${((totalAlertasQueAcertaram/totalAlertasAtivos)*100).toFixed(2)}%`);
    
    console.log('\n' + '='.repeat(80));
    console.log('💡 INTERPRETAÇÃO');
    console.log('='.repeat(80));
    console.log(`
1. FILTROS SECOS: ${((sorteiosSemRaro/total)*100).toFixed(1)}% dos sorteios passam sem usar alertas
2. ALERTAS RECUPERAM: ${((sorteiosComRaroEComAlerta/total)*100).toFixed(1)}% a mais
3. PERDIDOS: ${((sorteiosComRaroESemAlerta/total)*100).toFixed(1)}% tinham raro SEM alerta ativo

O sistema de alertas funciona assim:
- ${mediaAlertasAtivos.toFixed(0)} alertas ativos em média antes de cada sorteio
- Quando um raro sai, ele ESTAVA nos alertas em ${((sorteiosComRaroEComAlerta/(sorteiosComRaroEComAlerta+sorteiosComRaroESemAlerta))*100).toFixed(1)}% das vezes

PARA O GERADOR:
- Gerar jogos com valores recomendados = base segura
- Incluir 1 valor raro do TOP alertas = aproveitar oportunidades
`);
}

predictiveAnalysis().catch(console.error);
