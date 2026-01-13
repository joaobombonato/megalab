/**
 * Analise Completa de Filtros (15 padroes)
 * 
 * Script unificado que analisa:
 * 1. Distribuicao de valores por filtro
 * 2. Cobertura com ranges atuais
 * 3. Cobertura com alertas de atraso
 * 4. Sugestoes de ranges
 */

const API = 'https://loteriascaixa-api.herokuapp.com/api/megasena';

const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);
const FRAME = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);
const MULT3 = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);

interface Draw { concurso: number; dezenas: number[]; }

// Configuracao completa dos 15 filtros
const FILTERS = [
  { id: 'sum', name: 'Somatoria', min: 132, max: 233, getValue: (g: number[]) => g.reduce((a, b) => a + b, 0) },
  { id: 'odds', name: 'Impares', min: 1, max: 4, getValue: (g: number[]) => g.filter(n => n % 2 !== 0).length },
  { id: 'primes', name: 'Primos', min: 1, max: 3, getValue: (g: number[]) => g.filter(n => PRIMES.has(n)).length },
  { id: 'fibonacci', name: 'Fibonacci', min: 0, max: 2, getValue: (g: number[]) => g.filter(n => FIBONACCI.has(n)).length },
  { id: 'mult3', name: 'Mult de 3', min: 1, max: 3, getValue: (g: number[]) => g.filter(n => MULT3.has(n)).length },
  { id: 'frame', name: 'Moldura', min: 2, max: 4, getValue: (g: number[]) => g.filter(n => FRAME.has(n)).length },
  { id: 'zeros', name: 'Finais Zero', min: 0, max: 1, getValue: (g: number[]) => g.filter(n => n % 10 === 0).length },
  { id: 'sameEnding', name: 'Finais Iguais', min: 0, max: 2, getValue: (g: number[]) => {
    const e: Record<number, number> = {};
    g.forEach(n => { const x = n % 10; e[x] = (e[x] || 0) + 1; });
    return Object.values(e).filter(c => c >= 2).length;
  }},
  { id: 'consecutive', name: 'Consecutivos', min: 0, max: 1, getValue: (g: number[]) => {
    let c = 0;
    const s = [...g].sort((a, b) => a - b);
    for (let i = 0; i < s.length - 1; i++) if (s[i + 1] - s[i] === 1) c++;
    return c;
  }},
  { id: 'sameEnding3', name: 'Finais Triplos', min: 0, max: 0, getValue: (g: number[]) => {
    const e: Record<number, number> = {};
    g.forEach(n => { const x = n % 10; e[x] = (e[x] || 0) + 1; });
    return Object.values(e).filter(c => c >= 3).length;
  }},
  { id: 'emptyLines', name: 'Linhas Vazias', min: 1, max: 3, getValue: (g: number[]) => {
    const rows = [0, 0, 0, 0, 0, 0];
    g.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
    return rows.filter(r => r === 0).length;
  }},
  { id: 'emptyCols', name: 'Colunas Vazias', min: 4, max: 6, getValue: (g: number[]) => {
    const cols = Array(10).fill(0);
    g.forEach(n => { cols[n % 10]++; });
    return cols.filter(c => c === 0).length;
  }},
  { id: 'emptyQuads', name: 'Quadrantes Vazios', min: 0, max: 1, getValue: (g: number[]) => {
    const getQuad = (n: number) => {
      const row = Math.floor((n - 1) / 10);
      const col = (n - 1) % 10;
      if (row < 3) return col < 5 ? 1 : 2;
      return col < 5 ? 3 : 4;
    };
    return 4 - new Set(g.map(n => getQuad(n))).size;
  }},
];

// Filtros que dependem de contexto (sorteios anteriores)
const CONTEXT_FILTERS = [
  { id: 'repeated', name: 'Repetidos', min: 0, max: 1, getValue: (g: number[], idx: number, all: Draw[]) => {
    if (idx === 0) return 0;
    return g.filter(n => all[idx - 1].dezenas.includes(n)).length;
  }},
  { id: 'insideOutside', name: 'Fora D10', min: 1, max: 3, getValue: (g: number[], idx: number, all: Draw[]) => {
    if (idx < 10) return 0;
    const last10 = all.slice(idx - 10, idx);
    const nums = new Set<number>();
    last10.forEach(d => d.dezenas.forEach(n => nums.add(n)));
    return g.filter(n => !nums.has(n)).length;
  }},
];

