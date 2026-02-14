import { Draw } from "../../types";

// Retorna a composicao de atrasos de um sorteio especifico
// Ex: [1, 5, 'F', 2, 10, 'F']
export function calculateDelayComposition(draws: Draw[], index: number): (number | string)[] {
    if (index === 0) return Array(6).fill("F");

    const currentDraw = draws[index];
    const WINDOW = 10;
    const start = Math.max(0, index - WINDOW);
    const previousDraws = draws.slice(start, index);

    return currentDraw.dezenas.map((num) => {
      for (let i = previousDraws.length - 1; i >= 0; i--) {
        if (previousDraws[i].dezenas.includes(num)) {
          return previousDraws.length - i;
        }
      }
      return "F";
    });
}

// Identifica o nome do Template (ex: "2 de 0 + 1 de 1 + 3 de 5")
export function identifyTemplate(composition: (number | string)[]): string {
    const counts: Record<number, number> = {};

    composition.forEach((val) => {
      // Normaliza: se for 'F' ou 0, trata como 0 (Fora)
      const delay = val === "F" || val === 0 ? 0 : Number(val);
      counts[delay] = (counts[delay] || 0) + 1;
    });

    // Ordenar por atraso (0, 1, 2...)
    const sortedDelays = Object.keys(counts)
      .map(Number)
      .sort((a, b) => a - b);

    const parts = sortedDelays.map((delay) => {
      const count = counts[delay];
      return `${count} de ${delay}`;
    });

    return parts.join(" + ");
}

// Filtro Macro: Analisa composicao de atrasos dado um alvo de "De Dentro"
export function analyzeConditionalComposition(draws: Draw[], targetInsideCount: number) {
  const WINDOW = 10;
  const relevantDraws: { draw: Draw; delays: (number | string)[] }[] = [];

  // 1. Filtrar sorteios com a quantidade alvo de "Inside"
  for (let i = WINDOW; i < draws.length; i++) {
    const comp = calculateDelayComposition(draws, i);
    const insideCount = comp.filter((v) => typeof v === "number").length;

    if (insideCount === targetInsideCount) {
      relevantDraws.push({ draw: draws[i], delays: comp });
    }
  }

  const totalFound = relevantDraws.length;
  if (totalFound === 0) return { totalFound: 0, delayStats: [] };

  // 2. Calcular frequencia de presenca de cada atraso
  // Ex: Delay 1 apareceu em 90% dos sorteios filtrados
  const delayCounts: Record<number, number> = {};

  relevantDraws.forEach((item) => {
    const uniqueDelays = new Set(
      item.delays.filter((d) => typeof d === "number")
    );
    uniqueDelays.forEach((d) => {
      delayCounts[d as number] = (delayCounts[d as number] || 0) + 1;
    });
  });

  const delayStats = Object.entries(delayCounts)
    .map(([delay, count]) => ({
      delay: Number(delay),
      count,
      percentage: (count / totalFound) * 100,
    }))
    .sort((a, b) => b.percentage - a.percentage);

  return {
    totalFound,
    percentageOfTotal: (totalFound / (draws.length - WINDOW)) * 100,
    delayStats,
  };
}

// Calcula estatisticas globais de recorrencia e RANKING de TEMPLATES
export function calculateRecurrenceStats(draws: Draw[]) {
    const WINDOW = 10;
    const stats: Record<string, number> = {};
    const templateCounts: Record<string, number> = {};

    for (let k = 1; k <= WINDOW; k++) stats[`Atraso ${k}`] = 0;
    stats["FORA"] = 0;

    let analyzedCount = 0;
    // Novo: Armazenar indices de ocorrencia para calcular consistencia
    const templateIndices: Record<string, number[]> = {};

    for (let i = WINDOW; i < draws.length; i++) {
      const composition = calculateDelayComposition(draws, i);
      const template = identifyTemplate(composition);

      // Stats individuais
      composition.forEach((val) => {
        const key = val === "F" ? "FORA" : `Atraso ${val}`;
        stats[key]++;
      });

      // Template logic
      templateCounts[template] = (templateCounts[template] || 0) + 1;
      if (!templateIndices[template]) templateIndices[template] = [];
      templateIndices[template].push(i);

      analyzedCount++;
    }

    const delayResults: Record<
      string,
      { count: number; avg: number; everyX: number }
    > = {};
    Object.keys(stats).forEach((key) => {
      const count = stats[key];
      const avg = count / analyzedCount;
      delayResults[key] = { count, avg, everyX: avg > 0 ? 1 / avg : 0 };
    });

    const totalDraws = draws.length;

    // Ranking de Templates
    const templateRanking = Object.entries(templateCounts)
      .map(([name, count]) => {
        const freq = (count / analyzedCount) * 100;
        const avgExpected = analyzedCount / count;

        // Calculo de consistencia (mesma logica do ClusterEngine)
        const indices = templateIndices[name];
        let sumIntervals = 0;
        for (let i = 1; i < indices.length; i++) {
          sumIntervals += indices[i] - indices[i - 1];
        }
        const avgRealSpacing = count > 1 ? sumIntervals / (count - 1) : 0;

        let confidence = 0;
        if (count > 1 && avgRealSpacing > 0) {
          const consistency =
            Math.min(avgRealSpacing, avgExpected) /
            Math.max(avgRealSpacing, avgExpected);
          confidence = Math.round(consistency * 100);
        }

        const currentDelay = totalDraws - 1 - indices[indices.length - 1];

        // Tiers baseados em contagem e raridade historica observada (Refinado Fase 4)
        // Meta: Ouro ~30%, Prata ~24%, Bronze ~18% (acumulado ~72%)
        let classification = "Raríssimo";
        if (count >= 5) classification = "Ouro";
        else if (count >= 3) classification = "Prata";
        else if (count >= 2) classification = "Bronze";
        else classification = "Raro"; // 1 ocorrencia

        return {
          name,
          count,
          freqValue: freq,
          freq: freq.toFixed(2) + "%",
          everyX: avgExpected.toFixed(1),
          classification,
          expectedInterval: avgExpected,
          avgRealSpacing,
          currentDelay,
          confidence,
        };
      })
      .sort((a, b) => b.count - a.count);

    return {
      delays: delayResults,
      templates: templateRanking,
      saturation: (Object.keys(templateCounts).length / 8008) * 100
    };
  }
