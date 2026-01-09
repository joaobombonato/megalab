import { DataService } from './src/services/api';
import { StatsEngine } from './src/core/stats';

async function analyze() {
    const draws = await DataService.getDraws();
    const stats = StatsEngine.calculateRecurrenceStats(draws);
    const ranking = stats.templates;

    const simples = ranking.filter(t => !t.name.includes('+') && t.name !== "Somente números de fora");
    const compostos = ranking.filter(t => t.name.includes('+'));
    const fora = ranking.filter(t => t.name === "Somente números de fora");

    console.log(`Total de Hipóteses: ${ranking.length}`);
    console.log(`Templates Simples (ex: "1 de 2"): ${simples.length}`);
    console.log(`Templates Compostos (ex: "1 de 1 + 1 de 2"): ${compostos.length}`);
    console.log(`Template 'Somente fora': ${fora.length}`);

    console.log("\nTop 5 Simples:");
    simples.slice(0, 5).forEach(t => console.log(`${t.name}: ${t.count}x (${t.freq})`));
}

analyze();
