/**
 * DIVISÃO INTELIGENTE DE FAIXAS para 135-227
 * Executa: npx ts-node src/scripts/divideRanges.ts
 */

interface Draw { dezenas: number[]; }

async function fetchDraws(): Promise<Draw[]> {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map((d: any) => ({
        dezenas: d.dezenas.map(Number).sort((a: number, b: number) => a - b)
    }));
}

async function divideRanges() {
    console.log('🔬 DIVISÃO INTELIGENTE DE FAIXAS - Configuração 135-227\n');
    
    const draws = await fetchDraws();
    const sums = draws.map(d => d.dezenas.reduce((a, b) => a + b, 0));
    const total = draws.length;
    
    const minReal = Math.min(...sums);
    const maxReal = Math.max(...sums);
    const sorted = [...sums].sort((a, b) => a - b);
    
    console.log(`📊 Total de sorteios: ${total}`);
    console.log(`📍 Extremos reais: ${minReal} - ${maxReal}\n`);
    
    const recMin = 135;
    const recMax = 227;
    
    // Dividir RAROS
    const raroLow = sums.filter(s => s >= minReal && s < recMin);
    const raroHigh = sums.filter(s => s > recMax && s <= maxReal);
    const rec = sums.filter(s => s >= recMin && s <= recMax);
    
    console.log('='.repeat(70));
    console.log('📋 DISTRIBUIÇÃO GERAL');
    console.log('='.repeat(70));
    console.log(`RARO baixo (${minReal}-${recMin-1}): ${raroLow.length} (${((raroLow.length/total)*100).toFixed(1)}%)`);
    console.log(`RECOMENDADO (${recMin}-${recMax}): ${rec.length} (${((rec.length/total)*100).toFixed(1)}%)`);
    console.log(`RARO alto (${recMax+1}-${maxReal}): ${raroHigh.length} (${((raroHigh.length/total)*100).toFixed(1)}%)`);
    
    // Dividir RECOMENDADOS em 4 partes equilibradas
    console.log('\n' + '='.repeat(70));
    console.log('🎯 DIVISÃO INTELIGENTE DE RECOMENDADOS (4 faixas equilibradas)');
    console.log('='.repeat(70));
    
    const recSums = sums.filter(s => s >= recMin && s <= recMax).sort((a, b) => a - b);
    const recTotal = recSums.length;
    
    // Usar quartis para dividir em 4 partes iguais
    const q1 = recSums[Math.floor(recTotal * 0.25)];
    const q2 = recSums[Math.floor(recTotal * 0.50)];
    const q3 = recSums[Math.floor(recTotal * 0.75)];
    
    const recRanges = [
        { name: `${recMin}-${q1}`, min: recMin, max: q1 },
        { name: `${q1+1}-${q2}`, min: q1+1, max: q2 },
        { name: `${q2+1}-${q3}`, min: q2+1, max: q3 },
        { name: `${q3+1}-${recMax}`, min: q3+1, max: recMax }
    ];
    
    console.log('\nQuartis calculados:');
    console.log(`   Q1: ${q1}, Q2 (mediana): ${q2}, Q3: ${q3}\n`);
    
    console.log('┌────────────┬───────┬─────────┬──────────┐');
    console.log('│ Faixa      │ Count │ %       │ Tipo     │');
    console.log('├────────────┼───────┼─────────┼──────────┤');
    
    recRanges.forEach(r => {
        const count = sums.filter(s => s >= r.min && s <= r.max).length;
        const pct = ((count / total) * 100).toFixed(1);
        console.log(`│ ${r.name.padEnd(10)} │ ${String(count).padStart(5)} │ ${pct.padStart(6)}% │ REC      │`);
    });
    
    console.log('└────────────┴───────┴─────────┴──────────┘');
    
    // Estrutura final proposta
    console.log('\n' + '='.repeat(70));
    console.log('🏆 ESTRUTURA FINAL PROPOSTA (6 faixas)');
    console.log('='.repeat(70));
    
    const finalRanges = [
        { name: `${minReal}-${recMin-1}`, type: 'RARO', min: minReal, max: recMin-1 },
        ...recRanges.map(r => ({ name: r.name, type: 'REC', min: r.min, max: r.max })),
        { name: `${recMax+1}-${maxReal}`, type: 'RARO', min: recMax+1, max: maxReal }
    ];
    
    console.log('\n┌────────────┬──────────┬───────┬─────────┐');
    console.log('│ Faixa      │ Tipo     │ Count │ %       │');
    console.log('├────────────┼──────────┼───────┼─────────┤');
    
    let totalRec = 0, totalRaro = 0;
    finalRanges.forEach(r => {
        const count = sums.filter(s => s >= r.min && s <= r.max).length;
        const pct = ((count / total) * 100).toFixed(1);
        console.log(`│ ${r.name.padEnd(10)} │ ${r.type.padEnd(8)} │ ${String(count).padStart(5)} │ ${pct.padStart(6)}% │`);
        if (r.type === 'REC') totalRec += count;
        else totalRaro += count;
    });
    
    console.log('└────────────┴──────────┴───────┴─────────┘');
    
    console.log(`\n✅ RESUMO: ${((totalRec/total)*100).toFixed(1)}% REC + ${((totalRaro/total)*100).toFixed(1)}% RARO`);
    
    // Código para implementação
    console.log('\n' + '='.repeat(70));
    console.log('📝 CÓDIGO PARA IMPLEMENTAÇÃO');
    console.log('='.repeat(70));
    
    console.log(`
Faixas para alerts.ts:

recommended: ['${recMin}-${q1}', '${q1+1}-${q2}', '${q2+1}-${q3}', '${q3+1}-${recMax}']
extra: ['${minReal}-${recMin-1}', '${recMax+1}-${maxReal}']

Estrutura completa:
  '${minReal}-${recMin-1}'  RARO
  '${recMin}-${q1}'         REC
  '${q1+1}-${q2}'           REC
  '${q2+1}-${q3}'           REC
  '${q3+1}-${recMax}'       REC
  '${recMax+1}-${maxReal}'  RARO
`);
}

divideRanges().catch(console.error);
