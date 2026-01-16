/**
 * ANÁLISE DE SATURAÇÃO DE AGRUPAMENTOS (Duplas/Trios)
 * 
 * Objetivo: Determinar se Agrupamentos devem usar Tiers O+P+B ou apenas Alertas
 * 
 * Execução: node src/scripts/analyzeClusterSaturation.js
 */

async function fetchDraws() {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map(d => ({ 
        concurso: d.concurso,
        dezenas: d.dezenas.map(Number).sort((a, b) => a - b) 
    }));
}

function generatePairs(numbers) {
    const pairs = [];
    for (let i = 0; i < numbers.length; i++) {
        for (let j = i + 1; j < numbers.length; j++) {
            pairs.push(`${numbers[i]}-${numbers[j]}`);
        }
    }
    return pairs;
}

function generateTrios(numbers) {
    const trios = [];
    for (let i = 0; i < numbers.length; i++) {
        for (let j = i + 1; j < numbers.length; j++) {
            for (let k = j + 1; k < numbers.length; k++) {
                trios.push(`${numbers[i]}-${numbers[j]}-${numbers[k]}`);
            }
        }
    }
    return trios;
}

async function run() {
    console.log('Carregando dados da Mega-Sena...');
    const draws = await fetchDraws();
    console.log('Total de sorteios: ' + draws.length);
    
    // ========================================
    // ANÁLISE DE DUPLAS
    // ========================================
    const pairCounts = {};
    const pairHistory = [];
    
    draws.forEach((d, idx) => {
        const pairs = generatePairs(d.dezenas);
        pairs.forEach(pair => {
            pairCounts[pair] = (pairCounts[pair] || 0) + 1;
        });
    });
    
    const pairsSorted = Object.entries(pairCounts).sort((a, b) => b[1] - a[1]);
    const observedPairs = Object.keys(pairCounts).length;
    const theoreticalPairs = 60 * 59 / 2; // C(60,2) = 1770
    const saturationPairs = (observedPairs / theoreticalPairs * 100);
    
    console.log('\n' + '='.repeat(100));
    console.log('ANÁLISE DE DUPLAS');
    console.log('='.repeat(100));
    console.log('Teórico: ' + theoreticalPairs + ' duplas possíveis');
    console.log('Observado: ' + observedPairs + ' duplas distintas');
    console.log('Saturação: ' + saturationPairs.toFixed(1) + '%');
    console.log('');
    
    // Calcular cobertura acumulada de duplas
    let cumPairs = 0;
    let pairCut40 = 0, pairCut70 = 0, pairCut90 = 0;
    const totalPairOccurrences = Object.values(pairCounts).reduce((a, b) => a + b, 0);
    
    pairsSorted.forEach(([key, count], idx) => {
        cumPairs += count;
        const cumPct = cumPairs / totalPairOccurrences * 100;
        if (cumPct <= 40) pairCut40 = idx + 1;
        if (cumPct <= 70) pairCut70 = idx + 1;
        if (cumPct <= 90) pairCut90 = idx + 1;
    });
    
    console.log('Distribuição Acumulada (Duplas):');
    console.log('  Top ' + pairCut40 + ' duplas cobrem ~40%');
    console.log('  Top ' + pairCut70 + ' duplas cobrem ~70%');
    console.log('  Top ' + pairCut90 + ' duplas cobrem ~90%');
    console.log('');
    
    console.log('TOP 20 DUPLAS:');
    console.log('Rank | Dupla   | Count | %');
    console.log('-----|---------|-------|------');
    pairsSorted.slice(0, 20).forEach(([key, count], idx) => {
        const pct = count / draws.length * 100;
        console.log(
            String(idx + 1).padStart(4) + ' | ' +
            key.padEnd(7) + ' | ' +
            String(count).padStart(5) + ' | ' +
            pct.toFixed(2) + '%'
        );
    });
    
    // ========================================
    // ANÁLISE DE TRIOS
    // ========================================
    const trioCounts = {};
    
    draws.forEach(d => {
        const trios = generateTrios(d.dezenas);
        trios.forEach(trio => {
            trioCounts[trio] = (trioCounts[trio] || 0) + 1;
        });
    });
    
    const triosSorted = Object.entries(trioCounts).sort((a, b) => b[1] - a[1]);
    const observedTrios = Object.keys(trioCounts).length;
    const theoreticalTrios = 60 * 59 * 58 / 6; // C(60,3) = 34220
    const saturationTrios = (observedTrios / theoreticalTrios * 100);
    
    console.log('\n' + '='.repeat(100));
    console.log('ANÁLISE DE TRIOS');
    console.log('='.repeat(100));
    console.log('Teórico: ' + theoreticalTrios.toFixed(0) + ' trios possíveis');
    console.log('Observado: ' + observedTrios + ' trios distintos');
    console.log('Saturação: ' + saturationTrios.toFixed(1) + '%');
    console.log('');
    
    // Calcular cobertura acumulada de trios
    let cumTrios = 0;
    let trioCut40 = 0, trioCut70 = 0, trioCut90 = 0;
    const totalTrioOccurrences = Object.values(trioCounts).reduce((a, b) => a + b, 0);
    
    triosSorted.forEach(([key, count], idx) => {
        cumTrios += count;
        const cumPct = cumTrios / totalTrioOccurrences * 100;
        if (cumPct <= 40) trioCut40 = idx + 1;
        if (cumPct <= 70) trioCut70 = idx + 1;
        if (cumPct <= 90) trioCut90 = idx + 1;
    });
    
    console.log('Distribuição Acumulada (Trios):');
    console.log('  Top ' + trioCut40 + ' trios cobrem ~40%');
    console.log('  Top ' + trioCut70 + ' trios cobrem ~70%');
    console.log('  Top ' + trioCut90 + ' trios cobrem ~90%');
    console.log('');
    
    console.log('TOP 20 TRIOS:');
    console.log('Rank | Trio         | Count | %');
    console.log('-----|--------------|-------|------');
    triosSorted.slice(0, 20).forEach(([key, count], idx) => {
        const pct = count / draws.length * 100;
        console.log(
            String(idx + 1).padStart(4) + ' | ' +
            key.padEnd(12) + ' | ' +
            String(count).padStart(5) + ' | ' +
            pct.toFixed(2) + '%'
        );
    });
    
    // ========================================
    // CONCLUSÃO
    // ========================================
    console.log('\n' + '='.repeat(100));
    console.log('CONCLUSÃO');
    console.log('='.repeat(100));
    
    if (saturationPairs >= 80 && pairCut90 <= 500) {
        console.log('✅ DUPLAS: Considerar TIERS O+P+B');
        console.log('   - Saturação alta (' + saturationPairs.toFixed(1) + '%)');
        console.log('   - Top ' + pairCut90 + ' cobrem 90%');
    } else {
        console.log('⚠️ DUPLAS: Usar apenas ALERTAS');
        console.log('   - Saturação: ' + saturationPairs.toFixed(1) + '%');
        console.log('   - Precisa de ' + pairCut90 + ' duplas para cobrir 90%');
    }
    
    console.log('');
    
    if (saturationTrios >= 50 && trioCut90 <= 1000) {
        console.log('✅ TRIOS: Considerar TIERS O+P+B');
        console.log('   - Saturação alta (' + saturationTrios.toFixed(1) + '%)');
        console.log('   - Top ' + trioCut90 + ' cobrem 90%');
    } else {
        console.log('⚠️ TRIOS: Usar apenas ALERTAS');
        console.log('   - Saturação: ' + saturationTrios.toFixed(1) + '%');
        console.log('   - Precisa de ' + trioCut90 + ' trios para cobrir 90%');
        console.log('   - Muitos padrões distintos (' + observedTrios + ')');
    }
}

run().catch(console.error);
