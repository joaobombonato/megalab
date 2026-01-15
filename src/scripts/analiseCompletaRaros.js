/**
 * ANÁLISE COMPLETA DE TODOS OS RAROS
 * 
 * Mostra: Alertas, Acertos, Alertas/Acerto para cada critério
 * 
 * Execução: node src/scripts/analiseCompletaRaros.js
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
        { nome: 'Media1x', test: (d) => d > media },
        { nome: 'Mediana1x', test: (d) => d > mediana },
        { nome: 'Med+Viz', test: (d, i) => {
            if (d <= mediana) return false;
            const neighbors = [targetValue - 1, targetValue + 1].filter(v => v >= 0 && v <= 6);
            for (let j = 1; j <= 3; j++) if (i - j >= 0 && neighbors.includes(values[i - j])) return true;
            return false;
        }},
    ];

    const results = {};
    for (const c of criterios) {
        let alerts = 0, hits = 0, delay = 0;
        for (let i = 100; i < values.length; i++) {
            const isRare = values[i] === targetValue;
            const alertActive = c.test(delay, i);
            if (alertActive) { alerts++; if (isRare) hits++; }
            if (isRare) delay = 0; else delay++;
        }
        const ratio = hits > 0 ? (alerts / hits).toFixed(1) : '999';
        results[c.nome] = { alerts, hits, ratio };
    }
    return { media: media.toFixed(1), mediana, results };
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
        { nome: 'Impares 1', key: 'odds', val: 1 },
        { nome: 'Impares 5', key: 'odds', val: 5 },
        { nome: 'Primos 0', key: 'primes', val: 0 },
        { nome: 'Primos 4', key: 'primes', val: 4 },
        { nome: 'Mult3 0', key: 'mult3', val: 0 },
        { nome: 'Mult3 4', key: 'mult3', val: 4 },
        { nome: 'Moldura 1', key: 'frame', val: 1 },
        { nome: 'Moldura 5', key: 'frame', val: 5 },
        { nome: 'FinaisZero 2', key: 'zeros', val: 2 },
        { nome: 'F.Triplos 1', key: 'sameEnding3', val: 1 },
        { nome: 'Consec 2', key: 'consecutive', val: 2 },
        { nome: 'ColVaz 7', key: 'emptyCols', val: 7 },
        { nome: 'QuadVaz 2', key: 'emptyQuads', val: 2 },
        { nome: 'Repetidos 2', key: 'repeated', val: 2 },
    ];

    console.log('\n=== ANALISE COMPLETA DE TODOS OS RAROS ===\n');
    console.log('Padrao        | Media | Med | Media1x A/H=R | Mediana1x A/H=R | Med+Viz A/H=R | MELHOR');
    console.log('--------------|-------|-----|---------------|-----------------|---------------|--------');

    for (const p of patterns) {
        const data = analyze(allValues[p.key], p.val);
        if (!data) continue;

        const m1 = data.results['Media1x'];
        const md1 = data.results['Mediana1x'];
        const mv = data.results['Med+Viz'];

        // Encontrar melhor (menor ratio com hits > 5)
        let best = 'Media1x';
        let bestRatio = parseFloat(m1.ratio);
        if (md1.hits >= 5 && parseFloat(md1.ratio) < bestRatio) { best = 'Mediana1x'; bestRatio = parseFloat(md1.ratio); }
        if (mv.hits >= 5 && parseFloat(mv.ratio) < bestRatio) { best = 'Med+Viz'; bestRatio = parseFloat(mv.ratio); }

        console.log(
            p.nome.padEnd(13) + ' | ' +
            data.media.padStart(5) + ' | ' +
            String(data.mediana).padStart(3) + ' | ' +
            (m1.alerts + '/' + m1.hits + '=' + m1.ratio).padStart(13) + ' | ' +
            (md1.alerts + '/' + md1.hits + '=' + md1.ratio).padStart(15) + ' | ' +
            (mv.alerts + '/' + mv.hits + '=' + mv.ratio).padStart(13) + ' | ' +
            best
        );
    }
}

run().catch(console.error);