function getDelay(filterId: string, value: number, draws: Draw[], upToIdx: number, getValue: (g: number[], idx: number, all: Draw[]) => number): number {
  for (let i = upToIdx - 1; i >= 0; i--) {
    if (getValue(draws[i].dezenas, i, draws) === value) return upToIdx - i - 1;
  }
  return upToIdx;
}

function getAvg(filterId: string, value: number, draws: Draw[], upToIdx: number, getValue: (g: number[], idx: number, all: Draw[]) => number): number {
  const occ: number[] = [];
  for (let i = 0; i < upToIdx; i++) {
    if (getValue(draws[i].dezenas, i, draws) === value) occ.push(i);
  }
  if (occ.length < 2) return 50;
  let gap = 0;
  for (let i = 1; i < occ.length; i++) gap += occ[i] - occ[i - 1];
  return gap / (occ.length - 1);
}

async function run() {
  console.log('\n📊 ANALISE COMPLETA DE FILTROS (15 padroes)\n');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const response = await fetch(API);
  const data: any[] = await response.json();
  const draws: Draw[] = data.map(d => ({ concurso: d.concurso, dezenas: d.dezenas.map(Number) }));
  
  console.log(`✅ ${draws.length} sorteios carregados\n`);
  
  const allFilters = [
    ...FILTERS.map(f => ({ ...f, getValue: (g: number[], _idx: number, _all: Draw[]) => f.getValue(g) })),
    ...CONTEXT_FILTERS
  ];
  
  let cobertosEstrito = 0;
  let cobertosComAlertas = 0;
  
  // Analisar cada sorteio (a partir do 50)
  for (let idx = 10; idx < draws.length; idx++) {
    const game = draws[idx].dezenas;
    let temRaro = false;
    let raroComAlerta = false;
    
    for (const filter of allFilters) {
      const value = filter.getValue(game, idx, draws);
      
      if (value < filter.min || value > filter.max) {
        temRaro = true;
        const delay = getDelay(filter.id, value, draws, idx, filter.getValue);
        const avg = getAvg(filter.id, value, draws, idx, filter.getValue);
        if (delay > avg) raroComAlerta = true;
      }
    }
    
    if (!temRaro) {
      cobertosEstrito++;
      cobertosComAlertas++;
    } else if (raroComAlerta) {
      cobertosComAlertas++;
    }
  }
  
  const total = draws.length - 10;
  const alertasRecuperados = cobertosComAlertas - cobertosEstrito;
  
  console.log('┌─────────────────────────────────────────────────────────────┐');
  console.log('│                      RESULTADO                              │');
  console.log('├─────────────────────────────────────────────────────────────┤');
  console.log(`│ Total analisado:                ${total.toString().padStart(6)}                   │`);
  console.log('├─────────────────────────────────────────────────────────────┤');
  console.log(`│ ✅ Cobertos (só recomendados): ${cobertosEstrito.toString().padStart(6)}  (${(cobertosEstrito/total*100).toFixed(1)}%)             │`);
  console.log(`│ 🔔 Salvos por alerta atraso:  ${alertasRecuperados.toString().padStart(6)}  (${(alertasRecuperados/total*100).toFixed(1)}%)             │`);
  console.log(`│ ❌ Perdidos:                  ${(total - cobertosComAlertas).toString().padStart(6)}  (${((total - cobertosComAlertas)/total*100).toFixed(1)}%)             │`);
  console.log('├─────────────────────────────────────────────────────────────┤');
  console.log(`│ 📈 COBERTURA TOTAL:           ${cobertosComAlertas.toString().padStart(6)}  (${(cobertosComAlertas/total*100).toFixed(1)}%)             │`);
  console.log('└─────────────────────────────────────────────────────────────┘\n');
  
  console.log('\n💡 CONCLUSAO:');
  console.log(`   Sem alertas: ${(cobertosEstrito/total*100).toFixed(1)}% cobertura`);
  console.log(`   Com alertas: ${(cobertosComAlertas/total*100).toFixed(1)}% cobertura (+${(alertasRecuperados/total*100).toFixed(1)}%)`);
  console.log(`   Sistema de alertas recupera ${alertasRecuperados} sorteios!`);
}

run().catch(console.error);
