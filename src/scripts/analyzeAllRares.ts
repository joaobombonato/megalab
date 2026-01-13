/**
 * Análise de Limiar COMPLETA - Todos os Raros
 * 
 * Objetivo: Verificar se 100% da média é bom para todos os padrões
 */

const API = 'https://loteriascaixa-api.herokuapp.com/api/megasena';

// Constantes de padrões
const PRIMES_SET = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
const FIBONACCI_SET = [1, 2, 3, 5, 8, 13, 21, 34, 55];
const FRAME_SET = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60];
const MULT3_SET = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60];

interface DrawData {
  concurso: number;
  dezenas: number[];
}

// Padrões para analisar
const PATTERNS = [
  { name: 'Primos', rares: [0, 3, 4], getValue: (d: number[]) => d.filter(n => PRIMES_SET.includes(n)).length },
  { name: 'Fibonacci', rares: [2, 3], getValue: (d: number[]) => d.filter(n => FIBONACCI_SET.includes(n)).length },
  { name: 'Moldura', rares: [1, 5], getValue: (d: number[]) => d.filter(n => FRAME_SET.includes(n)).length },
  { name: 'Ímpares', rares: [1, 5], getValue: (d: number[]) => d.filter(n => n % 2 !== 0).length },
  { name: 'Mult3', rares: [0, 4], getValue: (d: number[]) => d.filter(n => MULT3_SET.includes(n)).length },
];

function analyzeRare(draws: DrawData[], pattern: any, rareValue: number) {
  const occurrences: number[] = [];
  
  for (let i = 0; i < draws.length; i++) {
    if (pattern.getValue(draws[i].dezenas) === rareValue) {
      occurrences.push(i);
    }
  }
  
  if (occurrences.length < 10) return null;
  
  const avgInterval = draws.length / occurrences.length;
  
  // Testar com 100% da média
  let alertedCount = 0;
  for (let j = 1; j < occurrences.length; j++) {
    const interval = occurrences[j] - occurrences[j - 1];
    if (interval > avgInterval) alertedCount++;
  }
  if (occurrences[0] > avgInterval) alertedCount++;
  
  const coverage = (alertedCount / occurrences.length) * 100;
  
  return {
    pattern: pattern.name,
    rare: rareValue,
    total: occurrences.length,
    alerted: alertedCount,
    coverage: coverage.toFixed(1),
  };
}

async function run() {
  console.log('\n🔬 ANÁLISE DE LIMIAR 100% - TODOS OS RAROS\n');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const response = await fetch(API);
  const data = await response.json();
  const draws: DrawData[] = data.map((d: any) => ({
    concurso: d.concurso,
    dezenas: d.dezenas.map(Number).sort((a: number, b: number) => a - b),
  }));
  
  console.log(`✅ ${draws.length} sorteios\n`);
  
  console.log('┌────────────┬───────┬──────────┬──────────┬─────────────┐');
  console.log('│ Padrão     │ Raro  │ Ocorr.   │ Alertas  │ Cobertura % │');
  console.log('├────────────┼───────┼──────────┼──────────┼─────────────┤');
  
  let totalOccurrences = 0;
  let totalAlerted = 0;
  
  for (const pattern of PATTERNS) {
    for (const rare of pattern.rares) {
      const result = analyzeRare(draws, pattern, rare);
      if (result) {
        totalOccurrences += result.total;
        totalAlerted += result.alerted;
        
        const patternStr = result.pattern.padEnd(10);
        const rareStr = String(result.rare).padStart(4);
        const totalStr = String(result.total).padStart(6);
        const alertedStr = String(result.alerted).padStart(6);
        const coverageStr = result.coverage.padStart(8);
        
        console.log(`│ ${patternStr} │ ${rareStr}  │ ${totalStr}   │ ${alertedStr}   │ ${coverageStr}%   │`);
      }
    }
  }
  
  console.log('├────────────┼───────┼──────────┼──────────┼─────────────┤');
  const avgCoverage = ((totalAlerted / totalOccurrences) * 100).toFixed(1);
  console.log(`│ MÉDIA      │   -   │ ${String(totalOccurrences).padStart(6)}   │ ${String(totalAlerted).padStart(6)}   │ ${avgCoverage.padStart(8)}%   │`);
  console.log('└────────────┴───────┴──────────┴──────────┴─────────────┘\n');
  
  console.log('📊 CONCLUSÃO:');
  console.log(`   Com limiar de 100% da média, a cobertura média é ${avgCoverage}%`);
  console.log(`   Isso significa que ~${avgCoverage}% dos casos raros seriam cobertos pela IA\n`);
}

run().catch(console.error);
