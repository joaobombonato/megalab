
// Verification script for Atomic Pattern Analysis
// We need to copy the logic since we can't import TS easily in this env without config
interface Draw {
    concurso: number;
    dezenas: number[];
}

function calculateDelayComposition(draws: Draw[], index: number): (number | string)[] {
    if (index === 0) return Array(6).fill('F');
    const currentDraw = draws[index];
    const WINDOW = 10;
    const start = Math.max(0, index - WINDOW);
    const previousDraws = draws.slice(start, index);
    
    return currentDraw.dezenas.map(num => {
      for (let i = previousDraws.length - 1; i >= 0; i--) {
        if (previousDraws[i].dezenas.includes(num)) {
          return previousDraws.length - i;
        }
      }
      return 'F';
    });
}

function analyzeAtomicPatterns(draws: Draw[]) {
    const WINDOW = 10;
    const stats: Record<string, number> = {};
    const totalAnalyzed = draws.length - WINDOW;

    for (let i = WINDOW; i < draws.length; i++) {
      const comp = calculateDelayComposition(draws, i);
      const counts: Record<number, number> = {};
      comp.forEach(val => {
        if (typeof val === 'number') {
          counts[val] = (counts[val] || 0) + 1;
        }
      });

      Object.entries(counts).forEach(([delay, count]) => {
          const key = `${count}_de_${delay}`;
          stats[key] = (stats[key] || 0) + 1;
      });
    }

    return Object.entries(stats)
      .map(([key, count]) => {
          const [qtd, delay] = key.split('_de_').map(Number);
          return {
              key,
              qtd,
              delay,
              count,
              frequency: Math.round(totalAnalyzed / count),
              percentage: (count / totalAnalyzed) * 100
          };
      })
      .sort((a, b) => b.count - a.count);
}

async function run() {
    try {
        console.log("Fetching data...");
        const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena');
        const data = await response.json();
        const draws: Draw[] = data.map((d: any) => ({
            concurso: d.concurso,
            dezenas: d.dezenas.map((n: string) => parseInt(n)).sort((a: number, b: number) => a - b)
        })).sort((a: Draw, b: Draw) => a.concurso - b.concurso);

        console.log(`Analyzing ${draws.length} draws...`);
        const results = analyzeAtomicPatterns(draws);

        console.log("\n=== TOP 15 SIMPLE EVENTS ===");
        results.slice(0, 15).forEach((r, i) => {
            console.log(`${i+1}. ${r.qtd} número(s) de ${r.delay} jg atrás: ${r.percentage.toFixed(2)}% (1 a cada ${r.frequency})`);
        });

    } catch (e) {
        console.error(e);
    }
}

run();
