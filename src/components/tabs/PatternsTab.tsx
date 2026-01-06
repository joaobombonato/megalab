import React from 'react';
import { Draw } from '../../types';
import { PATTERN_CONFIGS } from '../../core/alerts';

interface PatternsTabProps {
  draws: Draw[];
  analysis: any;
}

export const PatternsTab: React.FC<PatternsTabProps> = ({ draws, analysis }) => {
  if (!analysis) return null;

  const { patternData, sumAnalysis, allPatternsAnalysis } = analysis;

  const colors: Record<string, string> = {
    amber: 'bg-amber-100 text-amber-700',
    blue: 'bg-blue-100 text-blue-700',
    green: 'bg-green-100 text-green-700',
    purple: 'bg-purple-100 text-purple-700',
    teal: 'bg-teal-100 text-teal-700',
    indigo: 'bg-indigo-100 text-indigo-700',
    orange: 'bg-orange-100 text-orange-700',
    rose: 'bg-rose-100 text-rose-700',
    pink: 'bg-pink-100 text-pink-700',
    cyan: 'bg-cyan-100 text-cyan-700',
    violet: 'bg-violet-100 text-violet-700'
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-900 to-slate-900 p-6 rounded-2xl text-white shadow-xl border border-purple-500/20">
        <h2 className="text-2xl font-bold flex items-center gap-3">
          📊 Análise de Padrões Estruturais
        </h2>
        <p className="text-slate-400 text-sm mt-1">
          Distribuição detalhada, recorrência e alertas de atraso para {draws.length} concursos.
        </p>
      </div>

      {/* Legend - Universal */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-wrap justify-center gap-6 text-[11px] font-bold">
        <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-slate-100 border border-slate-200"></span> Recomendados</span>
        <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-violet-100 border border-violet-200"></span> Raros</span>
        <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-amber-50 border border-amber-200"></span> ⚠️ Atraso &gt; Média</span>
        <span className="text-slate-400">|</span>
        <span className="text-emerald-600">% Rec</span>
        <span>+</span>
        <span className="text-violet-600">% Raros</span>
        <span>=</span>
        <span className="text-blue-600">% Total</span>
      </div>

      {/* Pattern Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Object.keys(PATTERN_CONFIGS).map(patternId => {
          const config = PATTERN_CONFIGS[patternId];
          const data = patternData[patternId];
          if (!data) return null;

          const colorClass = colors[config.color] || 'bg-slate-100 text-slate-700';
          
          // Sort recommended and extra by frequency (descending)
          const sortedRec = [...data.recommended].sort((a: any, b: any) => (data.distribution[b] || 0) - (data.distribution[a] || 0));
          const sortedExtra = [...data.extra].sort((a: any, b: any) => (data.distribution[b] || 0) - (data.distribution[a] || 0));

          // Calculate percentages based on draws.length
          const total = draws.length;
          const recSum = data.recommended.reduce((acc: number, v: any) => acc + (data.distribution[v] || 0), 0);
          const extraSum = data.extra.reduce((acc: number, v: any) => acc + (data.distribution[v] || 0), 0);
          const recPct = ((recSum / total) * 100).toFixed(1);
          const extraPct = ((extraSum / total) * 100).toFixed(1);
          const totalPct = (((recSum + extraSum) / total) * 100).toFixed(1);

          const recText = typeof data.minRec === 'string' 
            ? `Jogar de ${data.minRec} a ${data.maxRec}`
            : `Jogar de ${data.minRec} a ${data.maxRec}${data.unit ? ' ' + data.unit : ''}`;

          return (
            <div key={patternId} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition group">
              <div className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                      <span className="text-2xl">{config.emoji}</span> {config.name}
                    </h3>
                    {config.numbers && <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">{config.numbers}</p>}
                  </div>
                </div>

                <div className={`${colorClass} px-3 py-1.5 rounded-lg text-xs font-bold inline-block mb-3 border border-current opacity-90`}>
                  ✅ {recText}
                </div>

                <div className="text-xs text-slate-500 mb-4 flex justify-between items-end">
                    <span>
                      Cobertura: <span className="text-emerald-600 font-bold">{recPct}%</span> + <span className="text-violet-600 font-bold">{extraPct}%</span> = <strong className="text-blue-600">{totalPct}%</strong>
                    </span>
                    <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">N={total}</span>
                </div>

                {/* Values - NO scroll, show all */}
                <div className="space-y-1.5">
                  {/* Recomendados */}
                  {sortedRec.map(v => {
                    const count = data.distribution[v] || 0;
                    const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
                    const avgInt = data.avgIntervals[v];
                    const delay = data.delays[v] || 0;
                    const avg = parseFloat(avgInt);
                    const isAbove = !isNaN(avg) && delay > avg;

                    return (
                      <div 
                        key={v} 
                        className={`px-3 py-2 rounded-lg text-[11px] flex flex-col gap-0.5 transition
                          ${isAbove ? 'bg-amber-50 border border-amber-200 font-medium' : 'bg-slate-50 border border-slate-100'}
                        `}
                      >
                        <div className="flex justify-between items-center text-slate-700 font-bold">
                          <span>{isAbove ? '⚠️ ' : ''}{v}{data.unit ? ' ' + data.unit : ''}</span>
                          <span className="text-slate-500 font-normal">{count}x ({pct}%)</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-400">
                           <span>Média: {avgInt}</span>
                           <span className={isAbove ? 'text-amber-600' : ''}>Atraso: {delay}</span>
                        </div>
                      </div>
                    );
                  })}
                  {/* Raros */}
                  {sortedExtra.map(v => {
                    const count = data.distribution[v] || 0;
                    const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
                    const avgInt = data.avgIntervals[v];
                    const delay = data.delays[v] || 0;
                    const avg = parseFloat(avgInt);
                    const isAbove = !isNaN(avg) && delay > avg;

                    return (
                      <div 
                        key={v} 
                        className={`px-3 py-2 rounded-lg text-[11px] flex flex-col gap-0.5 transition
                          ${isAbove ? 'bg-amber-50 border border-amber-200 font-medium' : 'bg-violet-50 border border-violet-200'}
                        `}
                      >
                        <div className="flex justify-between items-center text-slate-700 font-bold">
                          <span>{isAbove ? '⚠️ ' : ''}{v}{data.unit ? ' ' + data.unit : ''}</span>
                          <span className="text-slate-500 font-normal">{count}x ({pct}%)</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-400">
                           <span>Média: {avgInt}</span>
                           <span className={isAbove ? 'text-amber-600' : ''}>Atraso: {delay}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {/* Possibilidades raras */}
                {data.extra.length > 0 && (
                   <div className="text-[10px] text-slate-400 mt-3 border-t pt-2 flex gap-1 items-center italic">
                       <span>Possibilidades raras:</span>
                       <span className="text-slate-500 font-medium">{data.extra.join(', ')}</span>
                   </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Análise de Somatória - Referência Automática */}
      {sumAnalysis && (
        <div className="bg-gradient-to-r from-purple-900 to-slate-900 p-6 rounded-2xl text-white shadow-xl border border-purple-500/20">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            🔬 Análise de Somatória - Dados Reais <span className="text-xs font-normal text-slate-400">(atualiza automaticamente)</span>
          </h3>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-black/20 p-3 rounded-xl">
              <div className="text-purple-300 text-xs uppercase">Menor Soma</div>
              <div className="text-2xl font-bold">{sumAnalysis.minSum}</div>
            </div>
            <div className="bg-black/20 p-3 rounded-xl">
              <div className="text-purple-300 text-xs uppercase">Maior Soma</div>
              <div className="text-2xl font-bold">{sumAnalysis.maxSum}</div>
            </div>
            <div className="bg-black/20 p-3 rounded-xl">
              <div className="text-purple-300 text-xs uppercase">Média</div>
              <div className="text-2xl font-bold">{sumAnalysis.avgSum.toFixed(1)}</div>
            </div>
            <div className="bg-black/20 p-3 rounded-xl">
              <div className="text-purple-300 text-xs uppercase">Mediana</div>
              <div className="text-2xl font-bold">{sumAnalysis.medianSum}</div>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="text-sm font-bold text-purple-300 mb-2 uppercase">Distribuição por Faixas</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
              {sumAnalysis.distribution.map((d: any) => (
                <div key={d.range} className="bg-black/20 p-2 rounded-lg text-xs">
                  <span className="font-bold">{d.range}</span>: {d.count}x ({d.pct.toFixed(1)}%)
                </div>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <h4 className="text-sm font-bold text-purple-300 mb-2 uppercase">Percentis (P10 a P90 = Recomendados)</h4>
            <div className="flex flex-wrap gap-2">
              {sumAnalysis.percentiles.map((p: any) => (
                <div key={p.p} className={`px-2 py-1 rounded text-xs ${p.p >= 10 && p.p <= 90 ? 'bg-emerald-900/50 text-emerald-200' : 'bg-violet-900/50 text-violet-200'}`}>
                  P{p.p}: <strong>{p.value}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
            <h4 className="text-sm font-bold text-slate-300 mb-3 uppercase">🎯 Faixas em Uso (Baseadas em Percentis)</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-emerald-200 mb-1">Recomendados (P10-P90):</div>
                <div className="flex flex-wrap gap-1">
                  {sumAnalysis.proposedRanges.recommended.map((r: string) => (
                    <span key={r} className="bg-emerald-600 px-2 py-1 rounded text-xs font-bold">{r}</span>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs text-violet-200 mb-1">Raros (extremos):</div>
                <div className="flex flex-wrap gap-1">
                  {sumAnalysis.proposedRanges.extra.map((r: string) => (
                    <span key={r} className="bg-violet-600 px-2 py-1 rounded text-xs font-bold">{r}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3 text-xs text-slate-400">
              Cobertura: <span className="text-emerald-400 font-bold">{sumAnalysis.proposedRanges.coverage.recPct.toFixed(1)}%</span> + 
              <span className="text-violet-400 font-bold ml-1">{sumAnalysis.proposedRanges.coverage.extraPct.toFixed(1)}%</span> = 
              <span className="text-blue-400 font-bold ml-1">{sumAnalysis.proposedRanges.coverage.totalPct.toFixed(1)}%</span>
            </div>
          </div>
        </div>
      )}

      {/* Análise Completa de Todos os Padrões */}
      {allPatternsAnalysis && (
        <div className="bg-slate-900 p-6 rounded-2xl text-white shadow-xl border border-slate-700 mt-8">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            📊 Validação de Cobertura de Padrões <span className="text-xs font-normal text-slate-400">(Dados Reais)</span>
          </h3>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-800 text-slate-300 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3 rounded-l-lg">Padrão</th>
                  <th className="px-4 py-3">Cobertura Rec.</th>
                  <th className="px-4 py-3">Cobertura Raros</th>
                  <th className="px-4 py-3">COBERTURA TOTAL</th>
                  <th className="px-4 py-3 rounded-r-lg">Excedente / Complemento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {allPatternsAnalysis.map((p: any) => (
                  <tr key={p.pattern} className="hover:bg-slate-800/50 transition">
                    <td className="px-4 py-3 font-medium flex items-center gap-2">
                      <span className="text-lg">{PATTERN_CONFIGS[p.pattern]?.emoji}</span>
                      {p.name}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500" style={{ width: `${p.coverage.recPct}%` }}></div>
                        </div>
                        <span className="text-emerald-400 font-bold">{p.coverage.recPct.toFixed(2)}%</span>
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[150px]">
                        {p.recommended.join(', ')}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-violet-500" style={{ width: `${p.coverage.extraPct}%` }}></div>
                        </div>
                        <span className="text-violet-400 font-bold">{p.coverage.extraPct.toFixed(2)}%</span>
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[150px]">
                        {p.extra.join(', ')}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-bold px-2 py-1 rounded ${
                        p.coverage.totalPct >= 99.99 ? 'bg-blue-900/50 text-blue-300 border border-blue-700' : 
                        p.coverage.totalPct >= 99 ? 'bg-teal-900/50 text-teal-300 border border-teal-700' :
                        'bg-red-900/50 text-red-300 border border-red-700'
                      }`}>
                        {p.coverage.totalPct.toFixed(2)}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-amber-300 font-medium whitespace-pre-wrap">
                      {p.suggestion !== "Nenhum (100% coberto)" ? (
                         <span>{p.suggestion}</span>
                      ) : (
                         <span className="text-emerald-500/50 flex items-center gap-1">✅ 100% Coberto</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
