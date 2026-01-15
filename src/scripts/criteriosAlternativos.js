/**
 * ANÁLISE COM CRITÉRIOS ALTERNATIVOS
 * 
 * Critérios testados:
 * 1. Média (atual)
 * 2. Mediana (mais robusta a outliers)
 * 3. Média + 1 Desvio Padrão
 * 4. Média + 2 Desvio Padrão
 * 5. Tendência de Curto Prazo (últimos 5 intervalos)
 * 
 * Execução: node src/scripts/criteriosAlternativos.js
 */

const PATTERN_CONFIGS = {
    odds: { name: 'Impares', extra: [1, 5] },
    primes: { name: 'Primos', extra: [0, 4] },
    mult3: { name: 'Mult3', extra: [0, 4] },
    frame: { name: 'Moldura', extra: [1, 5] },
    repeated: { name: 'Repetidos', extra: [2] },
    zeros: { name: 'FinaisZero', extra: [2] },
    sameEnding3: { name: 'FinaisTriplos', extra: [1] },
    consecutive: { name: 'Consecutivos', extra: [2] },
    emptyCols: { name: 'ColVazias', extra: [7] },
    emptyQuads: { name: 'QuadVazios', extra: [2] },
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

// Calcular estatísticas
function calcStats(intervals) {
    const sorted = [...intervals].sort((a, b) => a - b);
    const n = sorted.length;
    
    // Média
    const media = intervals.reduce((a, b) => a + b, 0) / n;
    
    // Mediana
    const mediana = n % 2 === 0 
        ? (sorted[n/2 - 1] + sorted[n/2]) / 2 
        : sorted[Math.floor(n/2)];
    
    // Desvio Padrão
    const variance = intervals.reduce((a, b) => a + Math.pow(b - media, 2), 0) / n;
    const stdDev = Math.sqrt(variance);
    
    return { media, mediana, stdDev };
}

async function analyzeAlternativeCriteria() {
    console.log('Carregando dados da API...');
    const draws = await fetchDraws();
    console.log(`\n=== CRITERIOS ALTERNATIVOS PARA ALERTAS ===`);
    console.log(`Total de sorteios: ${draws.length}\n`);

    const keysToAnalyze = ['odds', 'primes', 'mult3', 'frame', 'repeated', 'zeros', 'sameEnding3', 'consecutive', 'emptyCols', 'emptyQuads'];

    for (const key of keysToAnalyze) {
        const config = PATTERN_CONFIGS[key];
        if (!config || config.extra.length === 0) continue;

        for (const targetValue of config.extra) {
            // Calcular valores e intervalos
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

            if (intervals.length < 20) continue;
            
            const stats = calcStats(intervals);
            const maxInterval = Math.max(...intervals);

            console.log('='.repeat(100));
            console.log(`${config.name} = ${targetValue}`);
            console.log(`  Media: ${stats.media.toFixed(1)} | Mediana: ${stats.mediana.toFixed(1)} | DesvPad: ${stats.stdDev.toFixed(1)} | Max: ${maxInterval}`);
            console.log('-'.repeat(100));
            console.log('Criterio                  | Threshold | Precisao | Cobertura | Alertas | Acertos');
            console.log('--------------------------|-----------|----------|-----------|---------|--------');

            // Testar cada critério
            const criterios = [
                { nome: 'Media 1x', threshold: stats.media },
                { nome: 'Media 1.5x', threshold: stats.media * 1.5 },
                { nome: 'Media 2x', threshold: stats.media * 2 },
                { nome: 'Mediana 1x', threshold: stats.mediana },
                { nome: 'Mediana 1.5x', threshold: stats.mediana * 1.5 },
                { nome: 'Mediana 2x', threshold: stats.mediana * 2 },
                { nome: 'Media + 1 DesvPad', threshold: stats.media + stats.stdDev },
                { nome: 'Media + 2 DesvPad', threshold: stats.media + stats.stdDev * 2 },
            ];

            for (const criterio of criterios) {
                let alertsTotal = 0;
                let hitsWithAlert = 0;
                let raresTotal = 0;
                let raresCovered = 0;
                let currentDelay = 0;

                for (let i = 100; i < draws.length; i++) {
                    const isRare = values[i] === targetValue;
                    const alertActive = currentDelay > criterio.threshold;

                    if (alertActive) {
                        alertsTotal++;
                        if (isRare) hitsWithAlert++;
                    }

                    if (isRare) {
                        raresTotal++;
                        if (alertActive) raresCovered++;
                        currentDelay = 0;
                    } else {
                        currentDelay++;
                    }
                }

                const precisao = alertsTotal > 0 ? (hitsWithAlert / alertsTotal * 100) : 0;
                const cobertura = raresTotal > 0 ? (raresCovered / raresTotal * 100) : 0;

                console.log(
                    `${criterio.nome.padEnd(25)} | ${criterio.threshold.toFixed(1).padStart(9)} | ${precisao.toFixed(1).padStart(7)}% | ${cobertura.toFixed(1).padStart(8)}% | ${String(alertsTotal).padStart(7)} | ${String(hitsWithAlert).padStart(7)}`
                );
            }

            // Adicionar critério de Tendência de Curto Prazo
            console.log('-'.repeat(100));
            console.log('TENDENCIA DE CURTO PRAZO (ultimos 5 intervalos mais recentes vs media geral)');
            
            // Calcular tendência: média dos últimos 5 intervalos
            let alertsTotal = 0, hitsWithAlert = 0, raresTotal = 0, raresCovered = 0;
            let recentIntervals = [];
            let currentDelay = 0;

            for (let i = 100; i < draws.length; i++) {
                const isRare = values[i] === targetValue;
                
                // Tendência: alerta se atraso atual > média recente (mais adaptativo)
                const recentAvg = recentIntervals.length >= 3 
                    ? recentIntervals.slice(-5).reduce((a,b) => a+b, 0) / Math.min(5, recentIntervals.length)
                    : stats.media;
                const alertActive = currentDelay > recentAvg;

                if (alertActive) {
                    alertsTotal++;
                    if (isRare) hitsWithAlert++;
                }

                if (isRare) {
                    raresTotal++;
                    if (alertActive) raresCovered++;
                    if (currentDelay > 0) recentIntervals.push(currentDelay);
                    currentDelay = 0;
                } else {
                    currentDelay++;
                }
            }

            const precisaoTend = alertsTotal > 0 ? (hitsWithAlert / alertsTotal * 100) : 0;
            const coberturaTend = raresTotal > 0 ? (raresCovered / raresTotal * 100) : 0;
            console.log(`Tendencia (media recente) | adaptivo  | ${precisaoTend.toFixed(1).padStart(7)}% | ${coberturaTend.toFixed(1).padStart(8)}% | ${String(alertsTotal).padStart(7)} | ${String(hitsWithAlert).padStart(7)}`);
            
            console.log('');
        }
    }
}

analyzeAlternativeCriteria().catch(console.error);
