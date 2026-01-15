/**
 * DIAGNÓSTICO: Ímpares 5 - Por que média diferente?
 * 
 * Script: 21.4
 * Sistema: 11.3
 * 
 * Investigar:
 * 1. Quantos sorteios têm Ímpares = 5
 * 2. Quais são os intervalos
 * 3. Se há algum problema no cálculo
 */

const PRIMES_SET = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);

async function fetchDraws() {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map((d, idx) => ({
        concurso: d.concurso || idx + 1,
        dezenas: d.dezenas.map(Number).sort((a, b) => a - b)
    }));
}

async function diagnoseImpares5() {
    console.log('Carregando dados da API...');
    const draws = await fetchDraws();
    console.log(`Total de sorteios: ${draws.length}\n`);

    // Calcular Ímpares para cada sorteio
    const imparesValues = draws.map(d => d.dezenas.filter(n => n % 2 !== 0).length);
    
    // Encontrar todas as ocorrências de Ímpares = 5
    const occurrences = [];
    for (let i = 0; i < draws.length; i++) {
        if (imparesValues[i] === 5) {
            occurrences.push({ index: i, concurso: draws[i].concurso });
        }
    }

    console.log(`=== DIAGNÓSTICO ÍMPARES = 5 ===\n`);
    console.log(`Total de ocorrências: ${occurrences.length}`);
    console.log(`Percentual: ${(occurrences.length / draws.length * 100).toFixed(2)}%\n`);

    // Calcular intervalos
    const intervals = [];
    for (let i = 1; i < occurrences.length; i++) {
        intervals.push(occurrences[i].index - occurrences[i - 1].index);
    }

    if (intervals.length === 0) {
        console.log('Não há intervalos suficientes para calcular!');
        return;
    }

    // Estatísticas
    const soma = intervals.reduce((a, b) => a + b, 0);
    const media = soma / intervals.length;
    const sorted = [...intervals].sort((a, b) => a - b);
    const mediana = sorted.length % 2 === 0 
        ? (sorted[sorted.length/2 - 1] + sorted[sorted.length/2]) / 2
        : sorted[Math.floor(sorted.length / 2)];
    const min = Math.min(...intervals);
    const max = Math.max(...intervals);

    console.log(`Intervalos: ${intervals.length}`);
    console.log(`Média: ${media.toFixed(2)}`);
    console.log(`Mediana: ${mediana}`);
    console.log(`Mínimo: ${min}`);
    console.log(`Máximo: ${max}`);

    // Mostrar distribuição
    console.log(`\n=== DISTRIBUIÇÃO DOS INTERVALOS ===`);
    const buckets = {};
    intervals.forEach(i => {
        const bucket = Math.floor(i / 5) * 5;
        buckets[bucket] = (buckets[bucket] || 0) + 1;
    });
    
    Object.keys(buckets).sort((a, b) => Number(a) - Number(b)).forEach(bucket => {
        const count = buckets[bucket];
        const bar = '█'.repeat(Math.round(count / intervals.length * 50));
        console.log(`${String(bucket).padStart(3)}-${String(Number(bucket)+4).padStart(3)}: ${String(count).padStart(3)} (${(count/intervals.length*100).toFixed(1).padStart(5)}%) ${bar}`);
    });

    // Mostrar últimas 20 ocorrências
    console.log(`\n=== ÚLTIMAS 20 OCORRÊNCIAS ===`);
    const last20 = occurrences.slice(-20);
    for (let i = 0; i < last20.length; i++) {
        const occ = last20[i];
        const intervalo = i > 0 ? last20[i].index - last20[i-1].index : '-';
        console.log(`Concurso ${occ.concurso} (idx ${occ.index}) - intervalo: ${intervalo}`);
    }

    // VERIFICAR: Talvez o sistema use apenas os últimos N sorteios?
    console.log(`\n=== MÉDIA DOS ÚLTIMOS 500 SORTEIOS ===`);
    const last500Draws = draws.slice(-500);
    const last500Impares = last500Draws.map(d => d.dezenas.filter(n => n % 2 !== 0).length);
    const last500Occ = [];
    for (let i = 0; i < last500Draws.length; i++) {
        if (last500Impares[i] === 5) last500Occ.push(i);
    }
    const last500Intervals = [];
    for (let i = 1; i < last500Occ.length; i++) {
        last500Intervals.push(last500Occ[i] - last500Occ[i-1]);
    }
    if (last500Intervals.length > 0) {
        const last500Media = last500Intervals.reduce((a,b) => a+b, 0) / last500Intervals.length;
        console.log(`Ocorrências nos últimos 500: ${last500Occ.length}`);
        console.log(`Média dos últimos 500: ${last500Media.toFixed(2)}`);
    }

    // VERIFICAR: Talvez use apenas últimos 200?
    console.log(`\n=== MÉDIA DOS ÚLTIMOS 200 SORTEIOS ===`);
    const last200Draws = draws.slice(-200);
    const last200Impares = last200Draws.map(d => d.dezenas.filter(n => n % 2 !== 0).length);
    const last200Occ = [];
    for (let i = 0; i < last200Draws.length; i++) {
        if (last200Impares[i] === 5) last200Occ.push(i);
    }
    const last200Intervals = [];
    for (let i = 1; i < last200Occ.length; i++) {
        last200Intervals.push(last200Occ[i] - last200Occ[i-1]);
    }
    if (last200Intervals.length > 0) {
        const last200Media = last200Intervals.reduce((a,b) => a+b, 0) / last200Intervals.length;
        console.log(`Ocorrências nos últimos 200: ${last200Occ.length}`);
        console.log(`Média dos últimos 200: ${last200Media.toFixed(2)}`);
    }
}

diagnoseImpares5().catch(console.error);
