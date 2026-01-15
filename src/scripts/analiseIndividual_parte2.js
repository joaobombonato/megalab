/**
 * ANÁLISE INDIVIDUAL - PARTE 2: MULT3 E MOLDURA
 * 
 * Execução: node src/scripts/analiseIndividual_parte2.js
 */

const MULT3_SET = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);
const FRAME_SET = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);

async function fetchDraws() {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map(d => ({ dezenas: d.dezenas.map(Number).sort((a, b) => a - b) }));
}

function calcMult3(numbers) { return numbers.filter(n => MULT3_SET.has(n)).length; }
function calcFrame(numbers) { return numbers.filter(n => FRAME_SET.has(n)).length; }

function calcStats(intervals) {
    const sorted = [...intervals].sort((a, b) => a - b);
    const media = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const mediana = sorted.length % 2 === 0 
        ? (sorted[sorted.length/2 - 1] + sorted[sorted.length/2]) / 2
        : sorted[Math.floor(sorted.length / 2)];
    return { media, mediana };
}

function testCriteria(values, targetValue, relatedValues, relatedTarget) {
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
    
    const criterios = [
        { nome: 'Media 1x', test: (d) => d > media },
        { nome: 'Mediana 1x', test: (d) => d > mediana },
        { nome: 'Vizinho', test: (d, i) => {
            if (d <= media) return false;
            const neighbors = [targetValue - 1, targetValue + 1].filter(v => v >= 0 && v <= 6);
            for (let j = 1; j <= 3; j++) if (i - j >= 0 && neighbors.includes(values[i - j])) return true;
            return false;
        }},
        { nome: 'Correlacao', test: (d, i) => {
            if (d <= media || !relatedValues) return false;
            for (let j = 1; j <= 3; j++) if (i - j >= 0 && relatedValues[i - j] === relatedTarget) return true;
            return false;
        }},
        { nome: 'Mediana+Vizinho', test: (d, i) => {
            if (d <= mediana) return false;
            const neighbors = [targetValue - 1, targetValue + 1].filter(v => v >= 0 && v <= 6);
            for (let j = 1; j <= 3; j++) if (i - j >= 0 && neighbors.includes(values[i - j])) return true;
            return false;
        }},
        { nome: 'Mediana+Correl', test: (d, i) => {
            if (d <= mediana || !relatedValues) return false;
            for (let j = 1; j <= 3; j++) if (i - j >= 0 && relatedValues[i - j] === relatedTarget) return true;
            return false;
        }},
    ];

    const results = {};
    for (const c of criterios) {
        let alerts = 0, hits = 0, raresTotal = 0, covered = 0, delay = 0;
        for (let i = 100; i < values.length; i++) {
            const isRare = values[i] === targetValue;
            const alertActive = c.test(delay, i);
            if (alertActive) { alerts++; if (isRare) hits++; }
            if (isRare) { raresTotal++; if (alertActive) covered++; delay = 0; } else { delay++; }
        }
        results[c.nome] = { prec: alerts > 0 ? (hits/alerts*100) : 0, cob: raresTotal > 0 ? (covered/raresTotal*100) : 0, alerts, hits };
    }
    return { media, mediana, results };
}

async function analyze() {
    console.log('Carregando dados da API...');
    const draws = await fetchDraws();
    console.log('Total: ' + draws.length + '\n');

    const mult3Values = draws.map(d => calcMult3(d.dezenas));
    const frameValues = draws.map(d => calcFrame(d.dezenas));

    console.log('='.repeat(90));
    console.log('PARTE 2: MULT3 E MOLDURA');
    console.log('='.repeat(90));

    const patterns = [
        { nome: 'Mult3 0', data: testCriteria(mult3Values, 0, frameValues, 1) },
        { nome: 'Mult3 4', data: testCriteria(mult3Values, 4, frameValues, 5) },
        { nome: 'Moldura 1', data: testCriteria(frameValues, 1, mult3Values, 0) },
        { nome: 'Moldura 5', data: testCriteria(frameValues, 5, mult3Values, 4) },
    ];

    for (const p of patterns) {
        if (!p.data) continue;
        console.log('\n--- ' + p.nome + ' ---');
        console.log('Media: ' + p.data.media.toFixed(1) + ' | Mediana: ' + p.data.mediana);
        console.log('Criterio          | Precisao | Cobertura | Alertas | Acertos | Alertas/Acerto');
        console.log('------------------|----------|-----------|---------|---------|---------------');
        for (const [nome, r] of Object.entries(p.data.results)) {
            const ratio = r.hits > 0 ? (r.alerts / r.hits).toFixed(1) : '-';
            console.log(nome.padEnd(17) + ' | ' + r.prec.toFixed(1).padStart(7) + '% | ' + r.cob.toFixed(1).padStart(8) + '% | ' + String(r.alerts).padStart(7) + ' | ' + String(r.hits).padStart(7) + ' | ' + String(ratio).padStart(14));
        }
    }

    console.log('\n' + '='.repeat(90));
    console.log('RESUMO - MELHOR CRITERIO (menor alertas/acerto com cob >= 10%)');
    console.log('='.repeat(90));
    console.log('Padrao      | Melhor Criterio   | Precisao | Cobertura | Alertas | Acertos | Alerta/Acerto');
    console.log('------------|-------------------|----------|-----------|---------|---------|---------------');
    
    for (const p of patterns) {
        if (!p.data) continue;
        let best = null;
        let bestRatio = Infinity;
        for (const [nome, r] of Object.entries(p.data.results)) {
            if (r.hits > 0 && r.cob >= 10) {
                const ratio = r.alerts / r.hits;
                if (ratio < bestRatio) { bestRatio = ratio; best = { nome, ...r }; }
            }
        }
        if (!best) {
            // Se nenhum tem cob >= 10%, pegar o de melhor precisão
            for (const [nome, r] of Object.entries(p.data.results)) {
                if (!best || r.prec > best.prec) best = { nome, ...r };
            }
            bestRatio = best.hits > 0 ? best.alerts / best.hits : 999;
        }
        console.log(p.nome.padEnd(11) + ' | ' + best.nome.padEnd(17) + ' | ' + best.prec.toFixed(1).padStart(7) + '% | ' + best.cob.toFixed(1).padStart(8) + '% | ' + String(best.alerts).padStart(7) + ' | ' + String(best.hits).padStart(7) + ' | ' + bestRatio.toFixed(1).padStart(14));
    }
}

analyze().catch(console.error);
