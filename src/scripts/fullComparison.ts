/**
 * ANÁLISE COMPLETA: 3 Estruturas
 * Executa: npx ts-node src/scripts/fullComparison.ts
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

interface FullAnalysis {
    label: string;
    ranges: RangeConfig[];
    recCount: number;
    raroCount: number;
    recPct: number;
    raroPct: number;
    savedByAlert: number;
    savedPct: number;
    recPossibilities: number;
    filterPower: number;
    alertDetails: any[];
}

function analyzeStructure(draws: Draw[], ranges: RangeConfig[], label: string): FullAnalysis {
    const sums = draws.map(d => d.dezenas.reduce((a, b) => a + b, 0));
    const total = draws.length;
    
    let recCount = 0, raroCount = 0;
    
    ranges.forEach(r => {
        const count = sums.filter(s => s >= r.min && s <= r.max).length;
        if (r.type === 'REC') recCount += count;
        else raroCount += count;
    });
    
    // Alertas salvos para raros
    const threshold = 1.5;
    let totalSaved = 0, totalRaro = 0;
    const alertDetails: any[] = [];
    
    ranges.forEach(range => {
        const indices: number[] = [];
        draws.forEach((d, idx) => {
            const sum = d.dezenas.reduce((a, b) => a + b, 0);
            if (sum >= range.min && sum <= range.max) indices.push(idx);
        });
        
        if (indices.length < 2) {
            alertDetails.push({ name: range.name, type: range.type, count: indices.length, avgInterval: 0, currentDelay: 0, saved: 0 });
            return;
        }
        
        const intervals: number[] = [];
        for (let i = 1; i < indices.length; i++) {
            intervals.push(indices[i] - indices[i-1]);
        }
        
        const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        const currentDelay = total - 1 - indices[indices.length - 1];
        
        let saved = 0;
        if (range.type === 'RARO') {
            for (let i = 1; i < indices.length; i++) {
                const delay = indices[i] - indices[i-1];
                if (delay > avgInterval * threshold) saved++;
            }
            totalSaved += saved;
            totalRaro += indices.length;
        }
        
        alertDetails.push({
            name: range.name,
            type: range.type,
            count: indices.length,
            avgInterval: avgInterval,
            currentDelay: currentDelay,
            saved: saved,
            isLate: currentDelay > avgInterval * 1.5
        });
    });
    
    // Possibilidades
    let recPossibilities = 0;
    ranges.filter(r => r.type === 'REC').forEach(r => {
        recPossibilities += r.max - r.min + 1;
    });
    
    return {
        label,
        ranges,
        recCount,
        raroCount,
        recPct: (recCount / total) * 100,
        raroPct: (raroCount / total) * 100,
        savedByAlert: totalSaved,
        savedPct: totalRaro > 0 ? (totalSaved / totalRaro) * 100 : 0,
        recPossibilities,
        filterPower: (1 - recPossibilities / 266) * 100,
        alertDetails
    };
}

async function fullComparison() {
    console.log('🔬 ANÁLISE COMPLETA: 3 Estruturas de Somatória\n');
    
    const draws = await fetchDraws();
    console.log(`📊 Total de sorteios: ${draws.length}`);
    const minReal = Math.min(...draws.map(d => d.dezenas.reduce((a,b) => a+b, 0)));
    const maxReal = Math.max(...draws.map(d => d.dezenas.reduce((a,b) => a+b, 0)));
    console.log(`📍 Extremos reais: ${minReal} - ${maxReal}\n`);
    
    // 3 ESTRUTURAS
    const structures: { label: string; ranges: RangeConfig[] }[] = [
        {
            label: 'HÍBRIDA (atual)',
            ranges: [
                { name: '66-119', min: 66, max: 119, type: 'RARO' },
                { name: '120-149', min: 120, max: 149, type: 'REC' },
                { name: '150-179', min: 150, max: 179, type: 'REC' },
                { name: '180-209', min: 180, max: 209, type: 'REC' },
                { name: '210-239', min: 210, max: 239, type: 'REC' },
                { name: '240-331', min: 240, max: 331, type: 'RARO' }
            ]
        },
        {
            label: 'LOTOLOTO',
            ranges: [
                { name: '66-89', min: 66, max: 89, type: 'RARO' },
                { name: '90-114', min: 90, max: 114, type: 'RARO' },
                { name: '115-133', min: 115, max: 133, type: 'REC' },
                { name: '134-174', min: 134, max: 174, type: 'REC' },
                { name: '175-215', min: 175, max: 215, type: 'REC' },
                { name: '216-250', min: 216, max: 250, type: 'REC' },
                { name: '251-331', min: 251, max: 331, type: 'RARO' }
            ]
        },
        {
            label: 'PERCENTIL (nova)',
            ranges: [
                { name: '66-95', min: 66, max: 95, type: 'RARO' },
                { name: '96-131', min: 96, max: 131, type: 'RARO' },
                { name: '132-154', min: 132, max: 154, type: 'REC' },
                { name: '155-183', min: 155, max: 183, type: 'REC' },
                { name: '184-210', min: 184, max: 210, type: 'REC' },
                { name: '211-233', min: 211, max: 233, type: 'REC' },
                { name: '234-270', min: 234, max: 270, type: 'RARO' },
                { name: '271-331', min: 271, max: 331, type: 'RARO' }
            ]
        }
    ];
    
    const results = structures.map(s => analyzeStructure(draws, s.ranges, s.label));
    
    // ================== TABELA COMPARATIVA ==================
    console.log('='.repeat(90));
    console.log('📊 TABELA COMPARATIVA GERAL');
    console.log('='.repeat(90));
    console.log('┌────────────────────┬──────────┬──────────┬──────────┬──────────┬──────────┬────────┐');
    console.log('│ Estrutura          │ Rec %    │ Raro %   │ Salvos % │ Valores  │ Filtro % │ Faixas │');
    console.log('├────────────────────┼──────────┼──────────┼──────────┼──────────┼──────────┼────────┤');
    results.forEach(r => {
        console.log(`│ ${r.label.padEnd(18)} │ ${r.recPct.toFixed(1).padStart(7)}% │ ${r.raroPct.toFixed(1).padStart(7)}% │ ${r.savedPct.toFixed(0).padStart(7)}% │ ${String(r.recPossibilities).padStart(8)} │ ${r.filterPower.toFixed(1).padStart(7)}% │ ${String(r.ranges.length).padStart(6)} │`);
    });
    console.log('└────────────────────┴──────────┴──────────┴──────────┴──────────┴──────────┴────────┘');
    
    // ================== DETALHES POR ESTRUTURA ==================
    results.forEach(r => {
        console.log('\n' + '='.repeat(90));
        console.log(`📋 DETALHES: ${r.label}`);
        console.log('='.repeat(90));
        console.log('┌────────────┬──────────┬───────┬────────────┬────────────┬──────────┐');
        console.log('│ Faixa      │ Tipo     │ Count │ Int. Médio │ Atraso     │ Salvos   │');
        console.log('├────────────┼──────────┼───────┼────────────┼────────────┼──────────┤');
        r.alertDetails.forEach(a => {
            const lateMarker = a.isLate ? '🚨' : '  ';
            console.log(`│ ${a.name.padEnd(10)} │ ${a.type.padEnd(8)} │ ${String(a.count).padStart(5)} │ ${a.avgInterval.toFixed(1).padStart(10)} │ ${lateMarker}${String(a.currentDelay).padStart(8)} │ ${String(a.saved || '-').padStart(8)} │`);
        });
        console.log('└────────────┴──────────┴───────┴────────────┴────────────┴──────────┘');
    });
    
    // ================== RANKING FINAL ==================
    console.log('\n' + '='.repeat(90));
    console.log('🏆 RANKING FINAL (pontuação ponderada)');
    console.log('='.repeat(90));
    
    // Pontuação: Cobertura(40%) + Filtro(30%) + Salvos(30%)
    const scored = results.map(r => ({
        ...r,
        score: (r.recPct * 0.4) + (r.filterPower * 0.3) + (r.savedPct * 0.3)
    })).sort((a, b) => b.score - a.score);
    
    console.log('\n┌────────────────────┬──────────────┬──────────────┬──────────────┬───────────────┐');
    console.log('│ Estrutura          │ Cobertura×40 │ Filtro×30    │ Salvos×30    │ SCORE FINAL   │');
    console.log('├────────────────────┼──────────────┼──────────────┼──────────────┼───────────────┤');
    scored.forEach((r, idx) => {
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉';
        console.log(`│ ${medal} ${r.label.padEnd(16)} │ ${(r.recPct * 0.4).toFixed(1).padStart(11)} │ ${(r.filterPower * 0.3).toFixed(1).padStart(11)} │ ${(r.savedPct * 0.3).toFixed(1).padStart(11)} │ ${r.score.toFixed(1).padStart(13)} │`);
    });
    console.log('└────────────────────┴──────────────┴──────────────┴──────────────┴───────────────┘');
    
    console.log(`\n✅ VENCEDOR: ${scored[0].label}`);
}

fullComparison().catch(console.error);
