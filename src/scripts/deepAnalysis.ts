/**
 * Análise PROFUNDA: Alertas + Possibilidades de Jogos
 * Executa: npx ts-node src/scripts/deepAnalysis.ts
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

// Calcular intervalo médio e estatísticas de alerta para cada faixa
function analyzeAlerts(draws: Draw[], ranges: RangeConfig[]) {
    const sums = draws.map(d => d.dezenas.reduce((a, b) => a + b, 0));
    
    const results: any[] = [];
    
    ranges.forEach(range => {
        const indices: number[] = [];
        draws.forEach((d, idx) => {
            const sum = d.dezenas.reduce((a, b) => a + b, 0);
            if (sum >= range.min && sum <= range.max) indices.push(idx);
        });
        
        if (indices.length < 2) {
            results.push({ name: range.name, type: range.type, count: indices.length, avgInterval: 0, currentDelay: 0 });
            return;
        }
        
        const intervals: number[] = [];
        for (let i = 1; i < indices.length; i++) {
            intervals.push(indices[i] - indices[i-1]);
        }
        
        const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        const currentDelay = draws.length - 1 - indices[indices.length - 1];
        
        results.push({
            name: range.name,
            type: range.type,
            count: indices.length,
            avgInterval: avgInterval,
            currentDelay: currentDelay,
            isLate: currentDelay > avgInterval * 1.5
        });
    });
    
    return results;
}

// Calcular quantidade de somas possíveis em cada faixa (para análise de possibilidades)
function calculatePossibilities(ranges: RangeConfig[]) {
    // Soma mínima teórica: 1+2+3+4+5+6 = 21
    // Soma máxima teórica: 55+56+57+58+59+60 = 345
    // Mas usamos os reais: 66-331
    
    let recPossibilities = 0;
    let raroPossibilities = 0;
    
    ranges.forEach(r => {
        const rangeSize = r.max - r.min + 1;
        if (r.type === 'REC') recPossibilities += rangeSize;
        else raroPossibilities += rangeSize;
    });
    
    return { recPossibilities, raroPossibilities, total: recPossibilities + raroPossibilities };
}

async function deepAnalysis() {
    console.log('🔬 ANÁLISE PROFUNDA: Alertas + Possibilidades\n');
    
    const draws = await fetchDraws();
    console.log(`📊 Total de sorteios: ${draws.length}\n`);
    
    // HÍBRIDA
    const rangesHibrida: RangeConfig[] = [
        { name: '66-119', min: 66, max: 119, type: 'RARO' },
        { name: '120-149', min: 120, max: 149, type: 'REC' },
        { name: '150-179', min: 150, max: 179, type: 'REC' },
        { name: '180-209', min: 180, max: 209, type: 'REC' },
        { name: '210-239', min: 210, max: 239, type: 'REC' },
        { name: '240-331', min: 240, max: 331, type: 'RARO' }
    ];
    
    // LOTOLOTO
    const rangesLotoLoto: RangeConfig[] = [
        { name: '66-89', min: 66, max: 89, type: 'RARO' },
        { name: '90-114', min: 90, max: 114, type: 'RARO' },
        { name: '115-133', min: 115, max: 133, type: 'REC' },
        { name: '134-174', min: 134, max: 174, type: 'REC' },
        { name: '175-215', min: 175, max: 215, type: 'REC' },
        { name: '216-250', min: 216, max: 250, type: 'REC' },
        { name: '251-331', min: 251, max: 331, type: 'RARO' }
    ];
    
    // ================== ANÁLISE DE ALERTAS ==================
    console.log('='.repeat(70));
    console.log('📢 ANÁLISE DE ALERTAS (Intervalo Médio / Atraso Atual)');
    console.log('='.repeat(70));
    
    console.log('\n🔹 HÍBRIDA:');
    const alertsHibrida = analyzeAlerts(draws, rangesHibrida);
    console.log('┌────────────┬──────────┬────────────┬────────────┬──────────┐');
    console.log('│ Faixa      │ Tipo     │ Int. Médio │ Atraso     │ Alerta?  │');
    console.log('├────────────┼──────────┼────────────┼────────────┼──────────┤');
    alertsHibrida.forEach(a => {
        console.log(`│ ${a.name.padEnd(10)} │ ${a.type.padEnd(8)} │ ${a.avgInterval.toFixed(1).padStart(10)} │ ${String(a.currentDelay).padStart(10)} │ ${a.isLate ? '🚨 SIM' : '    -'.padEnd(8)} │`);
    });
    console.log('└────────────┴──────────┴────────────┴────────────┴──────────┘');
    
    console.log('\n🔹 LOTOLOTO:');
    const alertsLotoLoto = analyzeAlerts(draws, rangesLotoLoto);
    console.log('┌────────────┬──────────┬────────────┬────────────┬──────────┐');
    console.log('│ Faixa      │ Tipo     │ Int. Médio │ Atraso     │ Alerta?  │');
    console.log('├────────────┼──────────┼────────────┼────────────┼──────────┤');
    alertsLotoLoto.forEach(a => {
        console.log(`│ ${a.name.padEnd(10)} │ ${a.type.padEnd(8)} │ ${a.avgInterval.toFixed(1).padStart(10)} │ ${String(a.currentDelay).padStart(10)} │ ${a.isLate ? '🚨 SIM' : '    -'.padEnd(8)} │`);
    });
    console.log('└────────────┴──────────┴────────────┴────────────┴──────────┘');
    
    // ================== POSSIBILIDADES DE JOGOS ==================
    console.log('\n' + '='.repeat(70));
    console.log('🎲 POSSIBILIDADES DE SOMAS (menos = melhor filtro)');
    console.log('='.repeat(70));
    
    const possHibrida = calculatePossibilities(rangesHibrida);
    const possLotoLoto = calculatePossibilities(rangesLotoLoto);
    
    console.log('\n┌──────────────┬───────────────┬───────────────┬───────────────┐');
    console.log('│ Estrutura    │ Rec (valores) │ Raro (valores)│ Filtro poder  │');
    console.log('├──────────────┼───────────────┼───────────────┼───────────────┤');
    console.log(`│ HÍBRIDA      │ ${String(possHibrida.recPossibilities).padStart(13)} │ ${String(possHibrida.raroPossibilities).padStart(13)} │ ${((1 - possHibrida.recPossibilities/266)*100).toFixed(1).padStart(11)}% │`);
    console.log(`│ LOTOLOTO     │ ${String(possLotoLoto.recPossibilities).padStart(13)} │ ${String(possLotoLoto.raroPossibilities).padStart(13)} │ ${((1 - possLotoLoto.recPossibilities/266)*100).toFixed(1).padStart(11)}% │`);
    console.log('└──────────────┴───────────────┴───────────────┴───────────────┘');
    
    // ================== RESUMO FINAL ==================
    console.log('\n' + '='.repeat(70));
    console.log('🏆 RESUMO FINAL');
    console.log('='.repeat(70));
    
    const hibridaLateAlerts = alertsHibrida.filter(a => a.isLate).length;
    const lotoLotoLateAlerts = alertsLotoLoto.filter(a => a.isLate).length;
    
    console.log(`\n📊 HÍBRIDA:`);
    console.log(`   - Valores de soma aceitos (REC): ${possHibrida.recPossibilities} (120-239)`);
    console.log(`   - Alertas ativos agora: ${hibridaLateAlerts}`);
    console.log(`   - Poder de filtragem: ${((1 - possHibrida.recPossibilities/266)*100).toFixed(1)}%`);
    
    console.log(`\n📊 LOTOLOTO:`);
    console.log(`   - Valores de soma aceitos (REC): ${possLotoLoto.recPossibilities} (115-250)`);
    console.log(`   - Alertas ativos agora: ${lotoLotoLateAlerts}`);
    console.log(`   - Poder de filtragem: ${((1 - possLotoLoto.recPossibilities/266)*100).toFixed(1)}%`);
    
    console.log('\n📌 CONCLUSÃO:');
    if (possHibrida.recPossibilities < possLotoLoto.recPossibilities) {
        console.log(`   ✅ HÍBRIDA aceita MENOS somas (${possHibrida.recPossibilities} vs ${possLotoLoto.recPossibilities}) = MELHOR FILTRO`);
    } else {
        console.log(`   ✅ LOTOLOTO aceita MENOS somas = MELHOR FILTRO`);
    }
}

deepAnalysis().catch(console.error);
