/**
 * Script para comparar estruturas de faixas: ANTIGA vs ATUAL
 * Executa: npx ts-node src/scripts/compareSumRanges.ts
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

interface RangeConfig {
    name: string;
    min: number;
    max: number;
    type: 'REC' | 'RARO';
}

function analyzeRanges(draws: Draw[], ranges: RangeConfig[], label: string) {
    const sums = draws.map(d => d.dezenas.reduce((a, b) => a + b, 0));
    
    console.log(`\n${'='.repeat(60)}`);
    console.log(`📊 ${label}`);
    console.log('='.repeat(60));
    
    let recTotal = 0, raroTotal = 0;
    let recRanges = 0, raroRanges = 0;
    
    console.log('┌────────────┬───────┬─────────┬──────────┐');
    console.log('│ Faixa      │ Count │ %       │ Tipo     │');
    console.log('├────────────┼───────┼─────────┼──────────┤');
    
    ranges.forEach(r => {
        const count = sums.filter(s => s >= r.min && s <= r.max).length;
        const pct = ((count / draws.length) * 100).toFixed(1);
        console.log(`│ ${r.name.padEnd(10)} │ ${String(count).padStart(5)} │ ${pct.padStart(6)}% │ ${r.type.padEnd(8)} │`);
        
        if (r.type === 'REC') { recTotal += count; recRanges++; }
        else { raroTotal += count; raroRanges++; }
    });
    
    console.log('└────────────┴───────┴─────────┴──────────┘');
    
    // Alertas salvos para raros
    const threshold = 1.5;
    let totalSaved = 0, totalRaro = 0;
    
    ranges.filter(r => r.type === 'RARO').forEach(range => {
        const indices: number[] = [];
        draws.forEach((d, idx) => {
            const sum = d.dezenas.reduce((a, b) => a + b, 0);
            if (sum >= range.min && sum <= range.max) indices.push(idx);
        });
        
        if (indices.length < 2) return;
        
        const intervals: number[] = [];
        for (let i = 1; i < indices.length; i++) {
            intervals.push(indices[i] - indices[i-1]);
        }
        
        const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        
        for (let i = 1; i < indices.length; i++) {
            const delay = indices[i] - indices[i-1];
            if (delay > avgInterval * threshold) totalSaved++;
        }
        totalRaro += indices.length;
    });
    
    const savedPct = totalRaro > 0 ? ((totalSaved / totalRaro) * 100).toFixed(0) : '0';
    
    console.log(`\n📈 RESUMO:`);
    console.log(`   Recomendados: ${recTotal} (${((recTotal/draws.length)*100).toFixed(1)}%) em ${recRanges} faixas`);
    console.log(`   Raros: ${raroTotal} (${((raroTotal/draws.length)*100).toFixed(1)}%) em ${raroRanges} faixas`);
    console.log(`   🚨 Raros "salvos" por alerta: ${totalSaved}/${totalRaro} (${savedPct}%)`);
    console.log(`   📊 Total faixas: ${ranges.length}`);
    
    return { recTotal, raroTotal, totalSaved, totalRaro, ranges: ranges.length };
}

async function compareSumRanges() {
    console.log('🔬 Comparação de Estruturas de Faixas de Somatória\n');
    
    const draws = await fetchDraws();
    console.log(`📊 Total de sorteios: ${draws.length}`);
    
    // ESTRUTURA ANTIGA (original do projeto)
    const rangesAntiga: RangeConfig[] = [
        { name: '66-89', min: 66, max: 89, type: 'RARO' },
        { name: '90-119', min: 90, max: 119, type: 'RARO' },
        { name: '120-149', min: 120, max: 149, type: 'REC' },
        { name: '150-179', min: 150, max: 179, type: 'REC' },
        { name: '180-209', min: 180, max: 209, type: 'REC' },
        { name: '210-239', min: 210, max: 239, type: 'REC' },
        { name: '240-269', min: 240, max: 269, type: 'RARO' },
        { name: '270-331', min: 270, max: 331, type: 'RARO' }
    ];
    
    // ESTRUTURA ATUAL (com extremos reais)
    const rangesAtual: RangeConfig[] = [
        { name: '66-131', min: 66, max: 131, type: 'RARO' },
        { name: '132-154', min: 132, max: 154, type: 'REC' },
        { name: '155-183', min: 155, max: 183, type: 'REC' },
        { name: '184-210', min: 184, max: 210, type: 'REC' },
        { name: '211-233', min: 211, max: 233, type: 'REC' },
        { name: '234-331', min: 234, max: 331, type: 'RARO' }
    ];
    
    // ESTRUTURA HÍBRIDA (melhor dos dois mundos?)
    const rangesHibrida: RangeConfig[] = [
        { name: '66-119', min: 66, max: 119, type: 'RARO' },
        { name: '120-149', min: 120, max: 149, type: 'REC' },
        { name: '150-179', min: 150, max: 179, type: 'REC' },
        { name: '180-209', min: 180, max: 209, type: 'REC' },
        { name: '210-239', min: 210, max: 239, type: 'REC' },
        { name: '240-331', min: 240, max: 331, type: 'RARO' }
    ];
    
    const resultAntiga = analyzeRanges(draws, rangesAntiga, 'ESTRUTURA ANTIGA (com extremos reais)');
    const resultAtual = analyzeRanges(draws, rangesAtual, 'ESTRUTURA ATUAL (percentis)');
    const resultHibrida = analyzeRanges(draws, rangesHibrida, 'ESTRUTURA HÍBRIDA');
    
    console.log('\n' + '='.repeat(60));
    console.log('🏆 COMPARATIVO FINAL');
    console.log('='.repeat(60));
    console.log('┌──────────────┬───────────┬───────────┬───────────┬────────┐');
    console.log('│ Estrutura    │ Rec %     │ Raro %    │ Salvos %  │ Faixas │');
    console.log('├──────────────┼───────────┼───────────┼───────────┼────────┤');
    console.log(`│ Antiga       │ ${((resultAntiga.recTotal/draws.length)*100).toFixed(1).padStart(7)}% │ ${((resultAntiga.raroTotal/draws.length)*100).toFixed(1).padStart(7)}% │ ${((resultAntiga.totalSaved/resultAntiga.totalRaro)*100).toFixed(0).padStart(7)}% │ ${String(resultAntiga.ranges).padStart(6)} │`);
    console.log(`│ Atual        │ ${((resultAtual.recTotal/draws.length)*100).toFixed(1).padStart(7)}% │ ${((resultAtual.raroTotal/draws.length)*100).toFixed(1).padStart(7)}% │ ${((resultAtual.totalSaved/resultAtual.totalRaro)*100).toFixed(0).padStart(7)}% │ ${String(resultAtual.ranges).padStart(6)} │`);
    console.log(`│ Híbrida      │ ${((resultHibrida.recTotal/draws.length)*100).toFixed(1).padStart(7)}% │ ${((resultHibrida.raroTotal/draws.length)*100).toFixed(1).padStart(7)}% │ ${((resultHibrida.totalSaved/resultHibrida.totalRaro)*100).toFixed(0).padStart(7)}% │ ${String(resultHibrida.ranges).padStart(6)} │`);
    console.log('└──────────────┴───────────┴───────────┴───────────┴────────┘');
}

compareSumRanges().catch(console.error);
