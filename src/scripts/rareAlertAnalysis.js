/**
 * ANÁLISE DE ALERTAS: Recomendados vs Raros
 * 
 * Objetivo: Comparar a efetividade dos alertas para valores recomendados vs raros
 * e propor um novo critério de acionamento para raros (ex: 2x a média ao invés de 1x)
 * 
 * Execução: node src/scripts/rareAlertAnalysis.js
 * 
 * CORREÇÃO: Parâmetros ajustados conforme feedback do usuário:
 * - Removidos: fibonacci extra, sameEnding extra, emptyLines extra (não têm raros)
 * - Ajustados: repeated extra = 2, consecutive extra = 2
 * - Adicionados: sameEnding3 (finais triplos), emptyQuads (quadrantes vazios)
 */

// Configurações de padrões CORRIGIDAS
const PATTERN_CONFIGS = {
    odds: { recommended: [2, 3, 4], extra: [1, 5] },           // Ímpares: raros 1 e 5
    primes: { recommended: [1, 2, 3], extra: [0, 4] },         // Primos: raros 0 e 4
    fibonacci: { recommended: [0, 1, 2], extra: [] },          // Fibonacci: SEM RAROS
    mult3: { recommended: [1, 2, 3], extra: [0, 4] },          // Múlt.3: raros 0 e 4
    frame: { recommended: [2, 3, 4], extra: [1, 5] },          // Moldura: raros 1 e 5
    repeated: { recommended: [0, 1], extra: [2] },             // Repetidos: raro 2
    zeros: { recommended: [0, 1], extra: [2] },                // Finais Zero: raro 2
    sameEnding: { recommended: [0, 1], extra: [] },            // Finais Iguais: SEM RAROS
    sameEnding3: { recommended: [0], extra: [1] },             // Finais Triplos: raro 1
    consecutive: { recommended: [0, 1], extra: [2] },          // Consecutivos: raro 2
    emptyCols: { recommended: [4, 5, 6], extra: [7] },         // Colunas Vazias: raro 7
    emptyQuads: { recommended: [0, 1], extra: [2] },           // Quadrantes Vazios: raro 2
};

