/**
 * ANÁLISE DE ALERTAS: Recomendados vs Raros
 * 
 * Objetivo: Comparar a efetividade dos alertas para valores recomendados vs raros
 * e propor um novo critério de acionamento para raros (ex: 2x a média ao invés de 1x)
 * 
 * Execução: npx ts-node src/scripts/rareAlertAnalysis.ts
 */

const fs = require('fs');
const path = require('path');

// Configurações de padrões
const PATTERN_CONFIGS: Record<string, { recommended: number[], extra: number[] }> = {
    odds: { recommended: [2, 3, 4], extra: [1, 5] },
    primes: { recommended: [1, 2, 3], extra: [0, 4] },
    fibonacci: { recommended: [0, 1, 2], extra: [3] },
    mult3: { recommended: [1, 2, 3], extra: [0, 4] },
    frame: { recommended: [2, 3, 4], extra: [1, 5] },
    repeated: { recommended: [0, 1, 2, 3], extra: [4] },
    zeros: { recommended: [0, 1], extra: [2] },
    sameEnding: { recommended: [0, 1, 2], extra: [3] },
    consecutive: { recommended: [0, 1, 2, 3], extra: [4, 5] },
    emptyLines: { recommended: [1, 2, 3], extra: [0] },
    emptyCols: { recommended: [4, 5, 6], extra: [7] },
};

const PRIMES_SET = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI_SET = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);
const MULT3_SET = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);
const FRAME_SET = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);

function loadDraws() {
    const filePath = path.join(__dirname, '../../public/resultados.json');
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data);
}

