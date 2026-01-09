
// Script para analisar "Dentro/Fora" e "Atrasos" na Mega-Sena
// Execute com: npx ts-node src/scripts/analyzeInsideOutside.ts

// Interface básica para o sorteio
interface Draw {
  concurso: number;
  data: string;
  dezenas: number[];
}

const API_URL = 'https://loteriascaixa-api.herokuapp.com/api/megasena';

async function fetchData(): Promise<Draw[]> {
  console.log('Buscando dados da API oficial (loteriascaixa-api)...');
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error('Erro na API');
    const data = await response.json();
    
    // Normalizar dados
    return data.map((d: any) => ({
      concurso: d.concurso,
      data: d.data,
      dezenas: d.dezenas.map((n: string) => parseInt(n)).sort((a: number, b: number) => a - b)
    })).sort((a: Draw, b: Draw) => a.concurso - b.concurso);
  } catch (e) {
    console.error('Falha ao buscar dados da API. Tentando prosseguir com dados internos se existirem...');
    return [];
  }
}

async function analyze() {
  const draws = await fetchData();
  if (draws.length === 0) {
    console.error('Nenhum dado encontrado para analisar. Verifique a conexão com a internet ou a API.');
    return;
  }

  console.log(`\n=== ANÁLISE DE ATRASOS E DENTRO/FORA (Baseado em 10 sorteios) ===`);
  console.log(`Total de concursos analisados: ${draws.length}`);
  console.log(`Último concurso: ${draws[draws.length-1].concurso} (${draws[draws.length-1].data})\n`);

  // Configurações
  const WINDOW_SIZE = 10;
  
  // Estatísticas globais
  // delayStats[k] = quantas vezes um número com atraso k foi sorteado
  const delayStats: Record<string, number> = {};
  let totalNumbersAnalyzed = 0;

  // Analisar jogo a jogo, começando do jogo 11 (para ter histórico de 10)
  for (let i = WINDOW_SIZE; i < draws.length; i++) {
    const currentDraw = draws[i];
    const previousDraws = draws.slice(i - WINDOW_SIZE, i); // Os 10 anteriores
    
    const currentDelayComposition: string[] = [];

    currentDraw.dezenas.forEach(num => {
      let delay = -1; // -1 significa "FORA" (não encontrado nos últimos 10)
      
      // Procurar nos últimos 10 jogos (do mais recente para o mais antigo)
      // previousDraws[9] é o jogo imediatamente anterior (atraso 1)
      for (let recentIdx = WINDOW_SIZE - 1; recentIdx >= 0; recentIdx--) {
        if (previousDraws[recentIdx].dezenas.includes(num)) {
          delay = WINDOW_SIZE - recentIdx; 
          break; // Pega a aparição mais recente
        }
      }

      const key = delay === -1 ? 'FORA' : `Atraso ${delay}`;
      delayStats[key] = (delayStats[key] || 0) + 1;
      totalNumbersAnalyzed++;
      
      currentDelayComposition.push(key === 'FORA' ? 'F' : String(delay));
    });

    // Mostrar os últimos 10 concursos para o usuário ver o padrão
    if (i >= draws.length - 10) {
      console.log(`Concurso ${currentDraw.concurso}: [${currentDraw.dezenas.map(n => n.toString().padStart(2, '0')).join(', ')}]`);
      console.log(`   Padrão de Atraso: ${currentDelayComposition.join(', ')}`);
      if (i === draws.length - 1) {
         console.log(`   (Legenda: 1-10 = atraso em relação aos últimos 10 jogos, F = FORA do ciclo de 10)`);
      }
      console.log('---');
    }
  }

  console.log(`\n=== ESTATÍSTICAS DE RECORRÊNCIA E MÉDIAS ===`);
  console.log(`Análise baseada na frequência com que números de concursos anteriores se repetem.`);

  const keys = [];
  for(let k=1; k<=WINDOW_SIZE; k++) keys.push(`Atraso ${k}`);
  keys.push('FORA');

  keys.forEach(key => {
    const count = delayStats[key] || 0;
    const totalDrawsAnalyzed = draws.length - WINDOW_SIZE;
    const avgPerDraw = (count / totalDrawsAnalyzed).toFixed(2);
    const percentage = ((count / totalNumbersAnalyzed) * 100).toFixed(1);
    
    let recurrenceText = "";
    const avgNum = parseFloat(avgPerDraw);
    if (avgNum > 0) {
        const everyXGames = (1 / avgNum).toFixed(2);
        recurrenceText = ` -> 1 nº deste tipo a cada ${everyXGames} concursos`;
        if (avgNum >= 1) recurrenceText = ` -> Média de ${avgNum} números por concurso`;
    }

    console.log(`${key.padEnd(10)}: ${count.toString().padStart(5)} vezes (${percentage}%) | Méd: ${avgPerDraw}${recurrenceText}`);
  });

  console.log(`\n=== RESUMO DENTRO/FORA ===`);
  let insideCount = 0;
  for(let k=1; k<=WINDOW_SIZE; k++) insideCount += (delayStats[`Atraso ${k}`] || 0);
  const outsideCount = delayStats['FORA'] || 0;
  
  const total = insideCount + outsideCount;
  const pctInside = ((insideCount / total) * 100).toFixed(1);
  const pctOutside = ((outsideCount / total) * 100).toFixed(1);
  const avgInside = (insideCount / (draws.length - WINDOW_SIZE)).toFixed(2);
  const avgOutside = (outsideCount / (draws.length - WINDOW_SIZE)).toFixed(2);

  console.log(`DENTRO (Repete dos últimos 10) : ${pctInside}% (Média de ${avgInside} por jogo)`);
  console.log(`FORA (Novo em relação aos 10) : ${pctOutside}% (Média de ${avgOutside} por jogo)`);
}

analyze();
