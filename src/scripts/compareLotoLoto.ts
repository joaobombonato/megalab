/**
 * Script para comparar estrutura HÍBRIDA vs LOTOLOTO
 * Executa: npx ts-node src/scripts/compareLotoLoto.ts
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
    
    console.log('┌────────────┬───────┬─────────┬──────────┐');
    console.log('│ Faixa      │ Count │ %       │ Tipo     │');
    console.log('├────────────┼───────┼─────────┼──────────┤');
    
    ranges.forEach(r => {
        const count = sums.filter(s => s >= r.min && s <= r.max).length;
        const pct = ((count / draws.length) * 100).toFixed(1);
        console.log(`│ ${r.name.padEnd(10)} │ ${String(count).padStart(5)} │ ${pct.padStart(6)}% │ ${r.type.padEnd(8)} │`);
        
        if (r.type === 'REC') recTotal += count;
        else raroTotal += count;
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
    console.log(`   Recomendados: ${recTotal} (${((recTotal/draws.length)*100).toFixed(1)}%)`);
    console.log(`   Raros: ${raroTotal} (${((raroTotal/draws.length)*100).toFixed(1)}%)`);
    console.log(`   🚨 Raros "salvos" por alerta: ${totalSaved}/${totalRaro} (${savedPct}%)`);
    
    return { recTotal, raroTotal, totalSaved, totalRaro, recPct: ((recTotal/draws.length)*100), raroPct: ((raroTotal/draws.length)*100), savedPct: totalRaro > 0 ? (totalSaved/totalRaro)*100 : 0 };
}

async function compareLotoLoto() {
    console.log('🔬 Comparação: HÍBRIDA vs LOTOLOTO\n');
    
    const draws = await fetchDraws();
    console.log(`📊 Total de sorteios: ${draws.length}`);
    
    // ESTRUTURA HÍBRIDA (atual)
    const rangesHibrida: RangeConfig[] = [
        { name: '66-119', min: 66, max: 119, type: 'RARO' },
        { name: '120-149', min: 120, max: 149, type: 'REC' },
        { name: '150-179', min: 150, max: 179, type: 'REC' },
        { name: '180-209', min: 180, max: 209, type: 'REC' },
        { name: '210-239', min: 210, max: 239, type: 'REC' },
        { name: '240-331', min: 240, max: 331, type: 'RARO' }
    ];
    
    // ESTRUTURA LOTOLOTO (sugerida pelo usuário)
    // Assumindo que as faixas extremas são RARO e as centrais são REC
    const rangesLotoLoto: RangeConfig[] = [
        { name: '66-89', min: 66, max: 89, type: 'RARO' },
        { name: '90-114', min: 90, max: 114, type: 'RARO' },
        { name: '115-133', min: 115, max: 133, type: 'REC' },
        { name: '134-174', min: 134, max: 174, type: 'REC' },
        { name: '175-215', min: 175, max: 215, type: 'REC' },
        { name: '216-250', min: 216, max: 250, type: 'REC' },
        { name: '251-266', min: 251, max: 266, type: 'RARO' },
        { name: '267-331', min: 267, max: 331, type: 'RARO' }
    ];
    
    // LOTOLOTO v2 - Considerando 90-114 e 251-266 como os únicos RAROS 
    // (as faixas do site parecem indicar isso)
    const rangesLotoLotoV2: RangeConfig[] = [
        { name: '66-89', min: 66, max: 89, type: 'RARO' },
        { name: '90-114', min: 90, max: 114, type: 'RARO' },
        { name: '115-133', min: 115, max: 133, type: 'REC' },
        { name: '134-174', min: 134, max: 174, type: 'REC' },
        { name: '175-215', min: 175, max: 215, type: 'REC' },
        { name: '216-250', min: 216, max: 250, type: 'REC' },
        { name: '251-331', min: 251, max: 331, type: 'RARO' }
    ];
    
    const resultHibrida = analyzeRanges(draws, rangesHibrida, 'ESTRUTURA HÍBRIDA (atual)');
    const resultLotoLoto = analyzeRanges(draws, rangesLotoLotoV2, 'ESTRUTURA LOTOLOTO (7 faixas)');
    
    console.log('\n' + '='.repeat(60));
    console.log('🏆 COMPARATIVO FINAL');
    console.log('='.repeat(60));
    console.log('┌──────────────┬───────────┬───────────┬───────────┬────────┐');
    console.log('│ Estrutura    │ Rec %     │ Raro %    │ Salvos %  │ Faixas │');
    console.log('├──────────────┼───────────┼───────────┼───────────┼────────┤');
    console.log(`│ HÍBRIDA      │ ${resultHibrida.recPct.toFixed(1).padStart(7)}% │ ${resultHibrida.raroPct.toFixed(1).padStart(7)}% │ ${resultHibrida.savedPct.toFixed(0).padStart(7)}% │      6 │`);
    console.log(`│ LOTOLOTO     │ ${resultLotoLoto.recPct.toFixed(1).padStart(7)}% │ ${resultLotoLoto.raroPct.toFixed(1).padStart(7)}% │ ${resultLotoLoto.savedPct.toFixed(0).padStart(7)}% │      7 │`);
    console.log('└──────────────┴───────────┴───────────┴───────────┴────────┘');
    
    console.log('\n📌 ANÁLISE:');
    if (resultLotoLoto.recPct > resultHibrida.recPct) {
        console.log(`   ✅ LOTOLOTO tem MAIS cobertura recomendada (+${(resultLotoLoto.recPct - resultHibrida.recPct).toFixed(1)}%)`);
    } else {
        console.log(`   ✅ HÍBRIDA tem MAIS cobertura recomendada (+${(resultHibrida.recPct - resultLotoLoto.recPct).toFixed(1)}%)`);
    }
    
    if (resultLotoLoto.savedPct > resultHibrida.savedPct) {
        console.log(`   ✅ LOTOLOTO captura MAIS raros via alertas (+${(resultLotoLoto.savedPct - resultHibrida.savedPct).toFixed(0)}%)`);
    } else {
        console.log(`   ✅ HÍBRIDA captura MAIS raros via alertas (+${(resultHibrida.savedPct - resultLotoLoto.savedPct).toFixed(0)}%)`);
    }
}

compareLotoLoto().catch(console.error);
