/**
 * ANÁLISE INDIVIDUAL - PARTE 1: ÍMPARES E PRIMOS
 * 
 * Testa combinações de critérios para cada valor raro:
 * - Base (Média 1x)
 * - Mediana 1x
 * - Correlação
 * - Vizinho
 * - Combinações
 * 
 * Execução: node src/scripts/analiseIndividual_parte1.js
 */

const PRIMES_SET = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);

async function fetchDraws() {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map(d => ({
        dezenas: d.dezenas.map(Number).sort((a, b) => a - b)
    }));
}

function calcOdds(numbers) {
    return numbers.filter(n => n % 2 !== 0).length;
}

function calcPrimes(numbers) {
    return numbers.filter(n => PRIMES_SET.has(n)).length;
}

function calcStats(intervals) {
    const sorted = [...intervals].sort((a, b) => a - b);
    const media = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const mediana = sorted.length % 2 === 0 
        ? (sorted[sorted.length/2 - 1] + sorted[sorted.length/2]) / 2
        : sorted[Math.floor(sorted.length / 2)];
    return { media, mediana };
}

function testCriteria(values, targetValue, relatedValues, relatedTarget, draws) {
    // Calcular intervalos
    const intervals = [];
    let lastOcc = -1;
    for (let i = 0; i < values.length; i++) {
        if (values[i] === targetValue) {
            if (lastOcc >= 0) intervals.push(i - lastOcc);
            lastOcc = i;
        }
    }
    
    if (intervals.length < 10) return null;
    
    const { media, mediana } = calcStats(intervals);
    
    const results = {};
    
    // Critérios a testar
    const criterios = [
        { nome: 'Media 1x', test: (delay, i) => delay > media },
        { nome: 'Mediana 1x', test: (delay, i) => delay > mediana },
        { nome: 'Vizinho', test: (delay, i) => {
            if (delay <= media) return false;
            const neighbors = [targetValue - 1, targetValue + 1].filter(v => v >= 0 && v <= 6);
            for (let j = 1; j <= 3; j++) {
                if (i - j >= 0 && neighbors.includes(values[i - j])) return true;
            }
            return false;
        }},
        { nome: 'Correlacao', test: (delay, i) => {
            if (delay <= media || !relatedValues) return false;
            for (let j = 1; j <= 3; j++) {
                if (i - j >= 0 && relatedValues[i - j] === relatedTarget) return true;
            }
            return false;
        }},
        { nome: 'Media+Vizinho', test: (delay, i) => {
            if (delay <= media) return false;
            const neighbors = [targetValue - 1, targetValue + 1].filter(v => v >= 0 && v <= 6);
            for (let j = 1; j <= 3; j++) {
                if (i - j >= 0 && neighbors.includes(values[i - j])) return true;
            }
            return false;
        }},
        { nome: 'Media+Correl', test: (delay, i) => {
            if (delay <= media || !relatedValues) return false;
            for (let j = 1; j <= 3; j++) {
                if (i - j >= 0 && relatedValues[i - j] === relatedTarget) return true;
            }
            return false;
        }},
        { nome: 'Mediana+Vizinho', test: (delay, i) => {
            if (delay <= mediana) return false;
            const neighbors = [targetValue - 1, targetValue + 1].filter(v => v >= 0 && v <= 6);
            for (let j = 1; j <= 3; j++) {
                if (i - j >= 0 && neighbors.includes(values[i - j])) return true;
            }
            return false;
        }},
        { nome: 'Mediana+Correl', test: (delay, i) => {
            if (delay <= mediana || !relatedValues) return false;
            for (let j = 1; j <= 3; j++) {
                if (i - j >= 0 && relatedValues[i - j] === relatedTarget) return true;
            }
            return false;
        }},
    ];

    for (const c of criterios) {
        let alerts = 0, hits = 0, raresTotal = 0, covered = 0;
        let delay = 0;

        for (let i = 100; i < values.length; i++) {
            const isRare = values[i] === targetValue;
            const alertActive = c.test(delay, i);

            if (alertActive) {
                alerts++;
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

        const prec = alerts > 0 ? (hits / alerts * 100) : 0;
        const cob = raresTotal > 0 ? (covered / raresTotal * 100) : 0;
        results[c.nome] = { prec, cob, alerts, hits, raresTotal };
    }

    return { media, mediana, results };
}

async function analyzeImparesAndPrimos() {
    console.log('Carregando dados da API...');
    const draws = await fetchDraws();
    console.log('Total de sorteios: ' + draws.length + '\n');

    // Calcular todos os valores
    const oddsValues = draws.map(d => calcOdds(d.dezenas));
    const primesValues = draws.map(d => calcPrimes(d.dezenas));

    console.log('='.repeat(100));
    console.log('PARTE 1: ÍMPARES E PRIMOS');
    console.log('='.repeat(100));

    // ÍMPARES 1
    console.log('\n--- IMPARES = 1 ---');
    const imp1 = testCriteria(oddsValues, 1, primesValues, 0, draws);
    if (imp1) {
        console.log('Media: ' + imp1.media.toFixed(1) + ' | Mediana: ' + imp1.mediana);
        console.log('Criterio          | Precisao | Cobertura | Alertas | Acertos');
        console.log('------------------|----------|-----------|---------|--------');
        for (const [nome, r] of Object.entries(imp1.results)) {
            console.log(nome.padEnd(17) + ' | ' + r.prec.toFixed(1).padStart(7) + '% | ' + r.cob.toFixed(1).padStart(8) + '% | ' + String(r.alerts).padStart(7) + ' | ' + String(r.hits).padStart(6));
        }
    }

    // ÍMPARES 5
    console.log('\n--- IMPARES = 5 ---');
    const imp5 = testCriteria(oddsValues, 5, primesValues, 4, draws);
    if (imp5) {
        console.log('Media: ' + imp5.media.toFixed(1) + ' | Mediana: ' + imp5.mediana);
        console.log('Criterio          | Precisao | Cobertura | Alertas | Acertos');
        console.log('------------------|----------|-----------|---------|--------');
        for (const [nome, r] of Object.entries(imp5.results)) {
            console.log(nome.padEnd(17) + ' | ' + r.prec.toFixed(1).padStart(7) + '% | ' + r.cob.toFixed(1).padStart(8) + '% | ' + String(r.alerts).padStart(7) + ' | ' + String(r.hits).padStart(6));
        }
    }

    // PRIMOS 0
    console.log('\n--- PRIMOS = 0 ---');
    const prim0 = testCriteria(primesValues, 0, oddsValues, 1, draws);
    if (prim0) {
        console.log('Media: ' + prim0.media.toFixed(1) + ' | Mediana: ' + prim0.mediana);
        console.log('Criterio          | Precisao | Cobertura | Alertas | Acertos');
        console.log('------------------|----------|-----------|---------|--------');
        for (const [nome, r] of Object.entries(prim0.results)) {
            console.log(nome.padEnd(17) + ' | ' + r.prec.toFixed(1).padStart(7) + '% | ' + r.cob.toFixed(1).padStart(8) + '% | ' + String(r.alerts).padStart(7) + ' | ' + String(r.hits).padStart(6));
        }
    }

    // PRIMOS 4
    console.log('\n--- PRIMOS = 4 ---');
    const prim4 = testCriteria(primesValues, 4, oddsValues, 5, draws);
    if (prim4) {
        console.log('Media: ' + prim4.media.toFixed(1) + ' | Mediana: ' + prim4.mediana);
        console.log('Criterio          | Precisao | Cobertura | Alertas | Acertos');
        console.log('------------------|----------|-----------|---------|--------');
        for (const [nome, r] of Object.entries(prim4.results)) {
            console.log(nome.padEnd(17) + ' | ' + r.prec.toFixed(1).padStart(7) + '% | ' + r.cob.toFixed(1).padStart(8) + '% | ' + String(r.alerts).padStart(7) + ' | ' + String(r.hits).padStart(6));
        }
    }

    // Resumo
    console.log('\n' + '='.repeat(100));
    console.log('RESUMO - MELHOR CRITERIO PARA CADA PADRAO');
    console.log('='.repeat(100));
    
    const patterns = [
        { nome: 'Impares 1', data: imp1 },
        { nome: 'Impares 5', data: imp5 },
        { nome: 'Primos 0', data: prim0 },
        { nome: 'Primos 4', data: prim4 },
    ];

    console.log('Padrao      | Melhor Criterio   | Precisao | Cobertura | vs Base Prec | vs Base Cob');
    console.log('------------|-------------------|----------|-----------|--------------|------------');
    
    for (const p of patterns) {
        if (!p.data) continue;
        const base = p.data.results['Media 1x'];
        let best = { nome: 'Media 1x', ...base };
        
        for (const [nome, r] of Object.entries(p.data.results)) {
            // Melhor = maior precisão com cobertura >= 5%
            if (r.prec > best.prec && r.cob >= 5) {
                best = { nome, ...r };
            }
        }
        
        const diffPrec = (best.prec - base.prec).toFixed(1);
        const diffCob = (best.cob - base.cob).toFixed(1);
        console.log(p.nome.padEnd(11) + ' | ' + best.nome.padEnd(17) + ' | ' + best.prec.toFixed(1).padStart(7) + '% | ' + best.cob.toFixed(1).padStart(8) + '% | ' + (diffPrec >= 0 ? '+' : '') + diffPrec + 'pp'.padStart(9) + ' | ' + (diffCob >= 0 ? '+' : '') + diffCob + 'pp');
    }
}

analyzeImparesAndPrimos().catch(console.error);
