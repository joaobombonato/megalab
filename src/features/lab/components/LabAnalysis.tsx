import React, { useState, useMemo } from 'react';
import { Draw } from '../../../types';
import { PATTERN_CONFIGS } from '../../../core/alerts/index';
import { ChevronDown, ChevronUp, FlaskConical, HelpCircle } from 'lucide-react';

interface LabAnalysisProps {
  draws: Draw[];
}

interface RareAnalysis {
  rareValue: number | string;
  total: number;
  pctTotal: number;
  withLate: number;
  pctLate: number;
  realLossCount: number; // número absoluto de ocorrências perdidas
  realLossPct: number;
  funnelReduction: number;
  funnelCombinations: number; // número de combinações eliminadas
  ratio: number;
}

interface PatternAnalysis {
  key: string;
  name: string;
  emoji: string;
  rares: RareAnalysis[];
}

const TOTAL_COMBINATIONS = 50063860;

// Estimativas de redução no funil (%)
const FUNNEL_REDUCTIONS: Record<string, Record<string, number>> = {
  sum: { '21-131': 9.7, '234-345': 9.7 },
  primes: { '0': 2.7, '3': 20.2, '4': 12.2 },
  fibonacci: { '2': 18.2, '3': 3.5 },
  frame: { '1': 12.8, '5': 15.3 },
  odds: { '1': 15.7, '5': 12.2 },
  mult3: { '0': 8.5, '4': 10.2 },
  repeated: { '2': 9.0 },
  zeros: { '2': 11.0 },
  sameEnding: { },
  consecutive: { '2': 7.1 },
  insideOutside: { '0': 8.5, '4': 10.2 },
  sameEnding3: { '1': 10.4 },
  emptyLines: { '0': 3.1 },
  emptyCols: { '7': 4.6 },
  emptyQuads: { '2': 6.8 },
};

const PATTERN_ORDER = [
  'sum', 'odds', 'primes', 'fibonacci', 'mult3', 'frame',
  'repeated', 'zeros', 'sameEnding', 'consecutive', 'insideOutside',
  'sameEnding3', 'emptyLines', 'emptyCols', 'emptyQuads'
];

function analyzeRareValue(
  draws: Draw[], 
  patternKey: string, 
  config: any, 
  rareValue: number | string
): RareAnalysis | null {
  // Contadores por valor
  const valueOccurrences: Record<string, number[]> = {}; // índices onde cada valor ocorreu
  
  // Passar por todos os sorteios e registrar ocorrências
  for (let i = 0; i < draws.length; i++) {
    const value = config.getValue(draws[i], i, draws);
    const valStr = String(value);
    if (!valueOccurrences[valStr]) valueOccurrences[valStr] = [];
    valueOccurrences[valStr].push(i);
  }

  const rareStr = String(rareValue);
  const occurrences = valueOccurrences[rareStr] || [];
  const total = occurrences.length;

  if (total < 5) return null;

  // Calcular quantos estavam atrasados (acima da média)
  // Usa o mesmo limiar do neural.ts: delay > avgInterval (100%)
  let withLate = 0;
  const avgInterval = draws.length / total; // intervalo médio esperado
  
  for (let j = 1; j < occurrences.length; j++) {
    const interval = occurrences[j] - occurrences[j - 1];
    if (interval > avgInterval) { // 100% da média (igual ao sistema)
      withLate++;
    }
  }
  // Também verificar se o primeiro ocorreu atrasado
  if (occurrences[0] > avgInterval) {
    withLate++;
  }

  const pctTotal = (total / draws.length) * 100;
  const pctLate = total > 0 ? (withLate / total) * 100 : 0;
  
  // Perda Real = ocorrências que NÃO estavam atrasadas (a IA não pegaria)
  const realLossCount = total - withLate;
  const realLossPct = (realLossCount / draws.length) * 100;
  
  // Redução no funil
  const funnelReduction = FUNNEL_REDUCTIONS[patternKey]?.[rareStr] || pctTotal;
  const funnelCombinations = Math.round(TOTAL_COMBINATIONS * (funnelReduction / 100));
  
  // Ratio = ganho / perda (quanto maior, melhor trade-off)
  const ratio = realLossPct > 0.01 ? funnelReduction / realLossPct : funnelReduction;

  return {
    rareValue,
    total,
    pctTotal,
    withLate,
    pctLate,
    realLossCount,
    realLossPct,
    funnelReduction,
    funnelCombinations,
    ratio,
  };
}

