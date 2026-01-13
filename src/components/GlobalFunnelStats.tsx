import React, { useState } from 'react';
import { Draw } from '../types';
import { PATTERN_CONFIGS } from '../core/alerts';
import { Filter, ArrowDown, ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';
import { MonteCarloCalculator } from './MonteCarloCalculator';

interface GlobalFunnelStatsProps {
  draws: Draw[];
}

// Coberturas COMBINATÓRIAS (fixas, baseadas em probabilidade teórica)
const COMBINATORIAL_COVERAGE: Record<string, { coverage: number; reduction: number }> = {
  sum: { coverage: 0.801, reduction: 19.9 },
  odds: { coverage: 0.791, reduction: 20.9 },
  primes: { coverage: 0.662, reduction: 20.2 },
  fibonacci: { coverage: 0.789, reduction: 18.2 },
  mult3: { coverage: 0.852, reduction: 14.8 },
  frame: { coverage: 0.803, reduction: 12.8 },
  repeated: { coverage: 0.910, reduction: 9.0 },
  zeros: { coverage: 0.890, reduction: 11.0 },
  sameEnding: { coverage: 0.991, reduction: 0.9 },
  consecutive: { coverage: 0.929, reduction: 7.1 },
  insideOutside: { coverage: 0.823, reduction: 17.7 },
  sameEnding3: { coverage: 0.896, reduction: 10.4 },
  emptyLines: { coverage: 0.969, reduction: 3.1 },
  emptyCols: { coverage: 0.954, reduction: 4.6 },
  emptyQuads: { coverage: 0.932, reduction: 6.8 },
};

const FUNNEL_ORDER = [
  'sum', 'odds', 'primes', 'fibonacci', 'mult3', 'frame', 
  'repeated', 'zeros', 'sameEnding', 'consecutive', 'insideOutside',
  'sameEnding3', 'emptyLines', 'emptyCols', 'emptyQuads'
];

interface RecommendedDetail {
  value: string;
  count: number;
  pct: number;
}

interface FunnelStep {
  key: string;
  label: string;
  emoji: string;
  recommended: string;
  recommendedDetails: RecommendedDetail[];
  hitPct: number;
  coverage: number;
  reduction: number;
  remaining: number;
}

const FunnelRow: React.FC<{ step: FunnelStep; idx: number; fmt: (n: number) => string; totalCombinations: number }> = ({ step, idx, fmt, totalCombinations }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Para Somatória, quebrar em 4 linhas de faixas
  const isSomatoria = step.key === 'sum';
  const somatoriaFaixas = ['132-154', '155-183', '184-210', '211-233'];
  const recDisplay = isSomatoria 
    ? somatoriaFaixas.map((v, i) => <div key={i} className="leading-tight">{v}</div>) 
    : step.recommended;
  
  // Calcular valor numérico eliminado
  const eliminatedCombinations = Math.round(totalCombinations * (step.reduction / 100));

  return (
    <>
      <tr 
        className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <td className="py-2 px-2">
          <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-[10px]">
            {idx + 1}
          </span>
        </td>
        <td className="py-2 px-2">
          <div className="flex items-center gap-1">
            <span className="text-sm">{step.emoji}</span>
            <span className="font-medium text-slate-700">{step.label}</span>
            {isExpanded ? <ChevronUp className="w-3 h-3 text-slate-400" /> : <ChevronDown className="w-3 h-3 text-slate-400" />}
          </div>
        </td>
        <td className="py-2 px-2 text-center font-mono bg-slate-50 rounded text-slate-600 text-[10px]">
          {isSomatoria ? recDisplay : step.recommended}
        </td>
        <td className="py-2 px-2 text-center text-blue-600 font-medium">{(step.coverage * 100).toFixed(1)}%</td>
        <td className="py-2 px-2 text-center">
          <div className="text-red-500 font-medium">−{step.reduction.toFixed(1)}%</div>
          <div className="text-[10px] text-red-400">~{fmt(eliminatedCombinations)}</div>
        </td>
        <td className="py-2 px-2 text-right font-mono font-bold text-slate-700">{fmt(step.remaining)}</td>
      </tr>
      {isExpanded && (
        <tr className="bg-slate-50">
          <td colSpan={6} className="p-3">
            <div className="text-xs">
              <p className="text-slate-500 mb-2">Distribuição por valor recomendado:</p>
              <div className="flex flex-wrap gap-2">
                {step.recommendedDetails.map((d, i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded px-2 py-1">
                    <span className="font-mono font-bold text-slate-700">{d.value}</span>
                    <span className="text-slate-400 mx-1">→</span>
                    <span className="text-emerald-600 font-medium">{d.count}</span>
                    <span className="text-slate-400 text-[10px] ml-1">({d.pct.toFixed(1)}%)</span>
                  </div>
                ))}
              </div>
              <p className="text-slate-400 mt-2 text-[10px]">
                Hit% = soma dos % acima = {step.hitPct.toFixed(1)}%
              </p>
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export const GlobalFunnelStats: React.FC<GlobalFunnelStatsProps> = ({ draws }) => {
  const [showLegend, setShowLegend] = useState(false);
  const TOTAL_COMBINATIONS = 50063860;
  
  let currentPool = TOTAL_COMBINATIONS;
  const steps: FunnelStep[] = FUNNEL_ORDER.map((key) => {
    const config = PATTERN_CONFIGS[key];
    const combo = COMBINATORIAL_COVERAGE[key];
    if (!config || !combo) return null;

    const distrib = draws.length > 0 ? config.getDistrib(draws) : {};
    const total = Object.values(distrib).reduce((a: number, b: any) => a + b, 0) as number;
    
    // Calcular detalhes por recomendado
    const recommendedDetails: RecommendedDetail[] = config.recommended.map((val: any) => {
      const count = distrib[String(val)] || 0;
      const pct = total > 0 ? (count / total) * 100 : 0;
      return { value: String(val), count, pct };
    });
    
    const hitCount = recommendedDetails.reduce((sum, d) => sum + d.count, 0);
    const hitPct = total > 0 ? (hitCount / total) * 100 : 0;

    currentPool = Math.round(currentPool * combo.coverage);

    return {
      key,
      label: config.name,
      emoji: config.emoji,
      recommended: config.recommended.join('-'),
      recommendedDetails,
      hitPct,
      coverage: combo.coverage,
      reduction: combo.reduction,
      remaining: currentPool,
    };
  }).filter(Boolean) as FunnelStep[];

  const finalPool = currentPool;
  const eliminated = TOTAL_COMBINATIONS - finalPool;
  const eliminatedPct = (eliminated / TOTAL_COMBINATIONS * 100).toFixed(1);
  const fmt = (n: number) => n.toLocaleString('pt-BR');

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <div className="flex items-center gap-3 mb-4 border-b border-slate-100 pb-4">
        <div className="p-3 bg-blue-50 rounded-lg">
          <Filter className="w-6 h-6 text-blue-600" />
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-slate-800">Funil de Probabilidade Global</h2>
          <p className="text-slate-500 text-sm">Redução matemática do universo via filtros em cascata.</p>
        </div>
        <button
          onClick={() => setShowLegend(!showLegend)}
          className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800"
        >
          <HelpCircle className="w-4 h-4" />
          {showLegend ? 'Ocultar' : 'Legenda'}
        </button>
      </div>

      {/* Legenda */}
      {showLegend && (
        <div className="bg-gradient-to-r from-slate-50 to-blue-50 rounded-lg p-4 text-xs mb-4 space-y-2">
          <p className="font-bold text-slate-700 text-sm">📊 Legenda das Colunas:</p>
          <div className="space-y-1">
            <div><span className="font-bold text-slate-700">Recomendados:</span> Valores recomendados (linkados com aba Padrões)</div>
            <div><span className="font-bold text-blue-600">Cobertura:</span> % de combinações cobertas <b>(sobre 50M combinações)</b></div>
            <div><span className="font-bold text-red-500">Redução:</span> % eliminado do funil a cada filtro</div>
            <div><span className="font-bold text-slate-700">Restantes:</span> Combinações restantes <b>(cumulativo)</b></div>
          </div>
        </div>
      )}

      {/* Topo: Universo Total */}
      <div className="mb-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
        <div className="text-center">
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Universo Total</p>
          <p className="text-2xl font-black text-slate-800 tracking-tight">{fmt(TOTAL_COMBINATIONS)}</p>
        </div>
      </div>

      <div className="flex justify-center -my-5 relative z-10">
        <div className="bg-white rounded-full p-1.5 border-4 border-slate-100 shadow-sm">
          <ArrowDown className="text-slate-400 w-3 h-3" />
        </div>
      </div>

      {/* Tabela de Filtros */}
      <div className="mt-4 mb-4 overflow-x-auto">
        <div className="flex justify-between items-center mb-2 px-1">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Filtros Aplicados</h3>
          <span className="text-[10px] text-slate-400">Clique para expandir</span>
        </div>
        
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="text-left py-2 px-2 w-8">#</th>
              <th className="text-left py-2 px-2">Filtro</th>
              <th className="text-center py-2 px-2">Recomendados</th>
              <th className="text-center py-2 px-2">Cobertura</th>
              <th className="text-center py-2 px-2">Redução</th>
              <th className="text-right py-2 px-2">Restantes</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((step, idx) => (
              <FunnelRow key={step.key} step={step} idx={idx} fmt={fmt} totalCombinations={TOTAL_COMBINATIONS} />
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-center -my-5 relative z-10">
        <div className="bg-white rounded-full p-1.5 border-4 border-slate-100 shadow-sm">
          <ArrowDown className="text-slate-400 w-3 h-3" />
        </div>
      </div>

      {/* Fundo: Universo Focado */}
      <div className="mt-4 p-5 bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl shadow-xl relative overflow-hidden text-white">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 via-blue-500 to-purple-500"></div>
        
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-center md:text-left">
            <p className="text-emerald-400 text-xs font-bold uppercase tracking-widest mb-1">Universo Focado</p>
            <p className="text-3xl font-black text-white tracking-tighter">{fmt(finalPool)}</p>
            <p className="text-slate-400 text-sm">
              <strong className="text-white">{(finalPool / TOTAL_COMBINATIONS * 100).toFixed(2)}%</strong> do total
            </p>
          </div>
          
          <div className="bg-white/10 p-3 rounded-xl border border-white/5 backdrop-blur-sm">
            <p className="text-slate-300 text-xs font-bold uppercase mb-1">Probabilidade</p>
            <div className="space-y-0.5 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-white font-bold">Sena</span>
                <span className="text-emerald-400 font-mono text-xs">1 : {fmt(finalPool)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-white font-bold">Quina</span>
                <span className="text-blue-400 font-mono text-xs">1 : {fmt(Math.round(finalPool / 6))}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-white font-bold">Quadra</span>
                <span className="text-amber-400 font-mono text-xs">1 : {fmt(Math.round(finalPool / 15))}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card de Resumo */}
      <div className="mt-4 p-4 bg-gradient-to-r from-emerald-50 to-blue-50 rounded-xl border border-emerald-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-emerald-700 font-bold text-sm">✅ Eliminação Total (Estimativa Cascata)</p>
            <p className="text-slate-600 text-xs">Multiplicação simples das coberturas:</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-black text-emerald-700">{fmt(eliminated)}</p>
            <p className="text-xs text-emerald-600">eliminadas ({eliminatedPct}%)</p>
          </div>
        </div>
        <div className="mt-2 pt-2 border-t border-emerald-200 text-xs text-slate-500">
          <span className="font-mono">{fmt(TOTAL_COMBINATIONS)}</span> → <span className="font-mono font-bold text-slate-700">{fmt(finalPool)}</span> 
          <span className="ml-2">(restam ~{(100 - parseFloat(eliminatedPct)).toFixed(1)}%)</span>
        </div>
      </div>

      {/* Card Monte Carlo */}
      <div className="mt-3 p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl border border-purple-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-purple-700 font-bold text-sm">🎲 Calculo Real (Monte Carlo)</p>
            <p className="text-slate-600 text-xs">Simulação com 1 Milhão de jogos aleatórios:</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-black text-purple-700">~1.715.038</p>
            <p className="text-xs text-purple-600">combinações úteis (~3.4%)</p>
          </div>
        </div>
        <div className="mt-2 pt-2 border-t border-purple-200 text-xs text-slate-500">
          <span className="font-mono">{fmt(TOTAL_COMBINATIONS)}</span> → <span className="font-mono font-bold text-purple-700">~1.7M</span> 
          <span className="ml-2">(elimina <strong className="text-purple-600">~96.5%</strong> dos jogos)</span>
        </div>
        <p className="mt-2 text-[10px] text-slate-400">
          ⚠️ O pool real é menor que a cascata devido à sobreposição entre filtros.
        </p>
      </div>
    </div>
  );
};
