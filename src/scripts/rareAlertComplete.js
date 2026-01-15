/**
 * ANÁLISE COMPLETA: PRECISÃO + COBERTURA DE ALERTAS RAROS
 * 
 * Precisão: Quando alerta ativo, quantas vezes acerta? (menos alertas falsos)
 * Cobertura: Dos sorteios com raro, quantos tinham alerta ativo? (recuperação)
 * 
 * Execução: node src/scripts/rareAlertComplete.js
 */

const PATTERN_CONFIGS = {
    odds: { recommended: [2, 3, 4], extra: [1, 5] },
    primes: { recommended: [1, 2, 3], extra: [0, 4] },
    mult3: { recommended: [1, 2, 3], extra: [0, 4] },
    frame: { recommended: [2, 3, 4], extra: [1, 5] },
    repeated: { recommended: [0, 1], extra: [2] },
    zeros: { recommended: [0, 1], extra: [2] },
    sameEnding3: { recommended: [0], extra: [1] },
    consecutive: { recommended: [0, 1], extra: [2] },
    emptyCols: { recommended: [4, 5, 6], extra: [7] },
    emptyQuads: { recommended: [0, 1], extra: [2] },
};

const PRIMES_SET = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI_SET = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);
const MULT3_SET = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);
const FRAME_SET = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);

async function fetchDraws() {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map(d => ({
        dezenas: d.dezenas.map(Number).sort((a, b) => a - b)
    }));
}

function calculateValue(key, numbers, prevNumbers = []) {
    switch (key) {
        case 'odds': return numbers.filter(n => n % 2 !== 0).length;
        case 'primes': return numbers.filter(n => PRIMES_SET.has(n)).length;
        case 'mult3': return numbers.filter(n => MULT3_SET.has(n)).length;
        case 'frame': return numbers.filter(n => FRAME_SET.has(n)).length;
        case 'repeated': return numbers.filter(n => prevNumbers.includes(n)).length;
        case 'zeros': return numbers.filter(n => n % 10 === 0).length;
        case 'sameEnding3': {
            const endings = {};
            numbers.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            return Object.values(endings).filter(c => c >= 3).length;
        }
        case 'consecutive': {
            let count = 0;
            for (let i = 1; i < numbers.length; i++) {
                if (numbers[i] - numbers[i-1] === 1) count++;
            }
            return count;
        }
        case 'emptyCols': {
            const usedCols = new Set(numbers.map(n => n % 10));
            return 10 - usedCols.size;
        }
        case 'emptyQuads': {
            const getQuad = (n) => {
                const row = Math.floor((n-1)/10);
                const col = (n-1) % 10;
                if (row < 3 && col < 5) return 0;
                if (row < 3 && col >= 5) return 1;
                if (row >= 3 && col < 5) return 2;
                return 3;
            };
            const usedQuads = new Set(numbers.map(n => getQuad(n)));
            return 4 - usedQuads.size;
        }
        default: return 0;
    }
}