const PatternSection: React.FC<{ pattern: PatternAnalysis }> = ({ pattern }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const getRecommendation = (ratio: number) => {
    if (ratio >= 2) return { text: 'EXCELENTE', color: 'text-emerald-600', bg: 'bg-emerald-50' };
    if (ratio >= 1.5) return { text: 'BOM', color: 'text-blue-600', bg: 'bg-blue-50' };
    if (ratio >= 1) return { text: 'MARGINAL', color: 'text-amber-600', bg: 'bg-amber-50' };
    return { text: 'BAIXO', color: 'text-red-600', bg: 'bg-red-50' };
  };

  const bestRatio = Math.max(...pattern.rares.map(r => r.ratio));
  const bestRec = getRecommendation(bestRatio);
  const fmt = (n: number) => n >= 1000000 ? `${(n/1000000).toFixed(1)}M` : n >= 1000 ? `${(n/1000).toFixed(0)}K` : n.toString();

  return (
    <div className="border border-slate-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-3 hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-lg">{pattern.emoji}</span>
          <span className="font-bold text-slate-700">{pattern.name}</span>
          <span className="text-xs text-slate-400">({pattern.rares.length} raros)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${bestRec.bg} ${bestRec.color}`}>
            até {bestRatio.toFixed(1)}x
          </span>
          {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-slate-100 p-3 bg-slate-50 overflow-x-auto">
          <table className="w-full text-xs min-w-[600px]">
            <thead>
              <tr className="text-slate-500 border-b border-slate-200">
                <th className="text-left py-1.5 px-2">Raro</th>
                <th className="text-center py-1.5 px-2">Ocorrências</th>
                <th className="text-center py-1.5 px-2">Alertas</th>
                <th className="text-center py-1.5 px-2">Perda Real</th>
                <th className="text-center py-1.5 px-2">Redução</th>
                <th className="text-center py-1.5 px-2">Ratio</th>
              </tr>
            </thead>
            <tbody>
              {pattern.rares.map((r, idx) => {
                const rec = getRecommendation(r.ratio);
                return (
                  <tr key={idx} className="border-b border-slate-100 hover:bg-white">
                    <td className="py-2 px-2 font-mono font-bold text-slate-700">{r.rareValue}</td>
                    <td className="py-2 px-2 text-center">
                      <div className="text-slate-700 font-medium">{r.total}</div>
                      <div className="text-[10px] text-slate-400">{r.pctTotal.toFixed(1)}%</div>
                    </td>
                    <td className="py-2 px-2 text-center">
                      <div className="text-emerald-600 font-medium">{r.withLate}</div>
                      <div className="text-[10px] text-emerald-500">{r.pctLate.toFixed(0)}%</div>
                    </td>
                    <td className="py-2 px-2 text-center">
                      <div className="text-amber-600 font-medium">{r.realLossCount}</div>
                      <div className="text-[10px] text-amber-500">{r.realLossPct.toFixed(1)}%</div>
                    </td>
                    <td className="py-2 px-2 text-center">
                      <div className="text-blue-600 font-medium">{r.funnelReduction.toFixed(1)}%</div>
                      <div className="text-[10px] text-blue-500">~{fmt(r.funnelCombinations)}</div>
                    </td>
                    <td className="py-2 px-2 text-center">
                      <span className={`px-2 py-0.5 rounded-full font-bold ${rec.bg} ${rec.color}`}>
                        {r.ratio.toFixed(1)}x
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const LabAnalysis: React.FC<LabAnalysisProps> = ({ draws }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showLegend, setShowLegend] = useState(false);

  const patternAnalyses = useMemo(() => {
    if (!draws || draws.length === 0) return [];
    
    const analyses: PatternAnalysis[] = [];
    
    PATTERN_ORDER.forEach(key => {
      const config = PATTERN_CONFIGS[key];
      if (!config || !config.extra || config.extra.length === 0) return;
      
      const rares: RareAnalysis[] = [];
      config.extra.forEach((rareVal: number | string) => {
        const analysis = analyzeRareValue(draws, key, config, rareVal);
        if (analysis) rares.push(analysis);
      });
      
      if (rares.length > 0) {
        analyses.push({
          key,
          name: config.name,
          emoji: config.emoji,
          rares: rares.sort((a, b) => b.ratio - a.ratio),
        });
      }
    });
    
    return analyses;
  }, [draws]);

  const summaryStats = useMemo(() => {
    let excellent = 0, good = 0, marginal = 0, low = 0;
    patternAnalyses.forEach(p => {
      p.rares.forEach(r => {
        if (r.ratio >= 2) excellent++;
        else if (r.ratio >= 1.5) good++;
        else if (r.ratio >= 1) marginal++;
        else low++;
      });
    });
    return { excellent, good, marginal, low };
  }, [patternAnalyses]);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-50 rounded-lg">
            <FlaskConical className="w-5 h-5 text-purple-600" />
          </div>
          <div className="text-left">
            <h3 className="font-bold text-slate-800">Laboratório de Análises de Risco</h3>
            <p className="text-xs text-slate-500">Trade-off para valores raros de todos os padrões</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <span className="text-xs bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full">{summaryStats.excellent}✓</span>
            <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">{summaryStats.good}○</span>
            <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full">{summaryStats.marginal}⚠</span>
          </div>
          {isExpanded ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-slate-100 p-4 space-y-3">
          <button
            onClick={() => setShowLegend(!showLegend)}
            className="flex items-center gap-2 text-xs text-purple-600 hover:text-purple-800"
          >
            <HelpCircle className="w-4 h-4" />
            {showLegend ? 'Ocultar legenda' : 'Ver legenda das colunas'}
          </button>

          {showLegend && (
            <div className="bg-gradient-to-r from-slate-50 to-purple-50 rounded-lg p-4 text-xs space-y-3">
              <p className="font-bold text-slate-700 text-sm">📊 Legenda das Colunas:</p>
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <span className="font-bold text-slate-700 w-24 shrink-0">Ocorrências:</span>
                  <span className="text-slate-600">Sorteios com este valor. <b>% = sobre total de {draws.length} sorteios</b></span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-bold text-emerald-600 w-24 shrink-0">Alertas:</span>
                  <span className="text-slate-600">Quando intervalo &gt; média, IA inclui automaticamente. <b>% = sobre ocorrências</b></span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-bold text-amber-600 w-24 shrink-0">Perda Real:</span>
                  <span className="text-slate-600">Ocorrências NÃO cobertas por alertas. <b>% = sobre total de sorteios</b></span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-bold text-blue-600 w-24 shrink-0">Redução:</span>
                  <span className="text-slate-600"><b>% = sobre 50M de combinações</b> (funil total). ~X.XM = combinações eliminadas</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-bold text-purple-600 w-24 shrink-0">Ratio:</span>
                  <span className="text-slate-600">Redução% ÷ Perda Real% = quanto ganha para cada % perdido. <b>≥2x = excelente</b></span>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {patternAnalyses.map(pattern => (
              <PatternSection key={pattern.key} pattern={pattern} />
            ))}
          </div>

          <div className="bg-slate-900 rounded-lg p-3 text-white text-xs">
            <p className="text-slate-400 uppercase tracking-wide mb-2">Resumo</p>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-emerald-900/50 rounded p-2">
                <p className="text-emerald-400 text-lg font-bold">{summaryStats.excellent}</p>
                <p className="text-emerald-300/60 text-[10px]">≥2x</p>
              </div>
              <div className="bg-blue-900/50 rounded p-2">
                <p className="text-blue-400 text-lg font-bold">{summaryStats.good}</p>
                <p className="text-blue-300/60 text-[10px]">1.5-2x</p>
              </div>
              <div className="bg-amber-900/50 rounded p-2">
                <p className="text-amber-400 text-lg font-bold">{summaryStats.marginal}</p>
                <p className="text-amber-300/60 text-[10px]">1-1.5x</p>
              </div>
              <div className="bg-red-900/50 rounded p-2">
                <p className="text-red-400 text-lg font-bold">{summaryStats.low}</p>
                <p className="text-red-300/60 text-[10px]">&lt;1x</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
