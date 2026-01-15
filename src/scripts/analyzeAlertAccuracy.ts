/**
 * ANÁLISE DE EFICÁCIA DOS ALERTAS PARA O GERADOR
 * Pergunta: Se o gerador usar alertas, qual a taxa de acerto?
 * Executa: npx ts-node src/scripts/analyzeAlertAccuracy.ts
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

interface Filter {
    name: string;
    getValue: (game: number[]) => number;
    recValues: number[];
}

// Usando os valores NOVOS (com os 6 ajustes)
const FILTERS: Filter[] = [
    { name: 'Soma', getValue: g => g.reduce((a,b) => a+b, 0), recValues: Array.from({length: 93}, (_, i) => 135 + i) }, // 135-227
    { name: 'Ímpares', getValue: g => g.filter(n => n % 2 !== 0).length, recValues: [2, 3, 4] },
    { name: 'Primos', getValue: g => g.filter(n => PRIMES.has(n)).length, recValues: [0, 1, 2] },
    { name: 'Fibonacci', getValue: g => g.filter(n => FIBONACCI.has(n)).length, recValues: [0, 1] },
    { name: 'Finais Iguais', getValue: g => { const e: Record<number,number> = {}; g.forEach(n => { const x = n % 10; e[x] = (e[x]||0)+1; }); return Object.values(e).filter(c => c >= 2).length; }, recValues: [0, 1] },
    { name: 'Linhas Vazias', getValue: g => { const r = [0,0,0,0,0,0]; g.forEach(n => { r[Math.floor((n-1)/10)]++; }); return r.filter(x => x === 0).length; }, recValues: [1, 2] },
    { name: 'Colunas Vazias', getValue: g => { const c = Array(10).fill(0); g.forEach(n => { c[n % 10]++; }); return c.filter(x => x === 0).length; }, recValues: [5, 6] },
];

function getDelayAndAvg(filter: Filter, value: number, draws: Draw[], upToIdx: number): { delay: number; avg: number } {
    const occurrences: number[] = [];
    for (let i = 0; i < upToIdx; i++) {
        if (filter.getValue(draws[i].dezenas) === value) {
            occurrences.push(i);
        }
    }
    
    let delay = upToIdx;
    if (occurrences.length > 0) {
        delay = upToIdx - occurrences[occurrences.length - 1] - 1;
    }
    
    let avg = 50;
    if (occurrences.length >= 2) {
        let total = 0;
        for (let i = 1; i < occurrences.length; i++) {
            total += occurrences[i] - occurrences[i - 1];
        }
        avg = total / (occurrences.length - 1);
    }
    
    return { delay, avg };
}

async function analyzeAlertAccuracy() {
    console.log('🔬 ANÁLISE DE EFICÁCIA DOS ALERTAS PARA O GERADOR\n');
    
    const draws = await fetchDraws();
    const startIdx = 100; // Começar com histórico suficiente
    
    let totalAlerts = 0;
    let alertsHit = 0;
    let sorteioCoberto = 0;
    let sorteioSemAlerta = 0;
    
    const perFilter: Record<string, { alerts: number; hits: number }> = {};
    FILTERS.forEach(f => { perFilter[f.name] = { alerts: 0, hits: 0 }; });
    
    for (let idx = startIdx; idx < draws.length; idx++) {
        const currentDraw = draws[idx];
        const pastDraws = draws.slice(0, idx);
        
        let anyAlertActive = false;
        let anyAlertHit = false;
        
        // Para cada filtro, verificar se há alerta ativo (valor raro atrasado)
        for (const filter of FILTERS) {
            const currentValue = filter.getValue(currentDraw.dezenas);
            const isRare = !filter.recValues.includes(currentValue);
            
            if (isRare) {
                // Este sorteio tem valor raro. O alerta estava ativo ANTES?
                const { delay, avg } = getDelayAndAvg(filter, currentValue, pastDraws, idx);
                const alertWasActive = delay > avg;
                
                if (alertWasActive) {
                    anyAlertActive = true;
                    anyAlertHit = true;
                    alertsHit++;
                    perFilter[filter.name].hits++;
                }
            }
            
            // Contar todos os alertas ativos ANTES deste sorteio
            // Para cada valor RARO possível, verificar se estava atrasado
            const allPossibleValues = filter.name === 'Soma' 
                ? [66, 67, 68, 69, 70, 228, 229, 230, 231, 232, 233, 234, 235] // Simplificado
                : Array.from({length: 7}, (_, i) => i);
            
            for (const v of allPossibleValues) {
                if (!filter.recValues.includes(v)) {
                    const { delay, avg } = getDelayAndAvg(filter, v, pastDraws, idx);
                    if (delay > avg) {
                        totalAlerts++;
                        perFilter[filter.name].alerts++;
                        anyAlertActive = true;
                    }
                }
            }
        }
        
        if (anyAlertHit) sorteioCoberto++;
        if (!anyAlertActive) sorteioSemAlerta++;
    }
    
    const totalSorteios = draws.length - startIdx;
    
    console.log('='.repeat(80));
    console.log('📊 RESUMO GERAL');
    console.log('='.repeat(80));
    console.log(`\nTotal de sorteios analisados: ${totalSorteios}`);
    console.log(`Sorteios com raro que estava atrasado: ${sorteioCoberto} (${((sorteioCoberto/totalSorteios)*100).toFixed(1)}%)`);
    console.log(`Sorteios sem nenhum alerta ativo: ${sorteioSemAlerta}`);
    
    console.log('\n' + '='.repeat(80));
    console.log('📊 TAXA DE ACERTO POR FILTRO');
    console.log('='.repeat(80));
    console.log('\n┌────────────────────┬────────────────┬────────────────┬────────────────┐');
    console.log('│ Filtro             │ Alertas Ativos │ Acertou        │ Taxa           │');
    console.log('├────────────────────┼────────────────┼────────────────┼────────────────┤');
    
    for (const filter of FILTERS) {
        const data = perFilter[filter.name];
        const taxa = data.alerts > 0 ? ((data.hits / data.alerts) * 100).toFixed(1) : '0.0';
        console.log(`│ ${filter.name.padEnd(18)} │ ${String(data.alerts).padStart(14)} │ ${String(data.hits).padStart(14)} │ ${taxa.padStart(13)}% │`);
    }
    console.log('└────────────────────┴────────────────┴────────────────┴────────────────┘');
    
    console.log('\n' + '='.repeat(80));
    console.log('🎯 ESTRATÉGIA PARA O GERADOR');
    console.log('='.repeat(80));
    console.log(`
OPÇÃO 1: Gerador "Seguro"
- Gera jogos APENAS com valores recomendados
- Cobertura esperada: ~5.8% dos sorteios
- Risco: Baixo, mas muitos sorteios perdidos

OPÇÃO 2: Gerador "Com Alertas"  
- Inclui 1 valor raro SE estiver atrasado
- Cobertura esperada: ~65% dos sorteios
- Risco: Depende de alertas acertarem

OPÇÃO 3: Gerador "Híbrido" (RECOMENDADO)
- 50% dos jogos: Apenas valores recomendados
- 50% dos jogos: Inclui 1 valor raro atrasado
- Balanceia segurança com oportunidade
`);
}

analyzeAlertAccuracy().catch(console.error);
