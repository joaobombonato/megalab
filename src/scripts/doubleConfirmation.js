/**
 * ANÁLISE DE CONFIRMAÇÃO DUPLA POR PADRÃO
 * 
 * Objetivo: Testar cada critério de confirmação para cada padrão/filtro
 * Base: Manter 1x média (alta cobertura) + adicionar confirmação para melhorar precisão
 * 
 * Critérios testados:
 * A - Proximidade de Pico Histórico
 * B - Valores Relacionados Recentes (vizinhos)
 * C - Cluster de Raros Ativos
 * D - Padrão de Reversão (valor oposto no último sorteio)
 * 
 * Execução: node src/scripts/doubleConfirmation.js
 */

const PATTERN_CONFIGS = {
    odds: { name: 'Impares', recommended: [2, 3, 4], extra: [1, 5] },
    primes: { name: 'Primos', recommended: [1, 2, 3], extra: [0, 4] },
    mult3: { name: 'Mult3', recommended: [1, 2, 3], extra: [0, 4] },
    frame: { name: 'Moldura', recommended: [2, 3, 4], extra: [1, 5] },
    repeated: { name: 'Repetidos', recommended: [0, 1], extra: [2] },
    zeros: { name: 'FinaisZero', recommended: [0, 1], extra: [2] },
    sameEnding3: { name: 'FinaisTriplos', recommended: [0], extra: [1] },
    consecutive: { name: 'Consecutivos', recommended: [0, 1], extra: [2] },
    emptyCols: { name: 'ColVazias', recommended: [4, 5, 6], extra: [7] },
    emptyQuads: { name: 'QuadVazios', recommended: [0, 1], extra: [2] },
};

const PRIMES_SET = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const MULT3_SET = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);
const FRAME_SET = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);

async function fetchDraws() {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map(d => ({
        dezenas: d.dezenas.map(Number).sort((a, b) => a - b)
    }));
}

function calculateValue(key, numbers, prevNumbers = []) {
    switch (key) {
        case 'odds': return numbers.filter(n => n % 2 !== 0).length;
        case 'primes': return numbers.filter(n => PRIMES_SET.has(n)).length;
        case 'mult3': return numbers.filter(n => MULT3_SET.has(n)).length;
        case 'frame': return numbers.filter(n => FRAME_SET.has(n)).length;
        case 'repeated': return numbers.filter(n => prevNumbers.includes(n)).length;
        case 'zeros': return numbers.filter(n => n % 10 === 0).length;
        case 'sameEnding3': {
            const endings = {};
            numbers.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            return Object.values(endings).filter(c => c >= 3).length;
        }
        case 'consecutive': {
            let count = 0;
            for (let i = 1; i < numbers.length; i++) {
                if (numbers[i] - numbers[i-1] === 1) count++;
            }
            return count;
        }
        case 'emptyCols': {
            const usedCols = new Set(numbers.map(n => n % 10));
            return 10 - usedCols.size;
        }
        case 'emptyQuads': {
            const getQuad = (n) => {
                const row = Math.floor((n-1)/10);
                const col = (n-1) % 10;
                if (row < 3 && col < 5) return 0;
                if (row < 3 && col >= 5) return 1;
                if (row >= 3 && col < 5) return 2;
                return 3;
            };
            const usedQuads = new Set(numbers.map(n => getQuad(n)));
            return 4 - usedQuads.size;
        }
        default: return 0;
    }
}

