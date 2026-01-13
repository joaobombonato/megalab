/**
 * Analise de Relaxamento de Filtros
 * 
 * Objetivo: Testar diferentes configuracoes de filtros
 * para encontrar o equilibrio entre cobertura e reducao.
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

// Configuracoes de filtros para testar
const CONFIGS = {
  // Configuracao ATUAL (20.62%)
  atual: {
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
  },
  
  // Relaxar SOMATORIA (maior causador de falhas)
  relaxSomatoria: {
    sum: { min: 100, max: 260 }, // Relaxado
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
  },
  
  // Relaxar MOLDURA
  relaxMoldura: {
    sum: { min: 132, max: 233 },
    odds: { min: 1, max: 4 },
    primes: { min: 1, max: 3 },
    fibonacci: { min: 0, max: 2 },
    mult3: { min: 1, max: 3 },
    frame: { min: 1, max: 5 }, // Relaxado
    repeated: { min: 0, max: 1 },
    zeros: { min: 0, max: 1 },
    sameEnding: { min: 0, max: 2 },
    consecutive: { min: 0, max: 1 },
    insideOutside: { min: 1, max: 3 },
    sameEnding3: { min: 0, max: 0 },
    emptyLines: { min: 1, max: 3 },
    emptyCols: { min: 4, max: 6 },
    emptyQuads: { min: 0, max: 1 },
  },
  
  // Relaxar FORA D10
  relaxForaD10: {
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
    insideOutside: { min: 0, max: 4 }, // Relaxado
    sameEnding3: { min: 0, max: 0 },
    emptyLines: { min: 1, max: 3 },
    emptyCols: { min: 4, max: 6 },
    emptyQuads: { min: 0, max: 1 },
  },
  
  // Relaxar TOP 3 (Somatoria + Moldura + ForaD10)
  relaxTop3: {
    sum: { min: 100, max: 260 }, // Relaxado
    odds: { min: 1, max: 4 },
    primes: { min: 1, max: 3 },
    fibonacci: { min: 0, max: 2 },
    mult3: { min: 1, max: 3 },
    frame: { min: 1, max: 5 }, // Relaxado
    repeated: { min: 0, max: 1 },
    zeros: { min: 0, max: 1 },
    sameEnding: { min: 0, max: 2 },
    consecutive: { min: 0, max: 1 },
    insideOutside: { min: 0, max: 4 }, // Relaxado
    sameEnding3: { min: 0, max: 0 },
    emptyLines: { min: 1, max: 3 },
    emptyCols: { min: 4, max: 6 },
    emptyQuads: { min: 0, max: 1 },
  },
  
  // Relaxar TODOS (maxima cobertura)
  relaxTodos: {
    sum: { min: 100, max: 260 },
    odds: { min: 1, max: 5 },
    primes: { min: 0, max: 4 },
    fibonacci: { min: 0, max: 3 },
    mult3: { min: 0, max: 4 },
    frame: { min: 1, max: 5 },
    repeated: { min: 0, max: 2 },
    zeros: { min: 0, max: 2 },
    sameEnding: { min: 0, max: 3 },
    consecutive: { min: 0, max: 2 },
    insideOutside: { min: 0, max: 4 },
    sameEnding3: { min: 0, max: 1 },
    emptyLines: { min: 0, max: 4 },
    emptyCols: { min: 3, max: 7 },
    emptyQuads: { min: 0, max: 2 },
  },
};

function testConfig(draws: Draw[], config: any): { passed: number; pct: number } {
  let passed = 0;
  
  for (let i = 0; i < draws.length; i++) {
    const game = draws[i].dezenas;
    let ok = true;
    
    // Somatoria
    const sum = game.reduce((a, b) => a + b, 0);
    if (sum < config.sum.min || sum > config.sum.max) ok = false;
    
    // Impares
    if (ok) {
      const odds = game.filter(n => n % 2 !== 0).length;
      if (odds < config.odds.min || odds > config.odds.max) ok = false;
    }
    
    // Primos
    if (ok) {
      const primes = game.filter(n => PRIMES.has(n)).length;
      if (primes < config.primes.min || primes > config.primes.max) ok = false;
    }
    
    // Fibonacci
    if (ok) {
      const fib = game.filter(n => FIBONACCI.has(n)).length;
      if (fib < config.fibonacci.min || fib > config.fibonacci.max) ok = false;
    }
    
    // Mult3
    if (ok) {
      const mult3 = game.filter(n => MULT3.has(n)).length;
      if (mult3 < config.mult3.min || mult3 > config.mult3.max) ok = false;
    }
    
    // Moldura
    if (ok) {
      const frame = game.filter(n => FRAME.has(n)).length;
      if (frame < config.frame.min || frame > config.frame.max) ok = false;
    }
    
    // Repetidos
    if (ok && i > 0) {
      const prev = draws[i - 1].dezenas;
      const repeated = game.filter(n => prev.includes(n)).length;
      if (repeated < config.repeated.min || repeated > config.repeated.max) ok = false;
    }
    
    // Finais Zero
    if (ok) {
      const zeros = game.filter(n => n % 10 === 0).length;
      if (zeros < config.zeros.min || zeros > config.zeros.max) ok = false;
    }
    
    // Finais Iguais
    if (ok) {
      const endings: Record<number, number> = {};
      game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
      const sameEnding = Object.values(endings).filter(c => c >= 2).length;
      if (sameEnding < config.sameEnding.min || sameEnding > config.sameEnding.max) ok = false;
    }
    
    // Consecutivos
    if (ok) {
      let consecutive = 0;
      const sorted = [...game].sort((a, b) => a - b);
      for (let j = 0; j < sorted.length - 1; j++) {
        if (sorted[j + 1] - sorted[j] === 1) consecutive++;
      }
      if (consecutive < config.consecutive.min || consecutive > config.consecutive.max) ok = false;
    }
    
    // Fora D10
    if (ok && i >= 10) {
      const last10 = draws.slice(i - 10, i);
      const numbersInLast10 = new Set<number>();
      last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));
      const outside = game.filter(n => !numbersInLast10.has(n)).length;
      if (outside < config.insideOutside.min || outside > config.insideOutside.max) ok = false;
    }
    
    // Finais Triplos
    if (ok) {
      const endings: Record<number, number> = {};
      game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
      const sameEnding3 = Object.values(endings).filter(c => c >= 3).length;
      if (sameEnding3 < config.sameEnding3.min || sameEnding3 > config.sameEnding3.max) ok = false;
    }
    
    // Linhas Vazias
    if (ok) {
      const rows = [0, 0, 0, 0, 0, 0];
      game.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
      const emptyLines = rows.filter(r => r === 0).length;
      if (emptyLines < config.emptyLines.min || emptyLines > config.emptyLines.max) ok = false;
    }
    
    // Colunas Vazias
    if (ok) {
      const cols = Array(10).fill(0);
      game.forEach(n => { cols[n % 10]++; });
      const emptyCols = cols.filter(c => c === 0).length;
      if (emptyCols < config.emptyCols.min || emptyCols > config.emptyCols.max) ok = false;
    }
    
    // Quadrantes Vazios
    if (ok) {
      const getQuad = (n: number) => {
        const row = Math.floor((n - 1) / 10);
        const col = (n - 1) % 10;
        if (row < 3) return col < 5 ? 1 : 2;
        return col < 5 ? 3 : 4;
      };
      const quads = new Set(game.map(n => getQuad(n)));
      const emptyQuads = 4 - quads.size;
      if (emptyQuads < config.emptyQuads.min || emptyQuads > config.emptyQuads.max) ok = false;
    }
    
    if (ok) passed++;
  }
  
  return { passed, pct: (passed / draws.length) * 100 };
}

async function run() {
  console.log('\n📊 ANALISE DE RELAXAMENTO DE FILTROS\n');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const response = await fetch(API);
  const data: any[] = await response.json();
  const draws: Draw[] = data.map(d => ({ concurso: d.concurso, dezenas: d.dezenas.map(Number) }));
  
  console.log(`✅ ${draws.length} sorteios carregados\n`);
  
  console.log('CONFIGURACAO                    SORTEIOS   COBERTURA');
  console.log('────────────────────────────────────────────────────');
  
  for (const [name, config] of Object.entries(CONFIGS)) {
    const result = testConfig(draws, config);
    const marker = result.pct >= 50 ? '✅' : result.pct >= 30 ? '⚠️' : '❌';
    console.log(`${marker} ${name.padEnd(25)} ${result.passed.toString().padStart(6)}     ${result.pct.toFixed(1)}%`);
  }
  
  console.log('\n\n💡 SUGESTAO:');
  console.log('   Para atingir 50%+ de cobertura, relaxe os 3 filtros principais:');
  console.log('   - Somatoria: 100-260');
  console.log('   - Moldura: 1-5');
  console.log('   - Fora D10: 0-4');
}

run().catch(console.error);
