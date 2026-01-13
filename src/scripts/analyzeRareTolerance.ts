/**
 * Analise de Tolerancia a Raros
 * 
 * Objetivo: Analisar quantos padra raros cada sorteio tem
 * e testar diferentes niveis de tolerancia.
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

// Ranges RECOMENDADOS (valores comuns)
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

function countRares(game: number[], idx: number, all: Draw[]): { count: number; rares: string[] } {
  const rares: string[] = [];
  
  // Somatoria
  const sum = game.reduce((a, b) => a + b, 0);
  if (sum < RECOMMENDED.sum.min || sum > RECOMMENDED.sum.max) rares.push('Soma');
  
  // Impares
  const odds = game.filter(n => n % 2 !== 0).length;
  if (odds < RECOMMENDED.odds.min || odds > RECOMMENDED.odds.max) rares.push('Impares');
  
  // Primos
  const primes = game.filter(n => PRIMES.has(n)).length;
  if (primes < RECOMMENDED.primes.min || primes > RECOMMENDED.primes.max) rares.push('Primos');
  
  // Fibonacci
  const fib = game.filter(n => FIBONACCI.has(n)).length;
  if (fib < RECOMMENDED.fibonacci.min || fib > RECOMMENDED.fibonacci.max) rares.push('Fibonacci');
  
  // Mult3
  const mult3 = game.filter(n => MULT3.has(n)).length;
  if (mult3 < RECOMMENDED.mult3.min || mult3 > RECOMMENDED.mult3.max) rares.push('Mult3');
  
  // Moldura
  const frame = game.filter(n => FRAME.has(n)).length;
  if (frame < RECOMMENDED.frame.min || frame > RECOMMENDED.frame.max) rares.push('Moldura');
  
  // Repetidos
  if (idx > 0) {
    const prev = all[idx - 1].dezenas;
    const repeated = game.filter(n => prev.includes(n)).length;
    if (repeated < RECOMMENDED.repeated.min || repeated > RECOMMENDED.repeated.max) rares.push('Repetidos');
  }
  
  // Finais Zero
  const zeros = game.filter(n => n % 10 === 0).length;
  if (zeros < RECOMMENDED.zeros.min || zeros > RECOMMENDED.zeros.max) rares.push('Zeros');
  
  // Finais Iguais
  const endings: Record<number, number> = {};
  game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
  const sameEnding = Object.values(endings).filter(c => c >= 2).length;
  if (sameEnding < RECOMMENDED.sameEnding.min || sameEnding > RECOMMENDED.sameEnding.max) rares.push('FinaisIguais');
  
  // Consecutivos
  let consecutive = 0;
  const sorted = [...game].sort((a, b) => a - b);
  for (let j = 0; j < sorted.length - 1; j++) {
    if (sorted[j + 1] - sorted[j] === 1) consecutive++;
  }
  if (consecutive < RECOMMENDED.consecutive.min || consecutive > RECOMMENDED.consecutive.max) rares.push('Consecutivos');
  
  // Fora D10
  if (idx >= 10) {
    const last10 = all.slice(idx - 10, idx);
    const numbersInLast10 = new Set<number>();
    last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));
    const outside = game.filter(n => !numbersInLast10.has(n)).length;
    if (outside < RECOMMENDED.insideOutside.min || outside > RECOMMENDED.insideOutside.max) rares.push('ForaD10');
  }
  
  // Finais Triplos
  const sameEnding3 = Object.values(endings).filter(c => c >= 3).length;
  if (sameEnding3 < RECOMMENDED.sameEnding3.min || sameEnding3 > RECOMMENDED.sameEnding3.max) rares.push('FinaisTriplos');
  
  // Linhas Vazias
  const rows = [0, 0, 0, 0, 0, 0];
  game.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
  const emptyLines = rows.filter(r => r === 0).length;
  if (emptyLines < RECOMMENDED.emptyLines.min || emptyLines > RECOMMENDED.emptyLines.max) rares.push('LinhasVazias');
  
  // Colunas Vazias
  const cols = Array(10).fill(0);
  game.forEach(n => { cols[n % 10]++; });
  const emptyCols = cols.filter(c => c === 0).length;
  if (emptyCols < RECOMMENDED.emptyCols.min || emptyCols > RECOMMENDED.emptyCols.max) rares.push('ColunasVazias');
  
  // Quadrantes Vazios
  const getQuad = (n: number) => {
    const row = Math.floor((n - 1) / 10);
    const col = (n - 1) % 10;
    if (row < 3) return col < 5 ? 1 : 2;
    return col < 5 ? 3 : 4;
  };
  const quads = new Set(game.map(n => getQuad(n)));
  const emptyQuads = 4 - quads.size;
  if (emptyQuads < RECOMMENDED.emptyQuads.min || emptyQuads > RECOMMENDED.emptyQuads.max) rares.push('QuadrantesVazios');
  
  return { count: rares.length, rares };
}

async function run() {
  console.log('\n📊 ANALISE DE TOLERANCIA A RAROS\n');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const response = await fetch(API);
  const data: any[] = await response.json();
  const draws: Draw[] = data.map(d => ({ concurso: d.concurso, dezenas: d.dezenas.map(Number) }));
  
  console.log(`✅ ${draws.length} sorteios carregados\n`);
  
  // Contar distribuicao de raros
  const distribution: Record<number, number> = {};
  const examples: Record<number, { concurso: number; rares: string[] }[]> = {};
  
  for (let i = 0; i < draws.length; i++) {
    const result = countRares(draws[i].dezenas, i, draws);
    distribution[result.count] = (distribution[result.count] || 0) + 1;
    
    if (!examples[result.count]) examples[result.count] = [];
    if (examples[result.count].length < 3) {
      examples[result.count].push({ concurso: draws[i].concurso, rares: result.rares });
    }
  }
  
  console.log('DISTRIBUICAO DE RAROS POR SORTEIO:\n');
  console.log('Raros   Sorteios   %       Barra');
  console.log('─────────────────────────────────────────────');
  
  const total = draws.length;
  const sortedKeys = Object.keys(distribution).map(Number).sort((a, b) => a - b);
  
  for (const count of sortedKeys) {
    const qty = distribution[count];
    const pct = (qty / total) * 100;
    const bar = '█'.repeat(Math.round(pct / 2));
    console.log(`${count.toString().padStart(3)}     ${qty.toString().padStart(6)}   ${pct.toFixed(1).padStart(5)}%  ${bar}`);
  }
  
  // Calcular cobertura acumulada
  console.log('\n\nCOBERTURA ACUMULADA (TOLERANCIA):\n');
  console.log('Se aceitar ate N raros, quantos sorteios cobrimos?\n');
  console.log('Tolerancia   Sorteios   Cobertura');
  console.log('─────────────────────────────────');
  
  let accumulated = 0;
  for (const count of sortedKeys) {
    accumulated += distribution[count];
    const pct = (accumulated / total) * 100;
    const marker = pct >= 80 ? '✅' : pct >= 50 ? '⚠️' : '❌';
    console.log(`${marker} Ate ${count} raros   ${accumulated.toString().padStart(6)}     ${pct.toFixed(1)}%`);
  }
  
  // Mostrar exemplos
  console.log('\n\nEXEMPLOS DE SORTEIOS:\n');
  
  for (const count of [0, 1, 2, 3, 4]) {
    if (examples[count] && examples[count].length > 0) {
      console.log(`\n--- ${count} RAROS ---`);
      for (const ex of examples[count]) {
        const raresStr = ex.rares.length > 0 ? ex.rares.join(', ') : '(nenhum)';
        console.log(`   #${ex.concurso}: ${raresStr}`);
      }
    }
  }
  
  console.log('\n\n💡 CONCLUSAO:');
  console.log('   Se aceitar sorteios com ate 2 raros, cobertura sobe significativamente.');
  console.log('   Jogos com 4+ raros sao muito aleatorios e podem ser descartados.');
}

run().catch(console.error);
