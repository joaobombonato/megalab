/**
 * Análise de Limiar Ótimo para Alertas de Atraso
 * 
 * Objetivo: Encontrar qual % da média é ideal para triggerar alertas
 * - Se muito baixo: muitos falsos positivos
 * - Se muito alto: perdemos muitos casos
 * 
 * Testa limiares: 100%, 120%, 150%, 180%, 200%
 */

const API_URL = 'https://loteriascaixa-api.herokuapp.com/api/megasena';

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];

interface Draw {
  concurso: number;
  dezenas: number[];
}

async function run() {
  console.log('\n🔬 ANÁLISE DE LIMIAR ÓTIMO PARA ALERTAS\n');
  console.log('════════════════════════════════════════════════════\n');
  
  // Buscar dados
  const response = await fetch(API_URL);
  const data = await response.json();
  const draws: Draw[] = data.map((d: any) => ({
    concurso: d.concurso,
    dezenas: d.dezenas.map(Number).sort((a: number, b: number) => a - b),
  }));
  
  console.log(`✅ ${draws.length} sorteios carregados\n`);
  
  // Padrão a testar: Primos = 3 (um dos raros mais relevantes)
  const targetValue = 3;
  const getValue = (d: Draw) => d.dezenas.filter(n => PRIMES.includes(n)).length;
  
  // Limiares a testar (% da média)
  const thresholds = [1.0, 1.2, 1.5, 1.8, 2.0, 2.5];
  
  // Coletar todas as ocorrências e seus intervalos
  const occurrences: { index: number; intervalFromPrev: number }[] = [];
  let lastIdx = -1;
  
  for (let i = 0; i < draws.length; i++) {
    const value = getValue(draws[i]);
    if (value === targetValue) {
      const interval = lastIdx === -1 ? 0 : i - lastIdx;
      occurrences.push({ index: i, intervalFromPrev: interval });
      lastIdx = i;
    }
  }
  
  const totalOccurrences = occurrences.length;
  const avgInterval = draws.length / totalOccurrences; // intervalo médio real
  
  console.log(`📊 PRIMOS = 3`);
  console.log(`   Total de ocorrências: ${totalOccurrences}`);
  console.log(`   Intervalo médio: ${avgInterval.toFixed(1)} sorteios\n`);
  
  console.log('┌──────────┬────────────┬─────────────┬───────────────┐');
  console.log('│ Limiar   │ Alertados  │ Não Alert.  │ Cobertura IA  │');
  console.log('├──────────┼────────────┼─────────────┼───────────────┤');
  
  for (const threshold of thresholds) {
    const minIntervalForAlert = avgInterval * threshold;
    
    // Contar quantos estavam "atrasados" quando saíram
    let alertedCount = 0;
    for (let j = 1; j < occurrences.length; j++) {
      if (occurrences[j].intervalFromPrev > minIntervalForAlert) {
        alertedCount++;
      }
    }
    // Verificar o primeiro também (se demorou muito para aparecer)
    if (occurrences[0].index > minIntervalForAlert) {
      alertedCount++;
    }
    
    const notAlertedCount = totalOccurrences - alertedCount;
    const coveragePct = (alertedCount / totalOccurrences) * 100;
    
    const thresholdStr = `${(threshold * 100).toFixed(0)}%`.padStart(5);
    const alertedStr = `${alertedCount}`.padStart(6);
    const notAlertedStr = `${notAlertedCount}`.padStart(7);
    const coverageStr = `${coveragePct.toFixed(1)}%`.padStart(9);
    
    console.log(`│ >${thresholdStr} média│  ${alertedStr}     │   ${notAlertedStr}   │   ${coverageStr}    │`);
  }
  
  console.log('└──────────┴────────────┴─────────────┴───────────────┘\n');
  
  console.log('📌 CONCLUSÃO:');
  console.log('   - Quanto MENOR o limiar, MAIS casos a IA pega');
  console.log('   - O sistema atual usa > 100% (delay > média)');
  console.log('   - Considerar mudar para > 80% ou > 120% dependendo do trade-off desejado\n');
  
  // Recomendação
  console.log('💡 RECOMENDAÇÃO:');
  console.log('   Para maximizar cobertura de raros: usar > 80% da média');
  console.log('   Para evitar falsos positivos: usar > 120% da média');
  console.log('   Atual (100%): bom equilíbrio entre cobertura e precisão\n');
}

run().catch(console.error);
