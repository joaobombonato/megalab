/**
 * ANÁLISE DE COMPORTAMENTOS ATÔMICOS
 * 
 * Objetivo: Determinar se Comportamentos Atômicos devem usar Tiers O+P+B ou apenas Alertas
 * 
 * Comportamentos Atômicos = padrões individuais de cada número baseado em atraso/frequência
 * 
 * Execução: node src/scripts/analyzeAtomicBehaviors.js
 */

async function fetchDraws() {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map(d => ({ 
        concurso: d.concurso,
        dezenas: d.dezenas.map(Number).sort((a, b) => a - b) 
    }));
}

function classifyBehavior(delay, avgDelay) {
    // Classificar comportamento baseado no atraso relativo à média
    if (delay === 0) return 'REPETIU';        // Saiu no sorteio anterior
    if (delay <= avgDelay * 0.5) return 'QUENTE';      // Saiu recentemente
    if (delay <= avgDelay) return 'NORMAL';            // Dentro da média
    if (delay <= avgDelay * 1.5) return 'FRIO';        // Acima da média
    return 'ATRASADO';                                 // Muito atrasado
}

async function run() {
    console.log('Carregando dados da Mega-Sena...');
    const draws = await fetchDraws();
    console.log('Total de sorteios: ' + draws.length);
    
    // Calcular média de atraso para cada número
    const numberStats = {};
    for (let n = 1; n <= 60; n++) {
        numberStats[n] = { appearances: [], delays: [] };
    }
    
    // Registrar aparições
    draws.forEach((d, idx) => {
        d.dezenas.forEach(n => {
            numberStats[n].appearances.push(idx);
        });
    });
    
    // Calcular intervalos (delays)
    for (let n = 1; n <= 60; n++) {
        const apps = numberStats[n].appearances;
        for (let i = 1; i < apps.length; i++) {
            numberStats[n].delays.push(apps[i] - apps[i-1]);
        }
        numberStats[n].avgDelay = numberStats[n].delays.length > 0 
            ? numberStats[n].delays.reduce((a, b) => a + b, 0) / numberStats[n].delays.length 
            : 10;
        numberStats[n].count = apps.length;
        numberStats[n].lastAppearance = apps.length > 0 ? apps[apps.length - 1] : -1;
        numberStats[n].currentDelay = draws.length - 1 - numberStats[n].lastAppearance;
    }
    
    console.log('\n' + '='.repeat(100));
    console.log('ANÁLISE DE COMPORTAMENTOS ATÔMICOS');
    console.log('='.repeat(100));
    
    // ========================================
    // ANÁLISE 1: Padrões de comportamento por número
    // ========================================
    const behaviorPatterns = {};
    
    // Para cada sorteio, analisar o comportamento dos números sorteados
    for (let i = 100; i < draws.length; i++) {
        const draw = draws[i];
        const behaviors = draw.dezenas.map(n => {
            // Calcular delay no momento deste sorteio
            const prevApps = numberStats[n].appearances.filter(a => a < i);
            const delay = prevApps.length > 0 ? i - prevApps[prevApps.length - 1] : 100;
            return classifyBehavior(delay, numberStats[n].avgDelay);
        });
        
        // Contar distribuição de comportamentos
        const pattern = behaviors.sort().join('+');
        behaviorPatterns[pattern] = (behaviorPatterns[pattern] || 0) + 1;
    }
    
    const patterns = Object.entries(behaviorPatterns).sort((a, b) => b[1] - a[1]);
    const observedPatterns = patterns.length;
    const total = draws.length - 100;
    
    console.log('\nPadrões de Comportamento observados: ' + observedPatterns);
    console.log('');
    
    // Calcular cobertura
    let cum = 0;
    let cut40 = 0, cut70 = 0, cut90 = 0;
    patterns.forEach(([key, count], idx) => {
        cum += count;
        const cumPct = cum / total * 100;
        if (cumPct <= 40) cut40 = idx + 1;
        if (cumPct <= 70) cut70 = idx + 1;
        if (cumPct <= 90) cut90 = idx + 1;
    });
    
    console.log('Distribuição Acumulada:');
    console.log('  Top ' + cut40 + ' padrões cobrem ~40%');
    console.log('  Top ' + cut70 + ' padrões cobrem ~70%');
    console.log('  Top ' + cut90 + ' padrões cobrem ~90%');
    console.log('');
    
    console.log('TOP 20 PADRÕES DE COMPORTAMENTO:');
    console.log('Rank | Padrão                                    | Count | %');
    console.log('-----|-------------------------------------------|-------|------');
    
    let cumPct = 0;
    patterns.slice(0, 20).forEach(([key, count], idx) => {
        const pct = count / total * 100;
        cumPct += pct;
        console.log(
            String(idx + 1).padStart(4) + ' | ' +
            key.padEnd(41) + ' | ' +
            String(count).padStart(5) + ' | ' +
            pct.toFixed(1) + '%'
        );
    });
    
    // ========================================
    // ANÁLISE 2: Alertas por número individual
    // ========================================
    console.log('\n' + '='.repeat(100));
    console.log('ALERTAS INDIVIDUAIS (Números Atrasados)');
    console.log('='.repeat(100));
    
    // Simular alertas: quando número está acima de 1.5x sua média
    let alertasTotal = 0, acertosTotal = 0;
    
    for (let n = 1; n <= 60; n++) {
        let alertas = 0, acertos = 0;
        const avgDelay = numberStats[n].avgDelay;
        const apps = numberStats[n].appearances;
        
        for (let i = 100; i < draws.length; i++) {
            // Calcular delay atual
            const prevApps = apps.filter(a => a < i);
            const delay = prevApps.length > 0 ? i - prevApps[prevApps.length - 1] : 100;
            
            const alertActive = delay > avgDelay * 1.5;
            const isMatch = draws[i].dezenas.includes(n);
            
            if (alertActive) {
                alertas++;
                if (isMatch) acertos++;
            }
        }
        
        alertasTotal += alertas;
        acertosTotal += acertos;
    }
    
    const precisaoTotal = alertasTotal > 0 ? (acertosTotal / alertasTotal * 100) : 0;
    const ratioTotal = acertosTotal > 0 ? alertasTotal / acertosTotal : 999;
    
    console.log('\nResumo Geral de Alertas Atômicos (threshold 1.5x média):');
    console.log('  Alertas totais: ' + alertasTotal);
    console.log('  Acertos totais: ' + acertosTotal);
    console.log('  Precisão: ' + precisaoTotal.toFixed(2) + '%');
    console.log('  Ratio: ' + ratioTotal.toFixed(1));
    
    // ========================================
    // CONCLUSÃO
    // ========================================
    console.log('\n' + '='.repeat(100));
    console.log('CONCLUSÃO');
    console.log('='.repeat(100));
    
    if (observedPatterns <= 50 && cut90 <= 30) {
        console.log('✅ COMPORTAMENTOS ATÔMICOS: Considerar TIERS O+P+B');
        console.log('   - Poucos padrões (' + observedPatterns + ')');
        console.log('   - Top ' + cut90 + ' cobrem 90%');
    } else {
        console.log('⚠️ COMPORTAMENTOS ATÔMICOS: Usar apenas ALERTAS');
        console.log('   - Padrões distintos: ' + observedPatterns);
        console.log('   - Precisa de ' + cut90 + ' padrões para cobrir 90%');
        console.log('   - Ratio de alertas individuais: ' + ratioTotal.toFixed(1));
        
        if (ratioTotal <= 15) {
            console.log('\n   ✅ Alertas individuais são VIÁVEIS (ratio <= 15)');
        } else {
            console.log('\n   ⚠️ Alertas individuais têm ratio ALTO (>' + ratioTotal.toFixed(0) + ')');
            console.log('   → Considerar ajustar threshold para melhor precisão');
        }
    }
}

run().catch(console.error);
