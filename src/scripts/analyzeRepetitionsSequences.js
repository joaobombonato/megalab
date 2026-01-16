/**
 * ANÁLISE DE REPETIÇÕES E SEQUÊNCIAS (D2/D3)
 * 
 * Objetivo: Verificar se podem usar classificação O+P+B
 * 
 * Execução: node src/scripts/analyzeRepetitionsSequences.js
 */

async function fetchDraws() {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map(d => ({ 
        concurso: d.concurso,
        dezenas: d.dezenas.map(Number).sort((a, b) => a - b) 
    }));
}

function analyzePattern(name, draws, getValueFn) {
    const patterns = {};
    const history = [];
    
    for (let i = 1; i < draws.length; i++) {
        const value = getValueFn(draws, i);
        const key = String(value);
        patterns[key] = (patterns[key] || 0) + 1;
        history.push(value);
    }
    
    const total = history.length;
    const observed = Object.keys(patterns).length;
    const sorted = Object.entries(patterns).sort((a, b) => b[1] - a[1]);
    
    console.log('\n' + '='.repeat(80));
    console.log(name);
    console.log('='.repeat(80));
    console.log('Total sorteios analisados: ' + total);
    console.log('Valores distintos: ' + observed);
    console.log('');
    
    // Calcular distribuição
    let cumPct = 0;
    let cut40 = 0, cut70 = 0, cut90 = 0;
    
    console.log('Valor | Count |    %   | Acum.  | Tier');
    console.log('------|-------|--------|--------|------');
    
    sorted.forEach(([key, count], idx) => {
        const pct = count / total * 100;
        cumPct += pct;
        
        let tier = 'RARO';
        if (cumPct <= 40) { tier = 'OURO'; cut40 = idx + 1; }
        else if (cumPct <= 70) { tier = 'PRATA'; cut70 = idx + 1; }
        else if (cumPct <= 90) { tier = 'BRONZE'; cut90 = idx + 1; }
        else if (cumPct <= 98) tier = 'RARO';
        else tier = 'RARISSIMO';
        
        console.log(
            key.padStart(5) + ' | ' +
            String(count).padStart(5) + ' | ' +
            pct.toFixed(1).padStart(5) + '% | ' +
            cumPct.toFixed(1).padStart(5) + '% | ' +
            tier
        );
    });
    
    console.log('');
    console.log('Cortes sugeridos:');
    console.log('  OURO: valores até posição ' + cut40 + ' (~40%)');
    console.log('  PRATA: valores até posição ' + cut70 + ' (~70%)');
    console.log('  BRONZE: valores até posição ' + cut90 + ' (~90%)');
    
    // Conclusão
    if (observed <= 10) {
        console.log('\n✅ RECOMENDAÇÃO: PODE usar O+P+B (poucos valores: ' + observed + ')');
    } else {
        console.log('\n⚠️ RECOMENDAÇÃO: Apenas Alertas (muitos valores: ' + observed + ')');
    }
    
    return { name, observed, sorted, cut40, cut70, cut90 };
}

async function run() {
    console.log('Carregando dados da Mega-Sena...');
    const draws = await fetchDraws();
    console.log('Total de sorteios: ' + draws.length);
    
    // 1. REPETIÇÕES DO ANTERIOR
    analyzePattern('REPETIÇÕES DO ANTERIOR', draws, (draws, i) => {
        const prev = draws[i-1].dezenas;
        const curr = draws[i].dezenas;
        return curr.filter(n => prev.includes(n)).length;
    });
    
    // 2. SEQUÊNCIAS D2 (Consecutivos - diferença de 1)
    analyzePattern('SEQUÊNCIAS D2 (Consecutivos)', draws, (draws, i) => {
        const nums = draws[i].dezenas;
        let count = 0;
        for (let j = 1; j < nums.length; j++) {
            if (nums[j] - nums[j-1] === 1) count++;
        }
        return count;
    });
    
    // 3. SEQUÊNCIAS D3 (Gaps de 2 - ex: 10,12,14)
    analyzePattern('SEQUÊNCIAS D3 (Gap de 2)', draws, (draws, i) => {
        const nums = draws[i].dezenas;
        let count = 0;
        for (let j = 1; j < nums.length; j++) {
            if (nums[j] - nums[j-1] === 2) count++;
        }
        return count;
    });
    
    // 4. SEQUÊNCIAS D4 (Gaps de 3)
    analyzePattern('SEQUÊNCIAS D4 (Gap de 3)', draws, (draws, i) => {
        const nums = draws[i].dezenas;
        let count = 0;
        for (let j = 1; j < nums.length; j++) {
            if (nums[j] - nums[j-1] === 3) count++;
        }
        return count;
    });
    
    console.log('\n' + '='.repeat(80));
    console.log('RESUMO FINAL');
    console.log('='.repeat(80));
    console.log('Todos os padrões acima têm POUCOS valores distintos (<=10)');
    console.log('→ Podem ser usados com classificação O+P+B como filtros');
}

run().catch(console.error);
