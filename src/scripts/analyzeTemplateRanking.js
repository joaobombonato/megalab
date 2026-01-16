/**
 * ANÁLISE DE RANKING DE TEMPLATES (Modelos de Composição)
 * 
 * Objetivo: Determinar se Templates devem usar Tiers O+P+B ou apenas Alertas
 * 
 * Execução: node src/scripts/analyzeTemplateRanking.js
 */

async function fetchDraws() {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map(d => ({ 
        concurso: d.concurso,
        dezenas: d.dezenas.map(Number).sort((a, b) => a - b) 
    }));
}

function calculateDelayComposition(draws, index) {
    const currentDraw = draws[index];
    const composition = currentDraw.dezenas.map(num => {
        // Procurar nos últimos 10 sorteios
        for (let i = 1; i <= 10 && index - i >= 0; i++) {
            if (draws[index - i].dezenas.includes(num)) {
                return i; // Atraso
            }
        }
        return 'F'; // Fora dos últimos 10
    });
    return composition;
}

function identifyTemplate(composition) {
    // Contar ocorrências de cada valor
    const counts = {};
    composition.forEach(v => {
        const key = String(v);
        counts[key] = (counts[key] || 0) + 1;
    });
    
    // Ordenar por valor (numérico primeiro, depois 'F')
    const sorted = Object.entries(counts).sort((a, b) => {
        const aNum = a[0] === 'F' ? 999 : parseInt(a[0]);
        const bNum = b[0] === 'F' ? 999 : parseInt(b[0]);
        return aNum - bNum;
    });
    
    // Formatar como "Xde0+Yde1+..."
    return sorted.map(([val, count]) => `${count}de${val}`).join('+');
}

async function run() {
    console.log('Carregando dados da Mega-Sena...');
    const draws = await fetchDraws();
    console.log('Total de sorteios: ' + draws.length);
    
    // Analisar templates a partir do sorteio 100 (para ter histórico)
    const templates = {};
    const history = [];
    
    for (let i = 100; i < draws.length; i++) {
        const composition = calculateDelayComposition(draws, i);
        const template = identifyTemplate(composition);
        templates[template] = (templates[template] || 0) + 1;
        history.push(template);
    }
    
    const total = history.length;
    const observed = Object.keys(templates).length;
    
    // Ordenar por frequência
    const sorted = Object.entries(templates).sort((a, b) => b[1] - a[1]);
    
    console.log('\n' + '='.repeat(100));
    console.log('ANÁLISE DE TEMPLATES (Modelos de Composição)');
    console.log('='.repeat(100));
    console.log('Sorteios analisados: ' + total);
    console.log('Templates distintos observados: ' + observed);
    console.log('');
    
    // Calcular distribuição acumulada
    let cumulative = 0;
    let cut40 = 0, cut70 = 0, cut90 = 0, cut98 = 0;
    const distribution = [];
    
    sorted.forEach(([key, count], idx) => {
        cumulative += count;
        const pct = count / total * 100;
        const cumPct = cumulative / total * 100;
        
        if (cumPct <= 40 || cut40 === 0) cut40 = idx + 1;
        if (cumPct <= 70 || cut70 === 0) cut70 = idx + 1;
        if (cumPct <= 90 || cut90 === 0) cut90 = idx + 1;
        if (cumPct <= 98 || cut98 === 0) cut98 = idx + 1;
        
        distribution.push({ rank: idx + 1, key, count, pct, cumPct });
    });
    
    // Corrigir cortes
    distribution.forEach((d, i) => {
        if (d.cumPct <= 40) cut40 = i + 1;
        if (d.cumPct <= 70) cut70 = i + 1;
        if (d.cumPct <= 90) cut90 = i + 1;
        if (d.cumPct <= 98) cut98 = i + 1;
    });
    
    console.log('PROPOSTA DE TIERS (baseado em cobertura acumulada):');
    console.log('');
    console.log('  OURO:      Top ' + cut40 + ' templates -> ~' + distribution[cut40-1]?.cumPct.toFixed(1) + '% cobertura');
    console.log('  PRATA:     Top ' + cut70 + ' templates -> ~' + distribution[cut70-1]?.cumPct.toFixed(1) + '% cobertura');
    console.log('  BRONZE:    Top ' + cut90 + ' templates -> ~' + distribution[cut90-1]?.cumPct.toFixed(1) + '% cobertura');
    console.log('  RARO:      Top ' + cut98 + ' templates -> ~' + distribution[cut98-1]?.cumPct.toFixed(1) + '% cobertura');
    console.log('  RARISSIMO: Restante (' + (observed - cut98) + ' templates)');
    console.log('');
    
    // Mostrar top 30 templates
    console.log('TOP 30 TEMPLATES:');
    console.log('Rank | Template                           | Count | %     | Acumulado | Tier');
    console.log('-----|-----------------------------------|-------|-------|-----------|------');
    
    distribution.slice(0, 30).forEach(d => {
        let tier = 'RARO';
        if (d.rank <= cut40) tier = 'OURO';
        else if (d.rank <= cut70) tier = 'PRATA';
        else if (d.rank <= cut90) tier = 'BRONZE';
        else if (d.rank <= cut98) tier = 'RARO';
        else tier = 'RARISSIMO';
        
        console.log(
            String(d.rank).padStart(4) + ' | ' +
            d.key.padEnd(35) + ' | ' +
            String(d.count).padStart(5) + ' | ' +
            d.pct.toFixed(1).padStart(5) + ' | ' +
            d.cumPct.toFixed(1).padStart(8) + '% | ' +
            tier
        );
    });
    
    // Conclusão
    console.log('\n' + '='.repeat(100));
    console.log('CONCLUSÃO');
    console.log('='.repeat(100));
    
    const concentracao = distribution[9]?.cumPct || 0; // Top 10 cobertura
    
    if (observed <= 100 && concentracao >= 50) {
        console.log('✅ RECOMENDAÇÃO: Usar TIERS O+P+B');
        console.log('   - Poucos templates distintos (' + observed + ')');
        console.log('   - Top 10 cobre ' + concentracao.toFixed(1) + '% dos casos');
        console.log('   - Alta concentração permite filtragem efetiva');
    } else if (observed > 100 && concentracao < 30) {
        console.log('⚠️ RECOMENDAÇÃO: Usar apenas ALERTAS');
        console.log('   - Muitos templates distintos (' + observed + ')');
        console.log('   - Baixa concentração (' + concentracao.toFixed(1) + '%)');
        console.log('   - Alertar apenas quando template atrasado');
    } else {
        console.log('🔶 ANÁLISE MANUAL NECESSÁRIA');
        console.log('   - Templates: ' + observed);
        console.log('   - Concentração Top 10: ' + concentracao.toFixed(1) + '%');
    }
}

run().catch(console.error);
