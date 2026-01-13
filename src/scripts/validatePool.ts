/**
 * Validação do Pool Real via Monte Carlo
 * 
 * Objetivo: Verificar se a estimativa de ~5.3M está correta
 * Método: Gerar N jogos aleatórios e contar quantos passam por TODOS os filtros
 */

const PRIMES_SET = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI_SET = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);
const FRAME_SET = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);
const MULT3_SET = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);
const INSIDE = [12, 13, 14, 15, 22, 23, 24, 25, 32, 33, 34, 35, 42, 43, 44, 45];

const TOTAL_COMBINATIONS = 50063860;

// Gerar um jogo aleatório de 6 números
function generateRandomGame(): number[] {
  const game = new Set<number>();
  while (game.size < 6) {
    game.add(Math.floor(Math.random() * 60) + 1);
  }
  return Array.from(game).sort((a, b) => a - b);
}

// Verificar se o jogo passa em TODOS os filtros
function passesAllFilters(game: number[]): boolean {
  // 1. Somatória (132-233)
  const sum = game.reduce((a, b) => a + b, 0);
  if (sum < 132 || sum > 233) return false;

  // 2. Ímpares (2-4)
  const odds = game.filter(n => n % 2 !== 0).length;
  if (odds < 2 || odds > 4) return false;

  // 3. Primos (1-2) - 3 agora é raro
  const primes = game.filter(n => PRIMES_SET.has(n)).length;
  if (primes < 1 || primes > 2) return false;

  // 4. Fibonacci (0-1) - 2 agora é raro
  const fib = game.filter(n => FIBONACCI_SET.has(n)).length;
  if (fib < 0 || fib > 1) return false;

  // 5. Múltiplos de 3 (1-3)
  const mult3 = game.filter(n => MULT3_SET.has(n)).length;
  if (mult3 < 1 || mult3 > 3) return false;

  // 6. Moldura (2-4) - 1 agora é raro
  const frame = game.filter(n => FRAME_SET.has(n)).length;
  if (frame < 2 || frame > 4) return false;

  // 7. Repetidos (0-1)
  // Simplificado: não temos dados reais, assumimos que passa

  // 8. Zeros (0-1)
  const zeros = game.filter(n => n % 10 === 0).length;
  if (zeros < 0 || zeros > 1) return false;

  // 9. Consecutivos (0-1)
  let consecutive = 0;
  const sorted = [...game].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i + 1] - sorted[i] === 1) consecutive++;
  }
  if (consecutive < 0 || consecutive > 1) return false;

  // 10. Dentro/Fora (0-1)
  const inside = game.filter(n => INSIDE.includes(n)).length;
  if (inside < 0 || inside > 1) return false;

  // 11. Linhas Vazias (0-1)
  const rows = [0, 0, 0, 0, 0, 0];
  game.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
  const emptyRows = rows.filter(r => r === 0).length;
  if (emptyRows < 0 || emptyRows > 1) return false;

  // 12. Colunas Vazias (4-6)
  const cols = Array(10).fill(0);
  game.forEach(n => { cols[n % 10]++; });
  const emptyCols = cols.filter(c => c === 0).length;
  if (emptyCols < 4 || emptyCols > 6) return false;

  // 13. Quadrantes Vazios (0-1)
  const Q1 = [1,2,3,4,5,11,12,13,14,15,21,22,23,24,25];
  const Q2 = [6,7,8,9,10,16,17,18,19,20,26,27,28,29,30];
  const Q3 = [31,32,33,34,35,41,42,43,44,45,51,52,53,54,55];
  const Q4 = [36,37,38,39,40,46,47,48,49,50,56,57,58,59,60];
  const quads = [0, 0, 0, 0];
  game.forEach(n => {
    if (Q1.includes(n)) quads[0]++;
    else if (Q2.includes(n)) quads[1]++;
    else if (Q3.includes(n)) quads[2]++;
    else if (Q4.includes(n)) quads[3]++;
  });
  const emptyQuads = quads.filter(q => q === 0).length;
  if (emptyQuads < 0 || emptyQuads > 1) return false;

  return true;
}

async function run() {
  console.log('\n🎲 VALIDAÇÃO DO POOL REAL VIA MONTE CARLO\n');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const SAMPLE_SIZE = 1000000; // 1 milhão de amostras
  let passed = 0;
  
  console.log(`⏳ Gerando ${SAMPLE_SIZE.toLocaleString()} jogos aleatórios...\n`);
  
  const startTime = Date.now();
  
  for (let i = 0; i < SAMPLE_SIZE; i++) {
    const game = generateRandomGame();
    if (passesAllFilters(game)) {
      passed++;
    }
    
    // Progress
    if (i > 0 && i % 100000 === 0) {
      const pct = ((i / SAMPLE_SIZE) * 100).toFixed(0);
      console.log(`   ${pct}% concluído... (${passed} passaram até agora)`);
    }
  }
  
  const elapsedSeconds = ((Date.now() - startTime) / 1000).toFixed(1);
  
  console.log(`\n✅ Concluído em ${elapsedSeconds}s\n`);
  
  const passRate = passed / SAMPLE_SIZE;
  const estimatedPool = Math.round(TOTAL_COMBINATIONS * passRate);
  
  console.log('┌────────────────────────────────────────────────────┐');
  console.log('│                    RESULTADOS                      │');
  console.log('├────────────────────────────────────────────────────┤');
  console.log(`│ Amostras testadas:     ${SAMPLE_SIZE.toLocaleString().padStart(15)}        │`);
  console.log(`│ Passaram nos filtros:  ${passed.toLocaleString().padStart(15)}        │`);
  console.log(`│ Taxa de aprovação:     ${(passRate * 100).toFixed(4).padStart(14)}%        │`);
  console.log('├────────────────────────────────────────────────────┤');
  console.log(`│ Total de combinações:  ${TOTAL_COMBINATIONS.toLocaleString().padStart(15)}        │`);
  console.log(`│ POOL REAL ESTIMADO:    ${estimatedPool.toLocaleString().padStart(15)}        │`);
  console.log('└────────────────────────────────────────────────────┘\n');
  
  console.log('📊 COMPARAÇÃO:');
  console.log(`   Estimativa cascata (multiplicação): ~5.369.578`);
  console.log(`   Estimativa Monte Carlo:             ~${estimatedPool.toLocaleString()}`);
  
  const diff = ((estimatedPool - 5369578) / 5369578 * 100).toFixed(1);
  const diffSign = estimatedPool > 5369578 ? '+' : '';
  console.log(`   Diferença:                          ${diffSign}${diff}%\n`);
}

run().catch(console.error);
