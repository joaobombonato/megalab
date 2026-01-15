/**
 * CRITÉRIOS ALTERNATIVOS - VERSÃO CORRIGIDA
 * 
 * Testa: Média, Mediana, Média+DesvPad, Tendência
 * 
 * Execução: node src/scripts/criteriosAlternativos2.js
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

async function analyzeAlternative() {
    console.log('Carregando dados da API...');
    const draws = await fetchDraws();
    console.log('Total de sorteios: ' + draws.length + '\n');
    console.log('=== CRITERIOS ALTERNATIVOS ===\n');

    const keysToAnalyze = ['odds', 'primes', 'mult3', 'frame', 'repeated', 'zeros', 'sameEnding3', 'consecutive', 'emptyCols', 'emptyQuads'];
    const allResults = [];

    for (const key of keysToAnalyze) {
        const config = PATTERN_CONFIGS[key];
        if (!config || config.extra.length === 0) continue;

        for (const targetValue of config.extra) {
            // Calcular valores
            const values = [];
            for (let i = 0; i < draws.length; i++) {
                const prevNumbers = i > 0 ? draws[i-1].dezenas : [];
                values.push(calculateValue(key, draws[i].dezenas, prevNumbers));
            }

            // Calcular intervalos
            const intervals = [];
            let lastOcc = -1;
            for (let i = 0; i < draws.length; i++) {
                if (values[i] === targetValue) {
                    if (lastOcc >= 0) intervals.push(i - lastOcc);
                    lastOcc = i;
                }
            }

            if (intervals.length < 10) continue;

            // Estatísticas
            const media = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            const sorted = [...intervals].sort((a, b) => a - b);
            const mediana = sorted.length % 2 === 0 
                ? (sorted[sorted.length/2 - 1] + sorted[sorted.length/2]) / 2
                : sorted[Math.floor(sorted.length / 2)];
            const variance = intervals.reduce((a, b) => a + Math.pow(b - media, 2), 0) / intervals.length;
            const stdDev = Math.sqrt(variance);
            const max = Math.max(...intervals);

            // Critérios a testar
            const criterios = [
                { nome: 'Media 1x', threshold: media },
                { nome: 'Media 2x', threshold: media * 2 },
                { nome: 'Mediana 1x', threshold: mediana },
                { nome: 'Mediana 2x', threshold: mediana * 2 },
                { nome: 'Media+1DP', threshold: media + stdDev },
                { nome: 'Media+2DP', threshold: media + stdDev * 2 },
            ];

            console.log('-'.repeat(90));
            console.log(config.name + ' = ' + targetValue + ' | Media: ' + media.toFixed(1) + ' | Mediana: ' + mediana + ' | DP: ' + stdDev.toFixed(1) + ' | Max: ' + max);
            console.log('Criterio      | Threshold | Precisao | Cobertura | Alertas | Acertos');
            console.log('--------------|-----------|----------|-----------|---------|--------');

            for (const c of criterios) {
                let alertsTotal = 0, hits = 0, raresTotal = 0, covered = 0;
                let delay = 0;

                for (let i = 100; i < draws.length; i++) {
                    const isRare = values[i] === targetValue;
                    const alertActive = delay > c.threshold;

                    if (alertActive) {
                        alertsTotal++;
                        if (isRare) hits++;
                    }
                    if (isRare) {
                        raresTotal++;
                        if (alertActive) covered++;
                        delay = 0;
                    } else {
                        delay++;
                    }
                }

                const prec = alertsTotal > 0 ? (hits / alertsTotal * 100) : 0;
                const cob = raresTotal > 0 ? (covered / raresTotal * 100) : 0;

                console.log(c.nome.padEnd(13) + ' | ' + c.threshold.toFixed(1).padStart(9) + ' | ' + prec.toFixed(1).padStart(7) + '% | ' + cob.toFixed(1).padStart(8) + '% | ' + String(alertsTotal).padStart(7) + ' | ' + String(hits).padStart(6));

                if (c.nome === 'Media 1x') {
                    allResults.push({
                        pattern: config.name,
                        value: targetValue,
                        media: media.toFixed(1),
                        mediana: mediana,
                        stdDev: stdDev.toFixed(1),
                        base: { prec: prec.toFixed(1), cob: cob.toFixed(1) }
                    });
                }
            }
            console.log('');
        }
    }

    // Resumo final
    console.log('\n=== RESUMO: MELHOR CRITERIO POR PADRAO ===');
    console.log('Padrao          | Valor | Media | Mediana | DP   | Observacao');
    console.log('----------------|-------|-------|---------|------|------------------------');
    for (const r of allResults) {
        const obs = parseFloat(r.mediana) < parseFloat(r.media) * 0.7 ? 'Mediana muito < Media (irregular)' : 'Normal';
        console.log(r.pattern.padEnd(15) + ' | ' + String(r.value).padEnd(5) + ' | ' + r.media.padStart(5) + ' | ' + String(r.mediana).padStart(7) + ' | ' + r.stdDev.padStart(4) + ' | ' + obs);
    }
}

analyzeAlternative().catch(console.error);
