/**
 * Análise Completa do Funil - Impacto de Cada Filtro
 * 
 * Mostra quanto cada filtro contribui para a redução do universo
 * e simula o que aconteceria se removêssemos cada um.
 */

const TOTAL_COMBINATIONS = 50063860;

// Filtros atuais com coberturas REAIS da aba Padrões (linkado)
const FILTROS = [
  { nome: 'Somatória', rec: '132-233', cob: 0.801, historico: 80.1 },
  { nome: 'Ímpares', rec: '2-4', cob: 0.791, historico: 79.1 },
  { nome: 'Primos', rec: '1-3', cob: 0.830, historico: 83.0 },
  { nome: 'Fibonacci', rec: '0-2', cob: 0.965, historico: 96.5 },
  { nome: 'Múltiplos de 3', rec: '1-3', cob: 0.852, historico: 85.2 },
  { nome: 'Moldura', rec: '1-4', cob: 0.921, historico: 92.1 },
  { nome: 'Repetidos', rec: '0-1', cob: 0.910, historico: 91.0 },
  { nome: 'Finais Zero', rec: '0-1', cob: 0.890, historico: 89.0 },
  { nome: 'Finais Iguais', rec: '0-2', cob: 0.991, historico: 99.1 },
  { nome: 'Consecutivos', rec: '0-1', cob: 0.929, historico: 92.9 },
  { nome: 'Fora (d10)', rec: '1-3', cob: 0.823, historico: 82.3 },
  { nome: 'Finais Triplos', rec: '0', cob: 0.896, historico: 89.6 },
  { nome: 'Linhas Vazias', rec: '1-3', cob: 0.969, historico: 96.9 },
  { nome: 'Colunas Vazias', rec: '4-6', cob: 0.954, historico: 95.4 },
  { nome: 'Quadrantes Vazios', rec: '0-1', cob: 0.932, historico: 93.2 },
];

function fmt(n: number): string {
  return n.toLocaleString('pt-BR');
}

// Pool final com todos os filtros
function calcPoolFinal(): number {
  return FILTROS.reduce((pool, f) => Math.round(pool * f.cob), TOTAL_COMBINATIONS);
}

// Pool final sem um filtro específico
function calcPoolSem(nomeExcluir: string): number {
  return FILTROS.filter(f => f.nome !== nomeExcluir)
    .reduce((pool, f) => Math.round(pool * f.cob), TOTAL_COMBINATIONS);
}

const POOL_ATUAL = calcPoolFinal();

console.log('');
console.log('╔══════════════════════════════════════════════════════════════════════════════════════╗');
console.log('║               ANÁLISE COMPLETA DO FUNIL - IMPACTO DE CADA FILTRO                     ║');
console.log('╠══════════════════════════════════════════════════════════════════════════════════════╣');
console.log(`║ Universo Total: ${fmt(TOTAL_COMBINATIONS).padEnd(67)}║`);
console.log(`║ Pool Final (com todos): ${fmt(POOL_ATUAL).padEnd(59)}║`);
console.log(`║ Redução Total: ${((1 - POOL_ATUAL / TOTAL_COMBINATIONS) * 100).toFixed(2)}%`.padEnd(84) + '║');
console.log('╚══════════════════════════════════════════════════════════════════════════════════════╝');

console.log('');
console.log('┌──────────────────────────────────────────────────────────────────────────────────────┐');
console.log('│ ANÁLISE: QUANTO CADA FILTRO REDUZ?                                                  │');
console.log('├────────────────────────┬──────────┬───────────────┬────────────────┬────────────────┤');
console.log('│ Filtro                 │ Cobert.  │ Pool SEM ele  │ Contribuição   │ HIT vs MISS    │');
console.log('├────────────────────────┼──────────┼───────────────┼────────────────┼────────────────┤');

interface Resultado {
  nome: string;
  cobertura: number;
  poolSem: number;
  contribuicao: number;
  pctContribuicao: number;
  hitRate: number;
  missRate: number;
}

