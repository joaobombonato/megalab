/**
 * Script para analisar extremos reais de somatória e cobertura de alertas
 * Executa: npx ts-node src/scripts/analyzeSumRanges.ts
 */

interface Draw {
    concurso: number;
    dezenas: number[];
}

async function fetchDraws(): Promise<Draw[]> {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map((d: any) => ({
        concurso: d.concurso,
        dezenas: d.dezenas.map(Number).sort((a: number, b: number) => a - b)
    }));
}

async function analyzeSumRanges() {
    console.log('🔬 Análise de Faixas de Somatória\n');
    console.log('='.repeat(60));
    
    const draws = await fetchDraws();
    console.log(`\n📊 Total de sorteios: ${draws.length}\n`);
    
    // Calcular todas as somas
    const sums = draws.map(d => d.dezenas.reduce((a, b) => a + b, 0));
    const sorted = [...sums].sort((a, b) => a - b);
    
    // Extremos REAIS
    const minReal = Math.min(...sums);
    const maxReal = Math.max(...sums);
    console.log(`📍 Extremos REAIS: ${minReal} - ${maxReal}`);
    console.log(`📍 Faixas atuais usam: 21-131 e 234-345\n`);
    
    // Distribuição atual (6 faixas)
    const ranges = [
        { name: '21-131', min: 21, max: 131, type: 'RARO' },
        { name: '132-154', min: 132, max: 154, type: 'REC' },
        { name: '155-183', min: 155, max: 183, type: 'REC' },
        { name: '184-210', min: 184, max: 210, type: 'REC' },
        { name: '211-233', min: 211, max: 233, type: 'REC' },
        { name: '234-345', min: 234, max: 345, type: 'RARO' }
    ];
    
    console.log('┌────────────┬───────┬─────────┬──────────┐');
    console.log('│ Faixa      │ Count │ %       │ Tipo     │');
    console.log('├────────────┼───────┼─────────┼──────────┤');
    
    let recTotal = 0, raroTotal = 0;
    
    ranges.forEach(r => {
        const count = sums.filter(s => s >= r.min && s <= r.max).length;
        const pct = ((count / draws.length) * 100).toFixed(1);
        console.log(`│ ${r.name.padEnd(10)} │ ${String(count).padStart(5)} │ ${pct.padStart(6)}% │ ${r.type.padEnd(8)} │`);
        if (r.type === 'REC') recTotal += count;
        else raroTotal += count;
    });
    
    console.log('└────────────┴───────┴─────────┴──────────┘\n');
    
    console.log(`✅ Recomendados: ${recTotal} (${((recTotal/draws.length)*100).toFixed(1)}%)`);
    console.log(`⚠️  Raros: ${raroTotal} (${((raroTotal/draws.length)*100).toFixed(1)}%)\n`);
    
    // Simular alertas de atraso para raros
    console.log('='.repeat(60));
    console.log('📢 SIMULAÇÃO DE ALERTAS DE ATRASO PARA RAROS\n');
    
    const threshold = 1.5; // Considerar "atrasado" se > 1.5x média de intervalo
    
    ['21-131', '234-345'].forEach(rangeName => {
        const range = ranges.find(r => r.name === rangeName)!;
        const indices: number[] = [];
        
        draws.forEach((d, idx) => {
            const sum = d.dezenas.reduce((a, b) => a + b, 0);
            if (sum >= range.min && sum <= range.max) {
                indices.push(idx);
            }
        });
        
        if (indices.length < 2) {
            console.log(`${rangeName}: Poucos dados para análise`);
            return;
        }
        
        const intervals: number[] = [];
        for (let i = 1; i < indices.length; i++) {
            intervals.push(indices[i] - indices[i-1]);
        }
        
        const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        const currentDelay = draws.length - 1 - indices[indices.length - 1];
        
        let savedByAlert = 0;
        for (let i = 1; i < indices.length; i++) {
            const delay = indices[i] - indices[i-1];
            if (delay > avgInterval * threshold) {
                savedByAlert++;
            }
        }
        
        console.log(`📍 Faixa ${rangeName}:`);
        console.log(`   - Ocorrências: ${indices.length}`);
        console.log(`   - Intervalo médio: ${avgInterval.toFixed(1)} sorteios`);
        console.log(`   - Atraso atual: ${currentDelay} sorteios`);
        console.log(`   - "Salvos" por alerta (>${threshold}x média): ${savedByAlert}/${indices.length} (${((savedByAlert/indices.length)*100).toFixed(0)}%)`);
        console.log('');
    });
    
    // Faixas com extremos REAIS ajustados
    console.log('='.repeat(60));
    console.log('🎯 EXTREMOS REAIS E PERCENTIS\n');
    
    const p5 = sorted[Math.floor(0.05 * draws.length)];
    const p10 = sorted[Math.floor(0.10 * draws.length)];
    const p90 = sorted[Math.floor(0.90 * draws.length)];
    const p95 = sorted[Math.floor(0.95 * draws.length)];
    
    console.log(`Mínimo real: ${minReal}`);
    console.log(`Máximo real: ${maxReal}`);
    console.log(`P5: ${p5}, P10: ${p10}, P90: ${p90}, P95: ${p95}\n`);
    
    console.log('Sugestão de faixas ajustadas com extremos REAIS:');
    console.log(`  RARO baixo: ${minReal}-${p10-1}`);
    console.log(`  RECOMENDADOS: ${p10}-${p90}`);
    console.log(`  RARO alto: ${p90+1}-${maxReal}`);
}

analyzeSumRanges().catch(console.error);
