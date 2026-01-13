/**
 * Analise Completa de Ranges de Filtros
 * 
 * Objetivo: Analisar a distribuicao de cada filtro no historico
 * e sugerir ranges otimizados para aumentar a cobertura.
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

interface FilterDef {
  id: string;
  name: string;
  getValue: (game: number[], idx: number, all: Draw[]) => number;
  currentMin: number;
  currentMax: number;
}

const FILTERS: FilterDef[] = [
  {
    id: 'sum', name: 'Somatoria',
    getValue: (g) => g.reduce((a, b) => a + b, 0),
    currentMin: 132, currentMax: 233

  },
  {
    id: 'odds', name: 'Impares',
    getValue: (g) => g.filter(n => n % 2 !== 0).length,
    currentMin: 2, currentMax: 4
  },
  {
    id: 'primes', name: 'Primos',
    getValue: (g) => g.filter(n => PRIMES.has(n)).length,
    currentMin: 1, currentMax: 2
  },
  {
    id: 'fibonacci', name: 'Fibonacci',
    getValue: (g) => g.filter(n => FIBONACCI.has(n)).length,
    currentMin: 0, currentMax: 1
  },
  {
    id: 'mult3', name: 'Mult de 3',
    getValue: (g) => g.filter(n => MULT3.has(n)).length,
    currentMin: 1, currentMax: 3
  },
  {
    id: 'frame', name: 'Moldura',
    getValue: (g) => g.filter(n => FRAME.has(n)).length,
    currentMin: 2, currentMax: 4
  },
  {
    id: 'repeated', name: 'Repetidos',
    getValue: (g, idx, all) => {
      if (idx === 0) return 0;
      return g.filter(n => all[idx - 1].dezenas.includes(n)).length;
    },
    currentMin: 0, currentMax: 1
  },
  {
    id: 'zeros', name: 'Finais Zero',
    getValue: (g) => g.filter(n => n % 10 === 0).length,
    currentMin: 0, currentMax: 1
  },
  {
    id: 'sameEnding', name: 'Finais Iguais',
    getValue: (g) => {
      const endings: Record<number, number> = {};
      g.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
      return Object.values(endings).filter(c => c >= 2).length;
    },
    currentMin: 0, currentMax: 2
  },
  {
    id: 'consecutive', name: 'Consecutivos',
    getValue: (g) => {
      let count = 0;
      const sorted = [...g].sort((a, b) => a - b);
      for (let i = 0; i < sorted.length - 1; i++) {
        if (sorted[i + 1] - sorted[i] === 1) count++;
      }
      return count;
    },
    currentMin: 0, currentMax: 1
  },
  {
    id: 'insideOutside', name: 'Fora D10',
    getValue: (g, idx, all) => {
      if (idx < 10) return 0;
      const last10 = all.slice(idx - 10, idx);
      const numbersInLast10 = new Set<number>();
      last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));
      return g.filter(n => !numbersInLast10.has(n)).length;
    },
    currentMin: 1, currentMax: 3
  },
  {
    id: 'sameEnding3', name: 'Finais Triplos',
    getValue: (g) => {
      const endings: Record<number, number> = {};
      g.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
      return Object.values(endings).filter(c => c >= 3).length;
    },
    currentMin: 0, currentMax: 0
  },
  {
    id: 'emptyLines', name: 'Linhas Vazias',
    getValue: (g) => {
      const rows = [0, 0, 0, 0, 0, 0];
      g.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
      return rows.filter(r => r === 0).length;
    },
    currentMin: 1, currentMax: 3
  },
  {
    id: 'emptyCols', name: 'Colunas Vazias',
    getValue: (g) => {
      const cols = Array(10).fill(0);
      g.forEach(n => { cols[n % 10]++; });
      return cols.filter(c => c === 0).length;
    },
    currentMin: 4, currentMax: 6
  },
  {
    id: 'emptyQuads', name: 'Quadrantes Vazios',
    getValue: (g) => {
      const getQuad = (n: number) => {
        const row = Math.floor((n - 1) / 10);
        const col = (n - 1) % 10;
        if (row < 3) return col < 5 ? 1 : 2;
        return col < 5 ? 3 : 4;
      };
      const quads = new Set(g.map(n => getQuad(n)));
      return 4 - quads.size;
    },
    currentMin: 0, currentMax: 1
  },
];

async function run() {
  console.log('\n📊 ANALISE COMPLETA DE RANGES DE FILTROS\n');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const response = await fetch(API);
  const data: any[] = await response.json();
  const draws: Draw[] = data.map(d => ({ concurso: d.concurso, dezenas: d.dezenas.map(Number) }));
  
  console.log(`✅ ${draws.length} sorteios carregados\n`);
  
  for (const filter of FILTERS) {
    console.log(`┌─────────────────────────────────────────────────────┐`);
    console.log(`│ ${filter.name.padEnd(30)} (Range atual: ${filter.currentMin}-${filter.currentMax})`.padEnd(54) + '│');
    console.log(`├─────────────────────────────────────────────────────┤`);
    
    // Calcular distribuicao
    const distribution: Record<number, number> = {};
    let validCount = 0;
    
    for (let i = 0; i < draws.length; i++) {
      const value = filter.getValue(draws[i].dezenas, i, draws);
      
      // Pular "Fora D10" e "Repetidos" nos primeiros sorteios
      if (filter.id === 'insideOutside' && i < 10) continue;
      if (filter.id === 'repeated' && i === 0) continue;
      
      distribution[value] = (distribution[value] || 0) + 1;
      validCount++;
    }
    
    // Ordenar valores
    const values = Object.keys(distribution).map(Number).sort((a, b) => a - b);
    
    // Mostrar distribuicao
    let coveredCurrent = 0;
    let covered80 = 0;
    let range80: number[] = [];
    
    // Encontrar range para 80%
    const sorted = values.map(v => ({ value: v, count: distribution[v], pct: (distribution[v] / validCount) * 100 }))
      .sort((a, b) => b.pct - a.pct);
    
    let acc = 0;
    for (const item of sorted) {
      if (acc < 80) {
        range80.push(item.value);
        covered80 += item.pct;
      }
      acc += item.pct;
    }
    range80.sort((a, b) => a - b);
    
    for (const v of values) {
      const count = distribution[v];
      const pct = (count / validCount) * 100;
      const isInCurrent = v >= filter.currentMin && v <= filter.currentMax;
      const bar = '█'.repeat(Math.round(pct / 2));
      
      if (isInCurrent) {
        coveredCurrent += pct;
      }
      
      const marker = isInCurrent ? '✓' : ' ';
      console.log(`│ ${marker} ${String(v).padStart(3)}: ${bar.padEnd(25)} ${pct.toFixed(1).padStart(5)}% (${count})`.padEnd(54) + '│');
    }
    
    console.log(`├─────────────────────────────────────────────────────┤`);
    console.log(`│ Cobertura atual (${filter.currentMin}-${filter.currentMax}): ${coveredCurrent.toFixed(1)}%`.padEnd(54) + '│');
    
    // Sugestao
    if (coveredCurrent < 80 && range80.length > 0) {
      const sugMin = Math.min(...range80);
      const sugMax = Math.max(...range80);
      console.log(`│ SUGESTAO 80%+: ${sugMin}-${sugMax} (${covered80.toFixed(1)}%)`.padEnd(54) + '│');
    } else {
      console.log(`│ ✅ Range atual OK (80%+)`.padEnd(54) + '│');
    }
    
    console.log(`└─────────────────────────────────────────────────────┘\n`);
  }
  
  // Resumo final
  console.log('\n📋 RESUMO DE SUGESTOES:\n');
  console.log('Filtro                    Atual     Sugerido    Cobertura');
  console.log('─────────────────────────────────────────────────────────');
  
  for (const filter of FILTERS) {
    const distribution: Record<number, number> = {};
    let validCount = 0;
    
    for (let i = 0; i < draws.length; i++) {
      const value = filter.getValue(draws[i].dezenas, i, draws);
      if (filter.id === 'insideOutside' && i < 10) continue;
      if (filter.id === 'repeated' && i === 0) continue;
      distribution[value] = (distribution[value] || 0) + 1;
      validCount++;
    }
    
    // Cobertura atual
    let coveredCurrent = 0;
    Object.entries(distribution).forEach(([v, count]) => {
      const val = Number(v);
      if (val >= filter.currentMin && val <= filter.currentMax) {
        coveredCurrent += (count / validCount) * 100;
      }
    });
    
    // Sugestao
    const sorted = Object.entries(distribution)
      .map(([v, count]) => ({ value: Number(v), pct: (count / validCount) * 100 }))
      .sort((a, b) => b.pct - a.pct);
    
    let range80: number[] = [];
    let covered80 = 0;
    for (const item of sorted) {
      if (covered80 < 80) {
        range80.push(item.value);
        covered80 += item.pct;
      }
    }
    range80.sort((a, b) => a - b);
    
    const sugMin = range80.length > 0 ? Math.min(...range80) : filter.currentMin;
    const sugMax = range80.length > 0 ? Math.max(...range80) : filter.currentMax;
    
    const needsChange = coveredCurrent < 80;
    const marker = needsChange ? '⚠️' : '✅';
    
    console.log(`${marker} ${filter.name.padEnd(20)} ${filter.currentMin}-${filter.currentMax}`.padEnd(35) + `${sugMin}-${sugMax}`.padEnd(14) + `${coveredCurrent.toFixed(1)}% -> ${covered80.toFixed(1)}%`);
  }
}

run().catch(console.error);