const resultados: Resultado[] = FILTROS.map(f => {
  const poolSem = calcPoolSem(f.nome);
  const contribuicao = poolSem - POOL_ATUAL;
  const pctContribuicao = (contribuicao / poolSem) * 100;
  
  return {
    nome: f.nome,
    cobertura: f.cob,
    poolSem,
    contribuicao,
    pctContribuicao,
    hitRate: f.historico,
    missRate: 100 - f.historico,
  };
}).sort((a, b) => b.contribuicao - a.contribuicao);

resultados.forEach(r => {
  const hitVsMiss = `✅${r.hitRate.toFixed(0)}% / ❌${r.missRate.toFixed(0)}%`;
  console.log(`│ ${r.nome.padEnd(22)} │ ${(r.cobertura * 100).toFixed(1).padStart(5)}%   │ ${fmt(r.poolSem).padStart(13)} │ ${fmt(r.contribuicao).padStart(12)}   │ ${hitVsMiss.padEnd(15)}│`);
});

console.log('└────────────────────────┴──────────┴───────────────┴────────────────┴────────────────┘');

console.log('');
console.log('┌──────────────────────────────────────────────────────────────────────────────────────┐');
console.log('│ RANKING: FILTROS QUE MAIS REDUZEM O FUNIL (ordenado)                                │');
console.log('├────────────────────────────────────────────────────────────────────────────────────────┤');

resultados.slice(0, 5).forEach((r, i) => {
  console.log(`│ ${i + 1}º ${r.nome.padEnd(20)} - Reduz ${fmt(r.contribuicao)} combinações (${r.pctContribuicao.toFixed(1)}%)`.padEnd(86) + '│');
});

console.log('└────────────────────────────────────────────────────────────────────────────────────────┘');

console.log('');
console.log('┌──────────────────────────────────────────────────────────────────────────────────────┐');
console.log('│ FILTROS COM MENOR IMPACTO (candidatos a reavaliação)                                │');
console.log('├────────────────────────────────────────────────────────────────────────────────────────┤');

resultados.slice(-5).forEach((r, i) => {
  console.log(`│ ${resultados.length - 4 + i}º ${r.nome.padEnd(20)} - Reduz ${fmt(r.contribuicao)} combinações (${r.pctContribuicao.toFixed(1)}%)`.padEnd(86) + '│');
});

console.log('└────────────────────────────────────────────────────────────────────────────────────────┘');

console.log('');
console.log('┌──────────────────────────────────────────────────────────────────────────────────────┐');
console.log('│ ANÁLISE DE CUSTO-BENEFÍCIO (Hit Rate vs Redução)                                    │');
console.log('├──────────────────────────────────────────────────────────────────────────────────────┤');

// Custo-benefício: menor hit rate / maior redução = melhor para apertar
const custosBeneficios = resultados.map(r => ({
  ...r,
  ratio: r.missRate / (r.pctContribuicao || 1) // menor = melhor filtro
})).sort((a, b) => a.ratio - b.ratio);

console.log('│ Filtros com MELHOR custo-benefício (baixa perda, alta redução):                     │');
custosBeneficios.slice(0, 3).forEach(r => {
  console.log(`│   → ${r.nome}: perde ${r.missRate.toFixed(0)}% do histórico, reduz ${r.pctContribuicao.toFixed(1)}% do funil`.padEnd(86) + '│');
});

console.log('│                                                                                      │');
console.log('│ Filtros com PIOR custo-benefício (alta perda, baixa redução):                       │');
custosBeneficios.slice(-3).forEach(r => {
  console.log(`│   → ${r.nome}: perde ${r.missRate.toFixed(0)}% do histórico, reduz ${r.pctContribuicao.toFixed(1)}% do funil`.padEnd(86) + '│');
});

console.log('└──────────────────────────────────────────────────────────────────────────────────────┘');
