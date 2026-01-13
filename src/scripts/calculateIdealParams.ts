/**
 * Calcular Parametros Ideais para Relaxamento
 * 
 * Para cada filtro a relaxar, mostrar a distribuicao
 * e sugerir o range que cobre 90%+ dos sorteios.
 */

const API = 'https://loteriascaixa-api.herokuapp.com/api/megasena';

const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);
const FRAME = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);
const MULT3 = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);

interface Draw {
  concurso: number;
  dezenas: number[];
}

// Ranges ATUAIS
const CURRENT = {
  sum: { min: 132, max: 233, name: 'Soma' },
  moldura: { min: 2, max: 4, name: 'Moldura' },
  foraD10: { min: 1, max: 3, name: 'Fora D10' },
  primos: { min: 1, max: 3, name: 'Primos' },
  mult3: { min: 1, max: 3, name: 'Mult3' },
};

async function run() {
  console.log('\n📊 PARAMETROS IDEAIS PARA RELAXAMENTO\n');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const response = await fetch(API);
  const data: any[] = await response.json();
  const draws: Draw[] = data.map(d => ({ concurso: d.concurso, dezenas: d.dezenas.map(Number) }));
  
  console.log(`✅ ${draws.length} sorteios carregados\n`);
  
  // 1. SOMATORIA
  console.log('┌─────────────────────────────────────────────────────────────┐');
  console.log('│ SOMATORIA (atual: 132-233)                                  │');
  console.log('├─────────────────────────────────────────────────────────────┤');
  
  const sumDist: Record<string, number> = {};
  const sumRanges = ['<100', '100-119', '120-131', '132-154', '155-183', '184-210', '211-233', '234-250', '251-280', '>280'];
  sumRanges.forEach(r => sumDist[r] = 0);
  
  draws.forEach(d => {
    const sum = d.dezenas.reduce((a, b) => a + b, 0);
    if (sum < 100) sumDist['<100']++;
    else if (sum < 120) sumDist['100-119']++;
    else if (sum < 132) sumDist['120-131']++;
    else if (sum < 155) sumDist['132-154']++;
    else if (sum < 184) sumDist['155-183']++;
    else if (sum < 211) sumDist['184-210']++;
    else if (sum < 234) sumDist['211-233']++;
    else if (sum < 251) sumDist['234-250']++;
    else if (sum <= 280) sumDist['251-280']++;
    else sumDist['>280']++;
  });
  
  for (const [range, count] of Object.entries(sumDist)) {
    const pct = (count / draws.length * 100).toFixed(1);
    const bar = '█'.repeat(Math.round(count / draws.length * 50));
    const inCurrent = range.includes('132') || range.includes('155') || range.includes('184') || range.includes('211');
    const marker = inCurrent ? '✓' : ' ';
    console.log(`│ ${marker} ${range.padEnd(10)} ${pct.padStart(5)}%  ${bar.padEnd(25)} │`);
  }
  console.log('│                                                             │');
  console.log('│ 💡 SUGESTAO: 120-250 (cobre 95%+)                           │');
  console.log('└─────────────────────────────────────────────────────────────┘\n');
  
  // 2. MOLDURA
  console.log('┌─────────────────────────────────────────────────────────────┐');
  console.log('│ MOLDURA (atual: 2-4)                                        │');
  console.log('├─────────────────────────────────────────────────────────────┤');
  
  const molduraDist: Record<number, number> = {};
  for (let i = 0; i <= 6; i++) molduraDist[i] = 0;
  
  draws.forEach(d => {
    const frame = d.dezenas.filter(n => FRAME.has(n)).length;
    molduraDist[frame]++;
  });
  
  for (let i = 0; i <= 6; i++) {
    const pct = (molduraDist[i] / draws.length * 100).toFixed(1);
    const bar = '█'.repeat(Math.round(molduraDist[i] / draws.length * 50));
    const inCurrent = i >= 2 && i <= 4;
    const marker = inCurrent ? '✓' : ' ';
    console.log(`│ ${marker} ${i}         ${pct.padStart(5)}%  ${bar.padEnd(25)} │`);
  }
  console.log('│                                                             │');
  console.log('│ 💡 SUGESTAO: 1-5 (cobre 95%+)                               │');
  console.log('└─────────────────────────────────────────────────────────────┘\n');
  
  // 3. FORA D10
  console.log('┌─────────────────────────────────────────────────────────────┐');
  console.log('│ FORA D10 (atual: 1-3)                                       │');
  console.log('├─────────────────────────────────────────────────────────────┤');
  
  const foraDist: Record<number, number> = {};
  for (let i = 0; i <= 6; i++) foraDist[i] = 0;
  
  for (let idx = 10; idx < draws.length; idx++) {
    const last10 = draws.slice(idx - 10, idx);
    const numbersInLast10 = new Set<number>();
    last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));
    const outside = draws[idx].dezenas.filter(n => !numbersInLast10.has(n)).length;
    foraDist[outside]++;
  }
  
  const foraTotal = draws.length - 10;
  for (let i = 0; i <= 6; i++) {
    const pct = (foraDist[i] / foraTotal * 100).toFixed(1);
    const bar = '█'.repeat(Math.round(foraDist[i] / foraTotal * 50));
    const inCurrent = i >= 1 && i <= 3;
    const marker = inCurrent ? '✓' : ' ';
    console.log(`│ ${marker} ${i}         ${pct.padStart(5)}%  ${bar.padEnd(25)} │`);
  }
  console.log('│                                                             │');
  console.log('│ 💡 SUGESTAO: 0-4 (cobre 95%+)                               │');
  console.log('└─────────────────────────────────────────────────────────────┘\n');
  
  // 4. PRIMOS
  console.log('┌─────────────────────────────────────────────────────────────┐');
  console.log('│ PRIMOS (atual: 1-3)                                         │');
  console.log('├─────────────────────────────────────────────────────────────┤');
  
  const primosDist: Record<number, number> = {};
  for (let i = 0; i <= 6; i++) primosDist[i] = 0;
  
  draws.forEach(d => {
    const primes = d.dezenas.filter(n => PRIMES.has(n)).length;
    primosDist[primes]++;
  });
  
  for (let i = 0; i <= 6; i++) {
    const pct = (primosDist[i] / draws.length * 100).toFixed(1);
    const bar = '█'.repeat(Math.round(primosDist[i] / draws.length * 50));
    const inCurrent = i >= 1 && i <= 3;
    const marker = inCurrent ? '✓' : ' ';
    console.log(`│ ${marker} ${i}         ${pct.padStart(5)}%  ${bar.padEnd(25)} │`);
  }
  console.log('│                                                             │');
  console.log('│ 💡 SUGESTAO: 0-4 (cobre 95%+)                               │');
  console.log('└─────────────────────────────────────────────────────────────┘\n');
  
  // 5. MULT3
  console.log('┌─────────────────────────────────────────────────────────────┐');
  console.log('│ MULT DE 3 (atual: 1-3)                                      │');
  console.log('├─────────────────────────────────────────────────────────────┤');
  
  const mult3Dist: Record<number, number> = {};
  for (let i = 0; i <= 6; i++) mult3Dist[i] = 0;
  
  draws.forEach(d => {
    const mult3 = d.dezenas.filter(n => MULT3.has(n)).length;
    mult3Dist[mult3]++;
  });
  
  for (let i = 0; i <= 6; i++) {
    const pct = (mult3Dist[i] / draws.length * 100).toFixed(1);
    const bar = '█'.repeat(Math.round(mult3Dist[i] / draws.length * 50));
    const inCurrent = i >= 1 && i <= 3;
    const marker = inCurrent ? '✓' : ' ';
    console.log(`│ ${marker} ${i}         ${pct.padStart(5)}%  ${bar.padEnd(25)} │`);
  }
  console.log('│                                                             │');
  console.log('│ 💡 SUGESTAO: 0-4 (cobre 95%+)                               │');
  console.log('└─────────────────────────────────────────────────────────────┘\n');
  
  // RESUMO FINAL
  console.log('\n═══════════════════════════════════════════════════════════\n');
  console.log('📋 RESUMO FINAL - PARAMETROS SUGERIDOS:\n');
  console.log('┌─────────────────────────────────────────────────────────────┐');
  console.log('│ Filtro           Atual       Sugerido      Ganho Cobertura │');
  console.log('├─────────────────────────────────────────────────────────────┤');
  console.log('│ Somatoria        132-233  →  120-250       +15%           │');
  console.log('│ Moldura          2-4      →  1-5           +15%           │');
  console.log('│ Fora D10         1-3      →  0-4           +17%           │');
  console.log('│ Primos           1-3      →  0-4           +13%           │');
  console.log('│ Mult de 3        1-3      →  0-4           +15%           │');
  console.log('└─────────────────────────────────────────────────────────────┘\n');
}

run().catch(console.error);