function calculateValue(key: string, numbers: number[], prevNumbers: number[] = []): number {
    switch (key) {
        case 'odds': return numbers.filter((n: number) => n % 2 !== 0).length;
        case 'primes': return numbers.filter((n: number) => PRIMES_SET.has(n)).length;
        case 'fibonacci': return numbers.filter((n: number) => FIBONACCI_SET.has(n)).length;
        case 'mult3': return numbers.filter((n: number) => MULT3_SET.has(n)).length;
        case 'frame': return numbers.filter((n: number) => FRAME_SET.has(n)).length;
        case 'repeated': return numbers.filter((n: number) => prevNumbers.includes(n)).length;
        case 'zeros': return numbers.filter((n: number) => n % 10 === 0).length;
        case 'sameEnding': {
            const endings: Record<number, number> = {};
            numbers.forEach((n: number) => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            return Object.values(endings).filter((c: number) => c >= 2).length;
        }
        case 'consecutive': {
            let count = 0;
            for (let i = 1; i < numbers.length; i++) {
                if (numbers[i] - numbers[i-1] === 1) count++;
            }
            return count;
        }
        case 'emptyLines': {
            const usedLines = new Set(numbers.map((n: number) => Math.floor((n-1)/10)));
            return 6 - usedLines.size;
        }
        case 'emptyCols': {
            const usedCols = new Set(numbers.map((n: number) => n % 10));
            return 10 - usedCols.size;
        }
        default: return 0;
    }
}

interface AlertResult {
    key: string;
    value: number;
    isRecommended: boolean;
    isRare: boolean;
    totalOccurrences: number;
    avgInterval: number;
    alertsTriggered_1x: number;
    alertsTriggered_2x: number;
    hits_1x: number;
    hits_2x: number;
    hitRate_1x: number;
    hitRate_2x: number;
}

function analyzeAlerts() {
    const draws = loadDraws();
    console.log(`\n📊 ANÁLISE DE ALERTAS: RECOMENDADOS vs RAROS`);
    console.log(`Total de sorteios: ${draws.length}\n`);
    console.log('='.repeat(120));

    const results: AlertResult[] = [];
    const keysToAnalyze = ['odds', 'primes', 'fibonacci', 'mult3', 'frame', 'repeated', 'zeros', 'sameEnding', 'consecutive', 'emptyLines', 'emptyCols'];

    for (const key of keysToAnalyze) {
        const config = PATTERN_CONFIGS[key];
        if (!config) continue;

        const allValues = [...config.recommended, ...config.extra];
        
        for (const targetValue of allValues) {
            const isRecommended = config.recommended.includes(targetValue);
            const isRare = config.extra.includes(targetValue);
            
            // Calcular ocorrências e intervalos
            const intervals: number[] = [];
            let lastOccurrence = -1;
            
            for (let i = 0; i < draws.length; i++) {
                const prevNumbers = i > 0 ? draws[i-1].dezenas : [];
                const val = calculateValue(key, draws[i].dezenas, prevNumbers);
                
                if (val === targetValue) {
                    if (lastOccurrence >= 0) {
                        intervals.push(i - lastOccurrence);
                    }
                    lastOccurrence = i;
                }
            }

            if (intervals.length < 5) continue;

            const totalOccurrences = intervals.length;
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            
            // Simular alertas
            let alertsTriggered_1x = 0, alertsTriggered_2x = 0;
            let hits_1x = 0, hits_2x = 0;
            let currentDelay = 0;
            
            for (let i = 100; i < draws.length; i++) {
                const prevNumbers = i > 0 ? draws[i-1].dezenas : [];
                const val = calculateValue(key, draws[i].dezenas, prevNumbers);
                
                const alertActive_1x = currentDelay > avgInterval;
                const alertActive_2x = currentDelay > avgInterval * 2;
                
                if (alertActive_1x) alertsTriggered_1x++;
                if (alertActive_2x) alertsTriggered_2x++;
                
                if (val === targetValue) {
                    if (alertActive_1x) hits_1x++;
                    if (alertActive_2x) hits_2x++;
                    currentDelay = 0;
                } else {
                    currentDelay++;
                }
            }

            const hitRate_1x = alertsTriggered_1x > 0 ? (hits_1x / alertsTriggered_1x) * 100 : 0;
            const hitRate_2x = alertsTriggered_2x > 0 ? (hits_2x / alertsTriggered_2x) * 100 : 0;

            results.push({
                key, value: targetValue, isRecommended, isRare, totalOccurrences, avgInterval,
                alertsTriggered_1x, alertsTriggered_2x, hits_1x, hits_2x, hitRate_1x, hitRate_2x
            });
        }
    }

    // Separar resultados
    const recommended = results.filter(r => r.isRecommended);
    const rare = results.filter(r => r.isRare);

    console.log('\n📗 VALORES RECOMENDADOS');
    console.log('-'.repeat(110));
    console.log('Filtro          | Valor | Ocorr | Média | Alertas 1x | Hits 1x | Taxa 1x | Alertas 2x | Hits 2x | Taxa 2x');
    console.log('-'.repeat(110));
    
    for (const r of recommended.sort((a, b) => b.hitRate_1x - a.hitRate_1x)) {
        console.log(
            `${r.key.padEnd(15)} | ${String(r.value).padEnd(5)} | ${String(r.totalOccurrences).padStart(5)} | ${r.avgInterval.toFixed(1).padStart(5)} | ` +
            `${String(r.alertsTriggered_1x).padStart(10)} | ${String(r.hits_1x).padStart(7)} | ${r.hitRate_1x.toFixed(1).padStart(6)}% | ` +
            `${String(r.alertsTriggered_2x).padStart(10)} | ${String(r.hits_2x).padStart(7)} | ${r.hitRate_2x.toFixed(1).padStart(6)}%`
        );
    }

    console.log('\n📙 VALORES RAROS');
    console.log('-'.repeat(110));
    console.log('Filtro          | Valor | Ocorr | Média | Alertas 1x | Hits 1x | Taxa 1x | Alertas 2x | Hits 2x | Taxa 2x');
    console.log('-'.repeat(110));
    
    for (const r of rare.sort((a, b) => b.hitRate_1x - a.hitRate_1x)) {
        console.log(
            `${r.key.padEnd(15)} | ${String(r.value).padEnd(5)} | ${String(r.totalOccurrences).padStart(5)} | ${r.avgInterval.toFixed(1).padStart(5)} | ` +
            `${String(r.alertsTriggered_1x).padStart(10)} | ${String(r.hits_1x).padStart(7)} | ${r.hitRate_1x.toFixed(1).padStart(6)}% | ` +
            `${String(r.alertsTriggered_2x).padStart(10)} | ${String(r.hits_2x).padStart(7)} | ${r.hitRate_2x.toFixed(1).padStart(6)}%`
        );
    }

    // Resumo
    const recAvg1x = recommended.length > 0 ? recommended.reduce((a, b) => a + b.hitRate_1x, 0) / recommended.length : 0;
    const recAvg2x = recommended.length > 0 ? recommended.reduce((a, b) => a + b.hitRate_2x, 0) / recommended.length : 0;
    const rareAvg1x = rare.length > 0 ? rare.reduce((a, b) => a + b.hitRate_1x, 0) / rare.length : 0;
    const rareAvg2x = rare.length > 0 ? rare.reduce((a, b) => a + b.hitRate_2x, 0) / rare.length : 0;

    const rareTotalAlerts1x = rare.reduce((a, b) => a + b.alertsTriggered_1x, 0);
    const rareTotalAlerts2x = rare.reduce((a, b) => a + b.alertsTriggered_2x, 0);

    console.log('\n' + '='.repeat(110));
    console.log('📊 RESUMO');
    console.log('='.repeat(110));
    console.log(`
RECOMENDADOS:
  Taxa média com 1x média: ${recAvg1x.toFixed(1)}%
  Taxa média com 2x média: ${recAvg2x.toFixed(1)}%

RAROS:
  Taxa média com 1x média: ${rareAvg1x.toFixed(1)}%
  Taxa média com 2x média: ${rareAvg2x.toFixed(1)}%
  Redução de alertas (1x → 2x): ${rareTotalAlerts1x > 0 ? ((1 - rareTotalAlerts2x/rareTotalAlerts1x) * 100).toFixed(0) : 0}%
`);

    console.log('💡 RECOMENDAÇÃO:');
    if (rareAvg2x > rareAvg1x * 1.1) {
        console.log('   ✅ Para RAROS: Usar threshold de 2x a média MELHORA a taxa de acerto');
        console.log(`      Melhoria: +${(rareAvg2x - rareAvg1x).toFixed(1)} pontos percentuais`);
    } else {
        console.log('   ⚠️ Para RAROS: 2x a média reduz alertas mas não melhora taxa significativamente');
        console.log('   💡 Considerar usar 1.5x a média como compromisso');
    }
}

analyzeAlerts();