async function analyzeDoubleConfirmation() {
    console.log('Carregando dados da API...');
    const draws = await fetchDraws();
    console.log(`\n=== ANALISE DE CONFIRMACAO DUPLA POR PADRAO ===`);
    console.log(`Total de sorteios: ${draws.length}`);
    console.log(`Base: 1x media + criterio de confirmacao\n`);

    const keysToAnalyze = ['odds', 'primes', 'mult3', 'frame', 'repeated', 'zeros', 'sameEnding3', 'consecutive', 'emptyCols', 'emptyQuads'];
    
    const allResults = [];

    for (const key of keysToAnalyze) {
        const config = PATTERN_CONFIGS[key];
        if (!config || config.extra.length === 0) continue;

        for (const targetValue of config.extra) {
            // Pré-calcular todos os valores e intervalos
            const values = [];
            const intervals = [];
            let lastOccurrence = -1;
            
            for (let i = 0; i < draws.length; i++) {
                const prevNumbers = i > 0 ? draws[i-1].dezenas : [];
                const val = calculateValue(key, draws[i].dezenas, prevNumbers);
                values.push(val);
                
                if (val === targetValue) {
                    if (lastOccurrence >= 0) {
                        intervals.push(i - lastOccurrence);
                    }
                    lastOccurrence = i;
                }
            }

            if (intervals.length < 10) continue;
            
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            const maxInterval = Math.max(...intervals);
            const sortedIntervals = [...intervals].sort((a, b) => a - b);
            const percentile90 = sortedIntervals[Math.floor(sortedIntervals.length * 0.9)];

            // Testar cada critério
            const criteriaResults = {
                base: { alerts: 0, hits: 0, raresTotal: 0, raresCovered: 0 },
                A: { alerts: 0, hits: 0, raresTotal: 0, raresCovered: 0 }, // Pico histórico
                B: { alerts: 0, hits: 0, raresTotal: 0, raresCovered: 0 }, // Vizinhos
                C: { alerts: 0, hits: 0, raresTotal: 0, raresCovered: 0 }, // Cluster
                D: { alerts: 0, hits: 0, raresTotal: 0, raresCovered: 0 }, // Reversão
            };

            let currentDelay = 0;
            
            // Calcular valores de todos os padrões para critério C
            const allPatternValues = {};
            for (const k of keysToAnalyze) {
                allPatternValues[k] = [];
                for (let i = 0; i < draws.length; i++) {
                    const prevNumbers = i > 0 ? draws[i-1].dezenas : [];
                    allPatternValues[k].push(calculateValue(k, draws[i].dezenas, prevNumbers));
                }
            }

            for (let i = 100; i < draws.length; i++) {
                const isRare = values[i] === targetValue;
                const alertBase = currentDelay > avgInterval; // 1x média
                
                // Critério A: Proximidade de Pico (atraso > 70% do máximo histórico)
                const criterioA = currentDelay > maxInterval * 0.7;
                
                // Critério B: Valor vizinho apareceu recentemente (últimos 3 sorteios)
                const neighbors = [targetValue - 1, targetValue + 1].filter(v => v >= 0);
                let criterioB = false;
                for (let j = 1; j <= 3; j++) {
                    if (i - j >= 0 && neighbors.includes(values[i - j])) {
                        criterioB = true;
                        break;
                    }
                }
                
                // Critério C: Pelo menos 2 outros padrões raros têm alerta ativo
                let rarosAtivos = 0;
                for (const k of keysToAnalyze) {
                    if (k === key) continue;
                    const kConfig = PATTERN_CONFIGS[k];
                    if (!kConfig) continue;
                    for (const rv of kConfig.extra) {
                        // Simplificado: verificar se valor raro apareceu nos últimos avgInterval sorteios
                        let kDelay = 0;
                        for (let j = i - 1; j >= Math.max(0, i - 50); j--) {
                            if (allPatternValues[k][j] === rv) break;
                            kDelay++;
                        }
                        // Assumir média genérica de 20 para outros padrões
                        if (kDelay > 20) rarosAtivos++;
                    }
                }
                const criterioC = rarosAtivos >= 3;
                
                // Critério D: Valor oposto no último sorteio
                const opposite = targetValue <= 2 ? 4 : 1; // Se raro é baixo, oposto é alto
                const criterioD = values[i - 1] === opposite;

                // Contabilizar BASE (só 1x média)
                if (alertBase) {
                    criteriaResults.base.alerts++;
                    if (isRare) criteriaResults.base.hits++;
                }
                if (isRare) {
                    criteriaResults.base.raresTotal++;
                    if (alertBase) criteriaResults.base.raresCovered++;
                }

                // Contabilizar cada critério (1x média + critério)
                if (alertBase && criterioA) {
                    criteriaResults.A.alerts++;
                    if (isRare) criteriaResults.A.hits++;
                }
                if (isRare) {
                    criteriaResults.A.raresTotal++;
                    if (alertBase && criterioA) criteriaResults.A.raresCovered++;
                }

                if (alertBase && criterioB) {
                    criteriaResults.B.alerts++;
                    if (isRare) criteriaResults.B.hits++;
                }
                if (isRare) {
                    criteriaResults.B.raresTotal++;
                    if (alertBase && criterioB) criteriaResults.B.raresCovered++;
                }

                if (alertBase && criterioC) {
                    criteriaResults.C.alerts++;
                    if (isRare) criteriaResults.C.hits++;
                }
                if (isRare) {
                    criteriaResults.C.raresTotal++;
                    if (alertBase && criterioC) criteriaResults.C.raresCovered++;
                }

                if (alertBase && criterioD) {
                    criteriaResults.D.alerts++;
                    if (isRare) criteriaResults.D.hits++;
                }
                if (isRare) {
                    criteriaResults.D.raresTotal++;
                    if (alertBase && criterioD) criteriaResults.D.raresCovered++;
                }

                // Atualizar delay
                if (isRare) {
                    currentDelay = 0;
                } else {
                    currentDelay++;
                }
            }

            // Calcular métricas
            const patternResult = {
                pattern: config.name,
                value: targetValue,
                avgInterval: avgInterval.toFixed(1),
                maxInterval,
                criteria: {}
            };

            for (const c of ['base', 'A', 'B', 'C', 'D']) {
                const r = criteriaResults[c];
                patternResult.criteria[c] = {
                    precisao: r.alerts > 0 ? (r.hits / r.alerts * 100).toFixed(1) : '0.0',
                    cobertura: r.raresTotal > 0 ? (r.raresCovered / r.raresTotal * 100).toFixed(1) : '0.0',
                    alerts: r.alerts,
                    hits: r.hits
                };
            }

            allResults.push(patternResult);
        }
    }

    // Imprimir resultados por padrão
    console.log('='.repeat(120));
    console.log('RESULTADOS POR PADRAO/FILTRO');
    console.log('='.repeat(120));
    console.log('');
    console.log('Legenda:');
    console.log('  BASE = Apenas 1x media (sem confirmacao)');
    console.log('  A = 1x + Proximidade de Pico (atraso > 70% do max)');
    console.log('  B = 1x + Vizinho Recente (valor +/-1 nos ultimos 3 sorteios)');
    console.log('  C = 1x + Cluster (3+ outros raros com alerta ativo)');
    console.log('  D = 1x + Reversao (valor oposto no ultimo sorteio)');
    console.log('');

    for (const r of allResults) {
        console.log('-'.repeat(120));
        console.log(`${r.pattern} = ${r.value} (media ${r.avgInterval}, max ${r.maxInterval})`);
        console.log('-'.repeat(120));
        console.log('Criterio | Precisao | Cobertura | Alertas | Acertos | Melhoria Precisao');
        console.log('---------|----------|-----------|---------|---------|------------------');
        
        const basePrecisao = parseFloat(r.criteria.base.precisao);
        
        for (const c of ['base', 'A', 'B', 'C', 'D']) {
            const cr = r.criteria[c];
            const melhoria = c === 'base' ? '(base)' : `+${(parseFloat(cr.precisao) - basePrecisao).toFixed(1)}pp`;
            const nome = c === 'base' ? 'BASE' : c;
            console.log(`${nome.padEnd(8)} | ${cr.precisao.padStart(7)}% | ${cr.cobertura.padStart(8)}% | ${String(cr.alerts).padStart(7)} | ${String(cr.hits).padStart(7)} | ${melhoria}`);
        }
        console.log('');
    }

    // Resumo: Melhor critério por padrão
    console.log('='.repeat(120));
    console.log('RESUMO: MELHOR CRITERIO POR PADRAO');
    console.log('='.repeat(120));
    console.log('Padrao          | Valor | Melhor Criterio | Precisao | Cobertura | Melhoria');
    console.log('----------------|-------|-----------------|----------|-----------|----------');
    
    for (const r of allResults) {
        const basePrecisao = parseFloat(r.criteria.base.precisao);
        let best = { criterio: 'base', precisao: basePrecisao, cobertura: parseFloat(r.criteria.base.cobertura) };
        
        for (const c of ['A', 'B', 'C', 'D']) {
            const p = parseFloat(r.criteria[c].precisao);
            const cob = parseFloat(r.criteria[c].cobertura);
            // Melhor = maior precisão com pelo menos alguma cobertura
            if (p > best.precisao && cob > 0) {
                best = { criterio: c, precisao: p, cobertura: cob };
            }
        }
        
        const melhoria = best.criterio === 'base' ? 'Nenhum' : `+${(best.precisao - basePrecisao).toFixed(1)}pp`;
        console.log(`${r.pattern.padEnd(15)} | ${String(r.value).padEnd(5)} | ${best.criterio.padEnd(15)} | ${best.precisao.toFixed(1).padStart(7)}% | ${best.cobertura.toFixed(1).padStart(8)}% | ${melhoria}`);
    }
}

analyzeDoubleConfirmation().catch(console.error);
