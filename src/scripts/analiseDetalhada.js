/**
 * ANÁLISE DETALHADA - FORMATO COMPLETO
 * Criterio | Precisao | Cobertura | Alertas | Acertos | Alertas/Acerto
 */

const PRIMES_SET = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const MULT3_SET = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);
const FRAME_SET = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);

async function fetchDraws() {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map(d => ({ dezenas: d.dezenas.map(Number).sort((a, b) => a - b) }));
}

const calcFns = {
    odds: (n) => n.filter(x => x % 2 !== 0).length,
    primes: (n) => n.filter(x => PRIMES_SET.has(x)).length,
    mult3: (n) => n.filter(x => MULT3_SET.has(x)).length,
    frame: (n) => n.filter(x => FRAME_SET.has(x)).length,
    zeros: (n) => n.filter(x => x % 10 === 0).length,
    sameEnding3: (n) => { const e = {}; n.forEach(x => { const t = x % 10; e[t] = (e[t] || 0) + 1; }); return Object.values(e).filter(c => c >= 3).length; },
    consecutive: (n) => { let c = 0; for (let i = 1; i < n.length; i++) if (n[i] - n[i-1] === 1) c++; return c; },
    emptyCols: (n) => 10 - new Set(n.map(x => x % 10)).size,
    emptyQuads: (n) => { const gq = (x) => { const r = Math.floor((x-1)/10), c = (x-1) % 10; if (r < 3 && c < 5) return 0; if (r < 3) return 1; if (c < 5) return 2; return 3; }; return 4 - new Set(n.map(x => gq(x))).size; },
    repeated: (n, prev) => n.filter(x => prev.includes(x)).length,
};

function analyze(values, targetValue) {
    const intervals = [];
    let lastOcc = -1;
    for (let i = 0; i < values.length; i++) {
        if (values[i] === targetValue) {
            if (lastOcc >= 0) intervals.push(i - lastOcc);
            lastOcc = i;
        }
    }
    if (intervals.length < 10) return null;
    
    const media = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const sorted = [...intervals].sort((a, b) => a - b);
    const mediana = sorted.length % 2 === 0 ? (sorted[sorted.length/2 - 1] + sorted[sorted.length/2]) / 2 : sorted[Math.floor(sorted.length / 2)];

    const criterios = [
        { nome: 'Media 1x', test: (d) => d > media },
        { nome: 'Mediana 1x', test: (d) => d > mediana },
        { nome: 'Mediana+Vizinho', test: (d, i) => {
            if (d <= mediana) return false;
            const neighbors = [targetValue - 1, targetValue + 1].filter(v => v >= 0 && v <= 6);
            for (let j = 1; j <= 3; j++) if (i - j >= 0 && neighbors.includes(values[i - j])) return true;
            return false;
        }},
    ];

    const results = [];
    for (const c of criterios) {
        let alerts = 0, hits = 0, raresTotal = 0, covered = 0, delay = 0;
        for (let i = 100; i < values.length; i++) {
            const isRare = values[i] === targetValue;
            const alertActive = c.test(delay, i);
            if (alertActive) { alerts++; if (isRare) hits++; }
            if (isRare) { raresTotal++; if (alertActive) covered++; delay = 0; } else { delay++; }
        }
        const prec = alerts > 0 ? (hits / alerts * 100) : 0;
        const cob = raresTotal > 0 ? (covered / raresTotal * 100) : 0;
        const ratio = hits > 0 ? (alerts / hits).toFixed(1) : '-';
        results.push({ nome: c.nome, prec, cob, alerts, hits, ratio });
    }
    return { media, mediana, results };
}

async function run() {
    console.log('Carregando...');
    const draws = await fetchDraws();
    
    const allValues = {};
    for (const key of Object.keys(calcFns)) {
        allValues[key] = [];
        for (let i = 0; i < draws.length; i++) {
            const prev = i > 0 ? draws[i-1].dezenas : [];
            allValues[key].push(calcFns[key](draws[i].dezenas, prev));
        }
    }

    const patterns = [
        { nome: 'IMPARES 1', key: 'odds', val: 1 },
        { nome: 'IMPARES 5', key: 'odds', val: 5 },
        { nome: 'PRIMOS 0', key: 'primes', val: 0 },
        { nome: 'PRIMOS 4', key: 'primes', val: 4 },
        { nome: 'MULT3 0', key: 'mult3', val: 0 },
        { nome: 'MULT3 4', key: 'mult3', val: 4 },
        { nome: 'MOLDURA 1', key: 'frame', val: 1 },
        { nome: 'MOLDURA 5', key: 'frame', val: 5 },
        { nome: 'FINAISZERO 2', key: 'zeros', val: 2 },
        { nome: 'F.TRIPLOS 1', key: 'sameEnding3', val: 1 },
        { nome: 'CONSECUTIVOS 2', key: 'consecutive', val: 2 },
        { nome: 'COLVAZIAS 7', key: 'emptyCols', val: 7 },
        { nome: 'QUADVAZIOS 2', key: 'emptyQuads', val: 2 },
        { nome: 'REPETIDOS 2', key: 'repeated', val: 2 },
    ];

    for (const p of patterns) {
        const data = analyze(allValues[p.key], p.val);
        if (!data) continue;

        console.log('\n' + '='.repeat(80));
        console.log(p.nome + ' (Media: ' + data.media.toFixed(1) + ' | Mediana: ' + data.mediana + ')');
        console.log('='.repeat(80));
        console.log('Criterio          | Precisao | Cobertura | Alertas | Acertos | Alertas/Acerto');
        console.log('------------------|----------|-----------|---------|---------|---------------');
        
        for (const r of data.results) {
            console.log(
                r.nome.padEnd(17) + ' | ' +
                r.prec.toFixed(1).padStart(7) + '% | ' +
                r.cob.toFixed(1).padStart(8) + '% | ' +
                String(r.alerts).padStart(7) + ' | ' +
                String(r.hits).padStart(7) + ' | ' +
                String(r.ratio).padStart(14)
            );
        }
    }
}

run().catch(console.error);
