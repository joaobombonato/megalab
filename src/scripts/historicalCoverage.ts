/**
 * Cobertura Historica dos Filtros (CORRIGIDO)
 * 
 * Objetivo: Verificar quantos dos sorteios REAIS passariam
 * pelos filtros com os RANGES CORRETOS.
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

// RANGES CORRETOS baseados na analise
const FILTERS = {
  sum: { min: 132, max: 233 },        // 80.1%
  odds: { min: 1, max: 4 },           // AJUSTADO: 2-4 -> 1-4 (88.6%)
  primes: { min: 1, max: 3 },         // AJUSTADO: 1-2 -> 1-3 (83.0%)
  fibonacci: { min: 0, max: 2 },      // AJUSTADO: 0-1 -> 0-2 (96.5%)
  mult3: { min: 1, max: 3 },          // 85.2%
  frame: { min: 2, max: 4 },          // 80.2%
  repeated: { min: 0, max: 1 },       // 91.0%
  zeros: { min: 0, max: 1 },          // 89.0%
  sameEnding: { min: 0, max: 2 },     // 99.1%
  consecutive: { min: 0, max: 1 },    // 92.9%
  insideOutside: { min: 1, max: 3 },  // 80.9%
  sameEnding3: { min: 0, max: 0 },    // 89.6%
  emptyLines: { min: 1, max: 3 },     // 96.9%
  emptyCols: { min: 4, max: 6 },      // 95.4%
  emptyQuads: { min: 0, max: 1 },     // 93.2%
};

function checkFilters(game: number[], idx: number, all: Draw[]): { passed: boolean; failedFilters: string[] } {
  const failed: string[] = [];
  
  // Somatoria
  const sum = game.reduce((a, b) => a + b, 0);
  if (sum < FILTERS.sum.min || sum > FILTERS.sum.max) failed.push('Somatoria');

  // Impares
  const odds = game.filter(n => n % 2 !== 0).length;
  if (odds < FILTERS.odds.min || odds > FILTERS.odds.max) failed.push('Impares');

  // Primos
  const primes = game.filter(n => PRIMES.has(n)).length;
  if (primes < FILTERS.primes.min || primes > FILTERS.primes.max) failed.push('Primos');

  // Fibonacci
  const fib = game.filter(n => FIBONACCI.has(n)).length;
  if (fib < FILTERS.fibonacci.min || fib > FILTERS.fibonacci.max) failed.push('Fibonacci');

  // Mult3
  const mult3 = game.filter(n => MULT3.has(n)).length;
  if (mult3 < FILTERS.mult3.min || mult3 > FILTERS.mult3.max) failed.push('Mult3');

  // Moldura
  const frame = game.filter(n => FRAME.has(n)).length;
  if (frame < FILTERS.frame.min || frame > FILTERS.frame.max) failed.push('Moldura');

  // Repetidos
  if (idx > 0) {
    const prev = all[idx - 1].dezenas;
    const repeated = game.filter(n => prev.includes(n)).length;
    if (repeated < FILTERS.repeated.min || repeated > FILTERS.repeated.max) failed.push('Repetidos');
  }

  // Finais Zero
  const zeros = game.filter(n => n % 10 === 0).length;
  if (zeros < FILTERS.zeros.min || zeros > FILTERS.zeros.max) failed.push('FinaisZero');

  // Finais Iguais
  const endings: Record<number, number> = {};
  game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
  const sameEnding = Object.values(endings).filter(c => c >= 2).length;
  if (sameEnding < FILTERS.sameEnding.min || sameEnding > FILTERS.sameEnding.max) failed.push('FinaisIguais');

  // Consecutivos
  let consecutive = 0;
  const sorted = [...game].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i + 1] - sorted[i] === 1) consecutive++;
  }
  if (consecutive < FILTERS.consecutive.min || consecutive > FILTERS.consecutive.max) failed.push('Consecutivos');

  // Dentro/Fora (D10)
  if (idx >= 10) {
    const last10 = all.slice(idx - 10, idx);
    const numbersInLast10 = new Set<number>();
    last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));
    const outside = game.filter(n => !numbersInLast10.has(n)).length;
    if (outside < FILTERS.insideOutside.min || outside > FILTERS.insideOutside.max) failed.push('ForaD10');
  }

  // Finais Triplos
  const sameEnding3 = Object.values(endings).filter(c => c >= 3).length;
  if (sameEnding3 < FILTERS.sameEnding3.min || sameEnding3 > FILTERS.sameEnding3.max) failed.push('FinaisTriplos');

  // Linhas Vazias
  const rows = [0, 0, 0, 0, 0, 0];
  game.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
  const emptyLines = rows.filter(r => r === 0).length;
  if (emptyLines < FILTERS.emptyLines.min || emptyLines > FILTERS.emptyLines.max) failed.push('LinhasVazias');

  // Colunas Vazias
  const cols = Array(10).fill(0);
  game.forEach(n => { cols[n % 10]++; });
  const emptyCols = cols.filter(c => c === 0).length;
  if (emptyCols < FILTERS.emptyCols.min || emptyCols > FILTERS.emptyCols.max) failed.push('ColunasVazias');

  // Quadrantes Vazios
  const getQuad = (n: number) => {
    const row = Math.floor((n - 1) / 10);
    const col = (n - 1) % 10;
    if (row < 3) return col < 5 ? 1 : 2;
    return col < 5 ? 3 : 4;
  };
  const quads = new Set(game.map(n => getQuad(n)));
  const emptyQuads = 4 - quads.size;
  if (emptyQuads < FILTERS.emptyQuads.min || emptyQuads > FILTERS.emptyQuads.max) failed.push('QuadrantesVazios');

  return { passed: failed.length === 0, failedFilters: failed };
}

async function run() {
  console.log('\n📊 COBERTURA HISTORICA (RANGES CORRIGIDOS)\n');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const response = await fetch(API);
  const data: any[] = await response.json();
  const draws: Draw[] = data.map(d => ({ concurso: d.concurso, dezenas: d.dezenas.map(Number) }));
  
  console.log(`✅ ${draws.length} sorteios carregados\n`);
  
  let passedAll = 0;
  const filterStats: Record<string, number> = {};
  
  for (let i = 0; i < draws.length; i++) {
    const result = checkFilters(draws[i].dezenas, i, draws);
    
    if (result.passed) {
      passedAll++;
    }
    
    result.failedFilters.forEach(f => {
      filterStats[f] = (filterStats[f] || 0) + 1;
    });
  }
  
  const total = draws.length;
  const pct = (passedAll / total) * 100;
  
  console.log('┌─────────────────────────────────────────────────────┐');
  console.log('│                    RESULTADO                        │');
  console.log('├─────────────────────────────────────────────────────┤');
  console.log(`│ Total de sorteios:          ${total.toString().padStart(10)}            │`);
  console.log(`│ Passaram em TODOS filtros:  ${passedAll.toString().padStart(10)}            │`);
  console.log(`│ COBERTURA:                  ${pct.toFixed(2).padStart(9)}%            │`);
  console.log('└─────────────────────────────────────────────────────┘\n');
  
  if (Object.keys(filterStats).length > 0) {
    console.log('📌 FILTROS QUE MAIS FALHAM:');
    const sorted = Object.entries(filterStats)
      .sort((a, b) => b[1] - a[1]);
    
    for (const [name, count] of sorted) {
      const failPct = (count / total * 100).toFixed(1);
      console.log(`   - ${name}: ${count} falhas (${failPct}%)`);
    }
  }
  
  console.log('\n💡 CONCLUSAO:');
  console.log(`   Com os ranges CORRIGIDOS, a cobertura passou de 3.72% para ${pct.toFixed(2)}%`);
}

run().catch(console.error);
