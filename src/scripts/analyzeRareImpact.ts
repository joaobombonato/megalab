/**
 * Analise de Impacto por Filtro Raro
 * 
 * Objetivo: Identificar QUAIS filtros mais causam raros
 * e calcular o impacto de relaxar cada um.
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

// Ranges RECOMENDADOS atuais
const RECOMMENDED = {
  sum: { min: 132, max: 233 },
  odds: { min: 1, max: 4 },
  primes: { min: 1, max: 3 },
  fibonacci: { min: 0, max: 2 },
  mult3: { min: 1, max: 3 },
  frame: { min: 2, max: 4 },
  repeated: { min: 0, max: 1 },
  zeros: { min: 0, max: 1 },
  sameEnding: { min: 0, max: 2 },
  consecutive: { min: 0, max: 1 },
  insideOutside: { min: 1, max: 3 },
  sameEnding3: { min: 0, max: 0 },
  emptyLines: { min: 1, max: 3 },
  emptyCols: { min: 4, max: 6 },
  emptyQuads: { min: 0, max: 1 },
};

function getRares(game: number[], idx: number, all: Draw[]): string[] {
  const rares: string[] = [];
  
  const sum = game.reduce((a, b) => a + b, 0);
  if (sum < RECOMMENDED.sum.min || sum > RECOMMENDED.sum.max) rares.push('Soma');
  
  const odds = game.filter(n => n % 2 !== 0).length;
  if (odds < RECOMMENDED.odds.min || odds > RECOMMENDED.odds.max) rares.push('Impares');
  
  const primes = game.filter(n => PRIMES.has(n)).length;
  if (primes < RECOMMENDED.primes.min || primes > RECOMMENDED.primes.max) rares.push('Primos');
  
  const fib = game.filter(n => FIBONACCI.has(n)).length;
  if (fib < RECOMMENDED.fibonacci.min || fib > RECOMMENDED.fibonacci.max) rares.push('Fibonacci');
  
  const mult3 = game.filter(n => MULT3.has(n)).length;
  if (mult3 < RECOMMENDED.mult3.min || mult3 > RECOMMENDED.mult3.max) rares.push('Mult3');
  
  const frame = game.filter(n => FRAME.has(n)).length;
  if (frame < RECOMMENDED.frame.min || frame > RECOMMENDED.frame.max) rares.push('Moldura');
  
  if (idx > 0) {
    const prev = all[idx - 1].dezenas;
    const repeated = game.filter(n => prev.includes(n)).length;
    if (repeated < RECOMMENDED.repeated.min || repeated > RECOMMENDED.repeated.max) rares.push('Repetidos');
  }
  
  const zeros = game.filter(n => n % 10 === 0).length;
  if (zeros < RECOMMENDED.zeros.min || zeros > RECOMMENDED.zeros.max) rares.push('Zeros');
  
  const endings: Record<number, number> = {};
  game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
  const sameEnding = Object.values(endings).filter(c => c >= 2).length;
  if (sameEnding < RECOMMENDED.sameEnding.min || sameEnding > RECOMMENDED.sameEnding.max) rares.push('FinaisIguais');
  
  let consecutive = 0;
  const sorted = [...game].sort((a, b) => a - b);
  for (let j = 0; j < sorted.length - 1; j++) {
    if (sorted[j + 1] - sorted[j] === 1) consecutive++;
  }
  if (consecutive < RECOMMENDED.consecutive.min || consecutive > RECOMMENDED.consecutive.max) rares.push('Consecutivos');
  
  if (idx >= 10) {
    const last10 = all.slice(idx - 10, idx);
    const numbersInLast10 = new Set<number>();
    last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));
    const outside = game.filter(n => !numbersInLast10.has(n)).length;
    if (outside < RECOMMENDED.insideOutside.min || outside > RECOMMENDED.insideOutside.max) rares.push('ForaD10');
  }
  
  const sameEnding3 = Object.values(endings).filter(c => c >= 3).length;
  if (sameEnding3 < RECOMMENDED.sameEnding3.min || sameEnding3 > RECOMMENDED.sameEnding3.max) rares.push('FinaisTriplos');
  
  const rows = [0, 0, 0, 0, 0, 0];
  game.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
  const emptyLines = rows.filter(r => r === 0).length;
  if (emptyLines < RECOMMENDED.emptyLines.min || emptyLines > RECOMMENDED.emptyLines.max) rares.push('LinhasVazias');
  
  const cols = Array(10).fill(0);
  game.forEach(n => { cols[n % 10]++; });
  const emptyCols = cols.filter(c => c === 0).length;
  if (emptyCols < RECOMMENDED.emptyCols.min || emptyCols > RECOMMENDED.emptyCols.max) rares.push('ColunasVazias');
  
  const getQuad = (n: number) => {
    const row = Math.floor((n - 1) / 10);
    const col = (n - 1) % 10;
    if (row < 3) return col < 5 ? 1 : 2;
    return col < 5 ? 3 : 4;
  };
  const quads = new Set(game.map(n => getQuad(n)));
  const emptyQuads = 4 - quads.size;
  if (emptyQuads < RECOMMENDED.emptyQuads.min || emptyQuads > RECOMMENDED.emptyQuads.max) rares.push('QuadrantesVazios');
  
  return rares;
}

async function run() {
  console.log('\n📊 ANALISE DE IMPACTO POR FILTRO RARO\n');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const response = await fetch(API);
  const data: any[] = await response.json();
  const draws: Draw[] = data.map(d => ({ concurso: d.concurso, dezenas: d.dezenas.map(Number) }));
  
  console.log(`✅ ${draws.length} sorteios carregados\n`);
  
  // Analisar todos os sorteios
  const allRares: { concurso: number; rares: string[] }[] = [];
  const rareCount: Record<string, number> = {};
  
  for (let i = 0; i < draws.length; i++) {
    const rares = getRares(draws[i].dezenas, i, draws);
    allRares.push({ concurso: draws[i].concurso, rares });
    rares.forEach(r => { rareCount[r] = (rareCount[r] || 0) + 1; });
  }
  
  // 1. RANKING DE RAROS MAIS FREQUENTES
  console.log('1. RANKING DE RAROS (qual filtro mais causa falhas):\n');
  const sortedRares = Object.entries(rareCount).sort((a, b) => b[1] - a[1]);
  
  console.log('Filtro              Vezes Raro    %');
  console.log('───────────────────────────────────');
  for (const [name, count] of sortedRares) {
    const pct = (count / draws.length) * 100;
    const bar = '█'.repeat(Math.round(pct));
    console.log(`${name.padEnd(18)} ${count.toString().padStart(6)}     ${pct.toFixed(1).padStart(5)}%  ${bar}`);
  }
  
  // 2. SORTEIOS COM 1 RARO - QUAIS SAO?
  console.log('\n\n2. SORTEIOS COM EXATAMENTE 1 RARO:\n');
  const with1Rare = allRares.filter(x => x.rares.length === 1);
  const rare1Distribution: Record<string, number> = {};
  
  with1Rare.forEach(x => {
    rare1Distribution[x.rares[0]] = (rare1Distribution[x.rares[0]] || 0) + 1;
  });
  
  console.log('Filtro              Sorteios   %        Compensa relaxar?');
  console.log('─────────────────────────────────────────────────────────');
  
  const sorted1 = Object.entries(rare1Distribution).sort((a, b) => b[1] - a[1]);
  for (const [name, count] of sorted1) {
    const pct = (count / with1Rare.length) * 100;
    const compensa = count > 50 ? '✅ SIM' : '❌ NAO';
    console.log(`${name.padEnd(18)} ${count.toString().padStart(6)}    ${pct.toFixed(1).padStart(5)}%     ${compensa}`);
  }
  
  console.log(`\nTotal: ${with1Rare.length} sorteios com 1 raro`);
  
  // 3. SORTEIOS COM 2 RAROS - QUAIS COMBINACOES?
  console.log('\n\n3. SORTEIOS COM EXATAMENTE 2 RAROS:\n');
  const with2Rares = allRares.filter(x => x.rares.length === 2);
  const combos: Record<string, number> = {};
  
  with2Rares.forEach(x => {
    const key = x.rares.sort().join(' + ');
    combos[key] = (combos[key] || 0) + 1;
  });
  
  console.log('Combinacao                          Sorteios   %');
  console.log('────────────────────────────────────────────────');
  
  const sortedCombos = Object.entries(combos).sort((a, b) => b[1] - a[1]).slice(0, 15);
  for (const [combo, count] of sortedCombos) {
    const pct = (count / with2Rares.length) * 100;
    console.log(`${combo.padEnd(35)} ${count.toString().padStart(4)}    ${pct.toFixed(1).padStart(5)}%`);
  }
  
  console.log(`\nTotal: ${with2Rares.length} sorteios com 2 raros`);
  
  // 4. SIMULACAO: Relaxar TOP 3 filtros
  console.log('\n\n4. SIMULACAO: Se relaxar os TOP 3 filtros mais frequentes...\n');
  
  const top3 = sortedRares.slice(0, 3).map(x => x[0]);
  console.log(`TOP 3: ${top3.join(', ')}\n`);
  
  let improved = 0;
  for (const item of allRares) {
    if (item.rares.length > 0) {
      const remaining = item.rares.filter(r => !top3.includes(r));
      if (remaining.length === 0) improved++;
    }
  }
  
  const currentCoverage = allRares.filter(x => x.rares.length === 0).length;
  const newCoverage = currentCoverage + improved;
  
  console.log(`Cobertura atual (0 raros): ${currentCoverage} (${(currentCoverage / draws.length * 100).toFixed(1)}%)`);
  console.log(`Se relaxar TOP 3:          ${newCoverage} (${(newCoverage / draws.length * 100).toFixed(1)}%)`);
  console.log(`Ganho:                     +${improved} sorteios`);
  
  // 5. RECOMENDACAO FINAL
  console.log('\n\n💡 RECOMENDACAO FINAL:\n');
  console.log('Filtros a RELAXAR (alto impacto):');
  for (const [name, count] of sortedRares.slice(0, 5)) {
    const pct = (count / draws.length) * 100;
    if (pct > 10) {
      console.log(`   ✅ ${name} (${pct.toFixed(1)}% dos sorteios falham)`);
    }
  }
  
  console.log('\nFiltros a MANTER (baixo impacto):');
  for (const [name, count] of sortedRares) {
    const pct = (count / draws.length) * 100;
    if (pct < 5) {
      console.log(`   ❌ ${name} (apenas ${pct.toFixed(1)}% falham - nao compensa relaxar)`);
    }
  }
}

run().catch(console.error);