const PRIMES_SET = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI_SET = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);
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
        case 'fibonacci': return numbers.filter(n => FIBONACCI_SET.has(n)).length;
        case 'mult3': return numbers.filter(n => MULT3_SET.has(n)).length;
        case 'frame': return numbers.filter(n => FRAME_SET.has(n)).length;
        case 'repeated': return numbers.filter(n => prevNumbers.includes(n)).length;
        case 'zeros': return numbers.filter(n => n % 10 === 0).length;
        case 'sameEnding': {
            const endings = {};
            numbers.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            return Object.values(endings).filter(c => c >= 2).length;
        }
        case 'sameEnding3': {
            // Finais Triplos: quantas terminações têm 3+ números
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
            // Quadrantes: 0=sup-esq, 1=sup-dir, 2=inf-esq, 3=inf-dir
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

async function analyzeAlerts() {
    console.log('Carregando dados da API...');
    const draws = await fetchDraws();
    console.log(`\n=== ANALISE DE ALERTAS: RECOMENDADOS vs RAROS ===`);
    console.log(`Total de sorteios: ${draws.length}\n`);
    console.log('='.repeat(130));

    const results = [];
    // Filtros para analisar (removidos fibonacci, sameEnding, emptyLines que não têm raros)
    const keysToAnalyze = ['odds', 'primes', 'mult3', 'frame', 'repeated', 'zeros', 'sameEnding3', 'consecutive', 'emptyCols', 'emptyQuads'];

    for (const key of keysToAnalyze) {
        const config = PATTERN_CONFIGS[key];
        if (!config) continue;

        // APENAS EXTRAS (RAROS) - sem recomendados
        const allValues = config.extra;
        
        for (const targetValue of allValues) {
            const isRecommended = config.recommended.includes(targetValue);
            const isRare = config.extra.includes(targetValue);
            
            const intervals = [];
            let lastOccurrence = -1;
            
            for (let i = 0; i < draws.length; i++) {
                const prevNumbers = i > 0 ? draws[i-1].dezenas : [];
                const val = calculateValue(key, draws[i].dezenas, prevNumbers);
                
                if (val === targetValue) {
                    if (lastOccurrence >= 0) {
                        intervals.push(i - lastOccurrence);
                    }
                    lastOccurrence = i;
                }
            }

            if (intervals.length < 5) continue;

            const totalOccurrences = intervals.length;
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            
            let alertsTriggered_1x = 0, alertsTriggered_15x = 0, alertsTriggered_2x = 0, alertsTriggered_3x = 0, alertsTriggered_4x = 0;
            let hits_1x = 0, hits_15x = 0, hits_2x = 0, hits_3x = 0, hits_4x = 0;
            let currentDelay = 0;
            
            for (let i = 100; i < draws.length; i++) {
                const prevNumbers = i > 0 ? draws[i-1].dezenas : [];
                const val = calculateValue(key, draws[i].dezenas, prevNumbers);
                
                const alertActive_1x = currentDelay > avgInterval;
                const alertActive_15x = currentDelay > avgInterval * 1.5;
                const alertActive_2x = currentDelay > avgInterval * 2;
                const alertActive_3x = currentDelay > avgInterval * 3;
                const alertActive_4x = currentDelay > avgInterval * 4;
                
                if (alertActive_1x) alertsTriggered_1x++;
                if (alertActive_15x) alertsTriggered_15x++;
                if (alertActive_2x) alertsTriggered_2x++;
                if (alertActive_3x) alertsTriggered_3x++;
                if (alertActive_4x) alertsTriggered_4x++;
                
                if (val === targetValue) {
                    if (alertActive_1x) hits_1x++;
                    if (alertActive_15x) hits_15x++;
                    if (alertActive_2x) hits_2x++;
                    if (alertActive_3x) hits_3x++;
                    if (alertActive_4x) hits_4x++;
                    currentDelay = 0;
                } else {
                    currentDelay++;
                }
            }

            const hitRate_1x = alertsTriggered_1x > 0 ? (hits_1x / alertsTriggered_1x) * 100 : 0;
            const hitRate_15x = alertsTriggered_15x > 0 ? (hits_15x / alertsTriggered_15x) * 100 : 0;
            const hitRate_2x = alertsTriggered_2x > 0 ? (hits_2x / alertsTriggered_2x) * 100 : 0;
            const hitRate_3x = alertsTriggered_3x > 0 ? (hits_3x / alertsTriggered_3x) * 100 : 0;
            const hitRate_4x = alertsTriggered_4x > 0 ? (hits_4x / alertsTriggered_4x) * 100 : 0;

            results.push({
                key, value: targetValue, isRecommended, isRare, totalOccurrences, avgInterval,
                alertsTriggered_1x, alertsTriggered_15x, alertsTriggered_2x, alertsTriggered_3x, alertsTriggered_4x,
                hits_1x, hits_15x, hits_2x, hits_3x, hits_4x, 
                hitRate_1x, hitRate_15x, hitRate_2x, hitRate_3x, hitRate_4x
            });
        }
    }

    const recommended = results.filter(r => r.isRecommended);
    const rare = results.filter(r => r.isRare);

    console.log('\n=== VALORES RECOMENDADOS (que controlamos no filtro) ===');
    console.log('-'.repeat(130));
    console.log('Filtro          | Val | Ocorr | Media | Alert 1x | Hit 1x | Taxa 1x | Alert 1.5x | Hit 1.5x | Taxa 1.5x | Alert 2x | Hit 2x | Taxa 2x');
    console.log('-'.repeat(130));
    
    for (const r of recommended.sort((a, b) => b.hitRate_1x - a.hitRate_1x)) {
        console.log(
            `${r.key.padEnd(15)} | ${String(r.value).padEnd(3)} | ${String(r.totalOccurrences).padStart(5)} | ${r.avgInterval.toFixed(1).padStart(5)} | ` +
            `${String(r.alertsTriggered_1x).padStart(8)} | ${String(r.hits_1x).padStart(6)} | ${r.hitRate_1x.toFixed(1).padStart(6)}% | ` +
            `${String(r.alertsTriggered_15x).padStart(10)} | ${String(r.hits_15x).padStart(8)} | ${r.hitRate_15x.toFixed(1).padStart(8)}% | ` +
            `${String(r.alertsTriggered_2x).padStart(8)} | ${String(r.hits_2x).padStart(6)} | ${r.hitRate_2x.toFixed(1).padStart(6)}%`
        );
    }

    console.log('\n=== VALORES RAROS (extras - os que ficam muito tempo ativos) ===');
    console.log('-'.repeat(130));
    console.log('Filtro          | Val | Ocorr | Media | Alert 1x | Hit 1x | Taxa 1x | Alert 1.5x | Hit 1.5x | Taxa 1.5x | Alert 2x | Hit 2x | Taxa 2x');
    console.log('-'.repeat(130));
    
    for (const r of rare.sort((a, b) => b.hitRate_1x - a.hitRate_1x)) {
        console.log(
            `${r.key.padEnd(15)} | ${String(r.value).padEnd(3)} | ${String(r.totalOccurrences).padStart(5)} | ${r.avgInterval.toFixed(1).padStart(5)} | ` +
            `${String(r.alertsTriggered_1x).padStart(8)} | ${String(r.hits_1x).padStart(6)} | ${r.hitRate_1x.toFixed(1).padStart(6)}% | ` +
            `${String(r.alertsTriggered_15x).padStart(10)} | ${String(r.hits_15x).padStart(8)} | ${r.hitRate_15x.toFixed(1).padStart(8)}% | ` +
            `${String(r.alertsTriggered_2x).padStart(8)} | ${String(r.hits_2x).padStart(6)} | ${r.hitRate_2x.toFixed(1).padStart(6)}%`
        );
    }

    // Resumo
    const rareAvg1x = rare.length > 0 ? rare.reduce((a, b) => a + b.hitRate_1x, 0) / rare.length : 0;
    const rareAvg15x = rare.length > 0 ? rare.reduce((a, b) => a + b.hitRate_15x, 0) / rare.length : 0;
    const rareAvg2x = rare.length > 0 ? rare.reduce((a, b) => a + b.hitRate_2x, 0) / rare.length : 0;
    const rareAvg3x = rare.length > 0 ? rare.reduce((a, b) => a + b.hitRate_3x, 0) / rare.length : 0;
    const rareAvg4x = rare.length > 0 ? rare.reduce((a, b) => a + b.hitRate_4x, 0) / rare.length : 0;

    const rareTotalAlerts1x = rare.reduce((a, b) => a + b.alertsTriggered_1x, 0);
    const rareTotalAlerts15x = rare.reduce((a, b) => a + b.alertsTriggered_15x, 0);
    const rareTotalAlerts2x = rare.reduce((a, b) => a + b.alertsTriggered_2x, 0);
    const rareTotalAlerts3x = rare.reduce((a, b) => a + b.alertsTriggered_3x, 0);
    const rareTotalAlerts4x = rare.reduce((a, b) => a + b.alertsTriggered_4x, 0);

    console.log('\n' + '='.repeat(100));
    console.log('=== RESUMO ESTATISTICO - APENAS RAROS (EXTRAS) ===');
    console.log('='.repeat(100));
    console.log(`
RAROS (extras - valores que queremos recuperar via alerta):

  Threshold   | Taxa Media | Reducao Alertas | Observacao
  ------------|------------|-----------------|------------------
  1x media    | ${rareAvg1x.toFixed(1).padStart(8)}%  | (baseline)      | Threshold atual
  1.5x media  | ${rareAvg15x.toFixed(1).padStart(8)}%  | -${rareTotalAlerts1x > 0 ? ((1 - rareTotalAlerts15x/rareTotalAlerts1x) * 100).toFixed(0).padStart(2) : ' 0'}%            |
  2x media    | ${rareAvg2x.toFixed(1).padStart(8)}%  | -${rareTotalAlerts1x > 0 ? ((1 - rareTotalAlerts2x/rareTotalAlerts1x) * 100).toFixed(0).padStart(2) : ' 0'}%            | Proposta usuario
  3x media    | ${rareAvg3x.toFixed(1).padStart(8)}%  | -${rareTotalAlerts1x > 0 ? ((1 - rareTotalAlerts3x/rareTotalAlerts1x) * 100).toFixed(0).padStart(2) : ' 0'}%            | 
  4x media    | ${rareAvg4x.toFixed(1).padStart(8)}%  | -${rareTotalAlerts1x > 0 ? ((1 - rareTotalAlerts4x/rareTotalAlerts1x) * 100).toFixed(0).padStart(2) : ' 0'}%            |
`);

    // Análise - encontrar melhor threshold
    const thresholds = [
        { name: '1x', rate: rareAvg1x },
        { name: '1.5x', rate: rareAvg15x },
        { name: '2x', rate: rareAvg2x },
        { name: '3x', rate: rareAvg3x },
        { name: '4x', rate: rareAvg4x },
    ];
    
    const best = thresholds.reduce((a, b) => b.rate > a.rate ? b : a);
    const improvementBest = best.rate - rareAvg1x;
    
    console.log('=== ANALISE E RECOMENDACAO ===');
    console.log('-'.repeat(80));
    
    if (improvementBest > 5) {
        console.log(`   PARA RAROS: Usar threshold de ${best.name} a media MELHORA a taxa de acerto`);
        console.log(`   Melhoria: +${improvementBest.toFixed(1)} pontos percentuais`);
    } else if (improvementBest > 2) {
        console.log(`   PARA RAROS: Usar threshold de ${best.name} a media tem leve melhoria`);
        console.log(`   Melhoria: +${improvementBest.toFixed(1)} pontos percentuais`);
    } else {
        console.log('   PARA RAROS: Mudar o threshold nao melhora significativamente');
        console.log('   ALTERNATIVA: Considerar sistema de confirmacao dupla para raros');
    }
    
    console.log(`\n   MELHOR THRESHOLD ENCONTRADO: ${best.name} media (taxa ${best.rate.toFixed(1)}%)`);
}

analyzeAlerts().catch(console.error);
