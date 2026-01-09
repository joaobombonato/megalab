// Script para analisar distribuição real de somas na Mega-Sena
// Execute com: npx ts-node src/scripts/analyzeSums.ts

import { DATA } from "../data/megasena";

// Calcular soma de cada sorteio
const sums = DATA.map((d) => ({
  concurso: d.concurso,
  soma: d.dezenas.reduce((a, b) => a + b, 0),
}));

console.log("=== ANÁLISE DE SOMATÓRIA - MEGA-SENA ===\n");
console.log(`Total de concursos analisados: ${sums.length}\n`);

// Encontrar min e max
const allSums = sums.map((s) => s.soma);
const minSum = Math.min(...allSums);
const maxSum = Math.max(...allSums);

console.log(`Soma MÍNIMA: ${minSum}`);
console.log(`Soma MÁXIMA: ${maxSum}`);

// Estatísticas
const avgSum = allSums.reduce((a, b) => a + b, 0) / allSums.length;
const sortedSums = [...allSums].sort((a, b) => a - b);
const medianSum = sortedSums[Math.floor(sortedSums.length / 2)];

console.log(`Soma MÉDIA: ${avgSum.toFixed(1)}`);
console.log(`Soma MEDIANA: ${medianSum}\n`);

// Distribuição por faixas atuais (para comparar)
console.log("=== DISTRIBUIÇÃO ATUAL ===");
const currentRanges = [
  { name: "< 90", min: 0, max: 89 },
  { name: "90-119", min: 90, max: 119 },
  { name: "120-149", min: 120, max: 149 },
  { name: "150-179", min: 150, max: 179 },
  { name: "180-209", min: 180, max: 209 },
  { name: "210-239", min: 210, max: 239 },
  { name: "240-269", min: 240, max: 269 },
  { name: ">= 270", min: 270, max: 999 },
];

currentRanges.forEach((range) => {
  const count = allSums.filter((s) => s >= range.min && s <= range.max).length;
  const pct = ((count / allSums.length) * 100).toFixed(2);
  console.log(`${range.name}: ${count} sorteios (${pct}%)`);
});

// Distribuição detalhada a cada 10 pontos
console.log("\n=== DISTRIBUIÇÃO DETALHADA (a cada 10 pts) ===");
for (let start = 60; start <= 340; start += 10) {
  const count = allSums.filter((s) => s >= start && s < start + 10).length;
  if (count > 0) {
    const pct = ((count / allSums.length) * 100).toFixed(2);
    console.log(`${start}-${start + 9}: ${count} (${pct}%)`);
  }
}

// Percentis
console.log("\n=== PERCENTIS ===");
const percentiles = [1, 5, 10, 25, 50, 75, 90, 95, 99];
percentiles.forEach((p) => {
  const idx = Math.floor((p / 100) * sortedSums.length);
  console.log(`P${p}: ${sortedSums[idx]}`);
});

// Proposta de faixas otimizadas baseada em percentis
console.log("\n=== PROPOSTA DE FAIXAS OTIMIZADAS ===");
const p5 = sortedSums[Math.floor(0.05 * sortedSums.length)];
const p15 = sortedSums[Math.floor(0.15 * sortedSums.length)];
const p35 = sortedSums[Math.floor(0.35 * sortedSums.length)];
const p65 = sortedSums[Math.floor(0.65 * sortedSums.length)];
const p85 = sortedSums[Math.floor(0.85 * sortedSums.length)];
const p95 = sortedSums[Math.floor(0.95 * sortedSums.length)];

console.log(`Faixa RARA 1: ${minSum}-${p5 - 1} (extremo baixo, ~5%)`);
console.log(`Faixa RECOMENDADA 1: ${p5}-${p15 - 1} (~10%)`);
console.log(`Faixa RECOMENDADA 2: ${p15}-${p35 - 1} (~20%)`);
console.log(`Faixa RECOMENDADA 3: ${p35}-${p65 - 1} (~30% - central)`);
console.log(`Faixa RECOMENDADA 4: ${p65}-${p85 - 1} (~20%)`);
console.log(`Faixa RARA 2: ${p85}-${maxSum} (extremo alto, ~15%)`);

// Mostrar extremos
console.log("\n=== SORTEIOS EXTREMOS ===");
const extremeLow = sums.filter((s) => s.soma < 100).slice(0, 5);
const extremeHigh = sums.filter((s) => s.soma > 280).slice(0, 5);
console.log(
  "Somas mais baixas:",
  extremeLow.map((s) => `#${s.concurso}: ${s.soma}`)
);
console.log(
  "Somas mais altas:",
  extremeHigh.map((s) => `#${s.concurso}: ${s.soma}`)
);
