/**
 * CRITÉRIOS AVANÇADOS: Tendência, Sazonalidade, Correlação
 * 
 * 1. Tendência de Curto Prazo: média dos últimos 5 intervalos
 * 2. Sazonalidade: par/ímpar do concurso pode influenciar?
 * 3. Correlação: quando outro padrão relacionado aparece, este também tende a aparecer?
 * 
 * Execução: node src/scripts/criteriosAvancados.js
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

// Correlações conhecidas ou suspeitas
const CORRELACOES = {
    'odds-1': 'primes-0',      // Poucos ímpares → poucos primos
    'odds-5': 'primes-4',      // Muitos ímpares → muitos primos
    'mult3-0': 'odds-5',       // Nenhum mult3 → mais ímpares
    'frame-1': 'consecutive-2', // Poucos na moldura → mais consecutivos
    'zeros-2': 'sameEnding3-1', // 2 finais zero → mais finais triplos
};

const PRIMES_SET = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const MULT3_SET = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);
const FRAME_SET = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);

async function fetchDraws() {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map((d, idx) => ({
        concurso: d.concurso || idx + 1,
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

async function analyzeAdvanced() {
    console.log('Carregando dados da API...');
    const draws = await fetchDraws();
    console.log('Total de sorteios: ' + draws.length + '\n');

    const keysToAnalyze = ['odds', 'primes', 'mult3', 'frame', 'repeated', 'zeros', 'sameEnding3', 'consecutive', 'emptyCols', 'emptyQuads'];

    // Pré-calcular todos os valores
    const allValues = {};
    for (const key of keysToAnalyze) {
        allValues[key] = [];
        for (let i = 0; i < draws.length; i++) {
            const prevNumbers = i > 0 ? draws[i-1].dezenas : [];
            allValues[key].push(calculateValue(key, draws[i].dezenas, prevNumbers));
        }
    }

    console.log('=== CRITERIOS AVANCADOS ===\n');

    for (const key of keysToAnalyze) {
        const config = PATTERN_CONFIGS[key];
        if (!config || config.extra.length === 0) continue;

        for (const targetValue of config.extra) {
            const values = allValues[key];
            const patternId = key + '-' + targetValue;

            // Calcular intervalos e média
            const intervals = [];
            let lastOcc = -1;
            for (let i = 0; i < draws.length; i++) {
                if (values[i] === targetValue) {
                    if (lastOcc >= 0) intervals.push(i - lastOcc);
                    lastOcc = i;
                }
            }
            if (intervals.length < 10) continue;
            const media = intervals.reduce((a, b) => a + b, 0) / intervals.length;

            console.log('-'.repeat(100));
            console.log(config.name + ' = ' + targetValue + ' | Media: ' + media.toFixed(1));
            console.log('Criterio                | Threshold/Cond | Precisao | Cobertura | Alertas | Acertos');
            console.log('------------------------|----------------|----------|-----------|---------|--------');

            // BASE: Media 1x
            let base = testCriteria(values, targetValue, (delay) => delay > media);
            console.log('BASE (Media 1x)         | ' + media.toFixed(1).padStart(14) + ' | ' + formatResult(base));

            // TENDENCIA: Média dos últimos 5 intervalos
            let recentIntervals = [];
            let tendResult = { alerts: 0, hits: 0, raresTotal: 0, covered: 0 };
            let delay = 0;
            for (let i = 100; i < draws.length; i++) {
                const isRare = values[i] === targetValue;
                const recentAvg = recentIntervals.length >= 3 
                    ? recentIntervals.slice(-5).reduce((a,b) => a+b, 0) / Math.min(5, recentIntervals.length)
                    : media;
                const alertActive = delay > recentAvg;

                if (alertActive) {
                    tendResult.alerts++;
                    if (isRare) tendResult.hits++;
                }
                if (isRare) {
                    tendResult.raresTotal++;
                    if (alertActive) tendResult.covered++;
                    if (delay > 0) recentIntervals.push(delay);
                    delay = 0;
                } else {
                    delay++;
                }
            }
            console.log('TENDENCIA (ult 5 int)   | adaptivo       | ' + formatResult(tendResult));

            // SAZONALIDADE: Concurso par vs ímpar
            let sazPar = { alerts: 0, hits: 0, raresTotal: 0, covered: 0 };
            delay = 0;
            for (let i = 100; i < draws.length; i++) {
                const isRare = values[i] === targetValue;
                const concursoPar = draws[i].concurso % 2 === 0;
                const alertActive = delay > media && concursoPar;

                if (alertActive) {
                    sazPar.alerts++;
                    if (isRare) sazPar.hits++;
                }
                if (isRare) {
                    sazPar.raresTotal++;
                    if (alertActive) sazPar.covered++;
                    delay = 0;
                } else {
                    delay++;
                }
            }
            console.log('SAZONALIDADE (conc par) | media + par    | ' + formatResult(sazPar));

            let sazImpar = { alerts: 0, hits: 0, raresTotal: 0, covered: 0 };
            delay = 0;
            for (let i = 100; i < draws.length; i++) {
                const isRare = values[i] === targetValue;
                const concursoImpar = draws[i].concurso % 2 !== 0;
                const alertActive = delay > media && concursoImpar;

                if (alertActive) {
                    sazImpar.alerts++;
                    if (isRare) sazImpar.hits++;
                }
                if (isRare) {
                    sazImpar.raresTotal++;
                    if (alertActive) sazImpar.covered++;
                    delay = 0;
                } else {
                    delay++;
                }
            }
            console.log('SAZONALIDADE (conc imp) | media + impar  | ' + formatResult(sazImpar));

            // CORRELAÇÃO: Outro padrão relacionado apareceu recentemente?
            const corrKey = CORRELACOES[patternId];
            if (corrKey) {
                const [corrPattern, corrValue] = corrKey.split('-');
                const corrValues = allValues[corrPattern];
                const corrTargetValue = parseInt(corrValue);

                let corrResult = { alerts: 0, hits: 0, raresTotal: 0, covered: 0 };
                delay = 0;
                for (let i = 100; i < draws.length; i++) {
                    const isRare = values[i] === targetValue;
                    // Correlação: padrão relacionado apareceu nos últimos 3 sorteios?
                    let corrRecente = false;
                    for (let j = 1; j <= 3; j++) {
                        if (i - j >= 0 && corrValues[i - j] === corrTargetValue) {
                            corrRecente = true;
                            break;
                        }
                    }
                    const alertActive = delay > media && corrRecente;

                    if (alertActive) {
                        corrResult.alerts++;
                        if (isRare) corrResult.hits++;
                    }
                    if (isRare) {
                        corrResult.raresTotal++;
                        if (alertActive) corrResult.covered++;
                        delay = 0;
                    } else {
                        delay++;
                    }
                }
                console.log('CORRELACAO (' + corrKey.padEnd(11) + ') | media + corr   | ' + formatResult(corrResult));
            }

            console.log('');
        }
    }
}

function testCriteria(values, targetValue, condition) {
    let result = { alerts: 0, hits: 0, raresTotal: 0, covered: 0 };
    let delay = 0;
    for (let i = 100; i < values.length; i++) {
        const isRare = values[i] === targetValue;
        const alertActive = condition(delay);

        if (alertActive) {
            result.alerts++;
            if (isRare) result.hits++;
        }
        if (isRare) {
            result.raresTotal++;
            if (alertActive) result.covered++;
            delay = 0;
        } else {
            delay++;
        }
    }
    return result;
}

function formatResult(r) {
    const prec = r.alerts > 0 ? (r.hits / r.alerts * 100).toFixed(1) : '0.0';
    const cob = r.raresTotal > 0 ? (r.covered / r.raresTotal * 100).toFixed(1) : '0.0';
    return prec.padStart(7) + '% | ' + cob.padStart(8) + '% | ' + String(r.alerts).padStart(7) + ' | ' + String(r.hits).padStart(6);
}

analyzeAdvanced().catch(console.error);