async function analyzeComplete() {
    console.log('Carregando dados da API...');
    const draws = await fetchDraws();
    console.log(`\n=== ANALISE COMPLETA: PRECISAO + COBERTURA ===`);
    console.log(`Total de sorteios: ${draws.length}\n`);

    const thresholdMultipliers = [1, 1.5, 2, 3, 4];
    const keysToAnalyze = ['odds', 'primes', 'mult3', 'frame', 'repeated', 'zeros', 'sameEnding3', 'consecutive', 'emptyCols', 'emptyQuads'];

    // Resultados agregados por threshold
    const aggregated = {};
    thresholdMultipliers.forEach(m => {
        aggregated[m] = { 
            alertsTotal: 0,      // Total de sorteios com alerta ativo
            hitsWithAlert: 0,    // Acertos quando alerta ativo (para precisao)
            totalRareOccurrences: 0,  // Total de sorteios com valor raro
            rareWithAlert: 0     // Sorteios com raro E alerta ativo (para cobertura)
        };
    });

    for (const key of keysToAnalyze) {
        const config = PATTERN_CONFIGS[key];
        if (!config || config.extra.length === 0) continue;

        for (const targetValue of config.extra) {
            // Calcular média de intervalo
            const intervals = [];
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
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;

            // Simular alertas para cada threshold
            for (const mult of thresholdMultipliers) {
                let currentDelay = 0;
                
                for (let i = 100; i < draws.length; i++) {
                    const prevNumbers = i > 0 ? draws[i-1].dezenas : [];
                    const val = calculateValue(key, draws[i].dezenas, prevNumbers);
                    
                    const alertActive = currentDelay > avgInterval * mult;
                    const isRare = val === targetValue;
                    
                    if (alertActive) {
                        aggregated[mult].alertsTotal++;
                        if (isRare) aggregated[mult].hitsWithAlert++;
                    }
                    
                    if (isRare) {
                        aggregated[mult].totalRareOccurrences++;
                        if (alertActive) aggregated[mult].rareWithAlert++;
                        currentDelay = 0;
                    } else {
                        currentDelay++;
                    }
                }
            }
        }
    }

    // Calcular métricas
    console.log('='.repeat(100));
    console.log('RESUMO POR THRESHOLD');
    console.log('='.repeat(100));
    console.log(`
  Threshold | Precisao      | Cobertura     | Alertas Ativos | Sorteios Raros
  ----------|---------------|---------------|----------------|---------------`);

    for (const mult of thresholdMultipliers) {
        const a = aggregated[mult];
        const precisao = a.alertsTotal > 0 ? (a.hitsWithAlert / a.alertsTotal * 100) : 0;
        const cobertura = a.totalRareOccurrences > 0 ? (a.rareWithAlert / a.totalRareOccurrences * 100) : 0;
        
        console.log(
            `  ${mult}x media  | ${precisao.toFixed(1).padStart(10)}%  | ${cobertura.toFixed(1).padStart(10)}%  | ${String(a.alertsTotal).padStart(14)} | ${String(a.totalRareOccurrences).padStart(14)}`
        );
    }

    console.log('');
    console.log('='.repeat(100));
    console.log('EXPLICACAO DAS METRICAS:');
    console.log('');
    console.log('  PRECISAO: Quando o alerta esta ativo, qual a chance de acertar?');
    console.log('            Formula: Acertos com Alerta / Total de Alertas Ativos');
    console.log('            Maior = Menos alertas falsos (mais confiavel)');
    console.log('');
    console.log('  COBERTURA: Dos sorteios que TEM valor raro, quantos tinham alerta ativo?');
    console.log('             Formula: Raros com Alerta / Total de Raros');
    console.log('             Maior = Mais sorteios recuperados (mais oportunidades)');
    console.log('');
    console.log('  TRADE-OFF: Maior threshold = Maior precisao, Menor cobertura');
    console.log('             Menor threshold = Menor precisao, Maior cobertura');
    console.log('');

    // Encontrar melhor balanço
    console.log('='.repeat(100));
    console.log('ANALISE DO TRADE-OFF');
    console.log('='.repeat(100));
    
    for (const mult of thresholdMultipliers) {
        const a = aggregated[mult];
        const precisao = a.alertsTotal > 0 ? (a.hitsWithAlert / a.alertsTotal * 100) : 0;
        const cobertura = a.totalRareOccurrences > 0 ? (a.rareWithAlert / a.totalRareOccurrences * 100) : 0;
        const balance = (precisao + cobertura) / 2; // Score simples de balanço
        
        let emoji = '';
        if (mult === 1) emoji = '🔴 Muito ruido';
        else if (mult === 1.5) emoji = '🟠 Ruido moderado';
        else if (mult === 2) emoji = '🟡 Equilibrado';
        else if (mult === 3) emoji = '🟢 Bom balanco';
        else if (mult === 4) emoji = '🔵 Alta precisao, baixa cobertura';
        
        console.log(`  ${mult}x: Precisao ${precisao.toFixed(1)}% + Cobertura ${cobertura.toFixed(1)}% = Score ${balance.toFixed(1)} ${emoji}`);
    }
}

analyzeComplete().catch(console.error);
