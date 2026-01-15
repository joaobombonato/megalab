/**
 * ANÁLISE DE THRESHOLD INDIVIDUAL POR PADRÃO
 * 
 * Objetivo: Testar cada threshold (1x, 1.5x, 2x, 3x, 4x) para cada padrão individualmente
 * Mostrar precisão e cobertura para cada combinação
 * 
 * Execução: node src/scripts/thresholdPorPadrao.js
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

async function analyzeThresholds() {
    console.log('Carregando dados da API...');
    const draws = await fetchDraws();
    console.log(`\n=== THRESHOLD INDIVIDUAL POR PADRAO ===`);
    console.log(`Total de sorteios: ${draws.length}\n`);

    const thresholds = [1, 1.5, 2, 3, 4];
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

            if (intervals.length < 10) continue;
            
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            const maxInterval = Math.max(...intervals);
            const minInterval = Math.min(...intervals);
            const totalOcorrencias = intervals.length;
            const pctTotal = (totalOcorrencias / draws.length * 100).toFixed(1);

            console.log('='.repeat(90));
            console.log(`${config.name} = ${targetValue}`);
            console.log(`  Ocorrencias: ${totalOcorrencias} (${pctTotal}%) | Media: ${avgInterval.toFixed(1)} | Min: ${minInterval} | Max: ${maxInterval}`);
            console.log('-'.repeat(90));
            console.log('Threshold | Precisao | Cobertura | Alertas Ativos | Acertos | Raros Total');
            console.log('----------|----------|-----------|----------------|---------|------------');

            for (const mult of thresholds) {
                let alertsTotal = 0;
                let hitsWithAlert = 0;
                let raresTotal = 0;
                let raresCovered = 0;
                let currentDelay = 0;

                for (let i = 100; i < draws.length; i++) {
                    const isRare = values[i] === targetValue;
                    const alertActive = currentDelay > avgInterval * mult;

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
                    `${mult}x media  | ${precisao.toFixed(1).padStart(7)}% | ${cobertura.toFixed(1).padStart(8)}% | ${String(alertsTotal).padStart(14)} | ${String(hitsWithAlert).padStart(7)} | ${String(raresTotal).padStart(11)}`
                );
            }
            console.log('');
        }
    }
}

analyzeThresholds().catch(console.error);
