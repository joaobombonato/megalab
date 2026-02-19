import React from 'react';
import { PATTERN_CONFIGS } from '../../../core/alerts/index';

interface PatternCardsGridProps {
    draws: any[];
    patternData: any;
    COLORS: Record<string, string>;
}

export const PatternCardsGrid: React.FC<PatternCardsGridProps> = ({ draws, patternData, COLORS }) => {
  return (
    <>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Object.keys(PATTERN_CONFIGS).map(patternId => {
          const config = PATTERN_CONFIGS[patternId];
          const data = patternData[patternId];
          if (!data) return null;

          const colorClass = COLORS[config.color] || 'bg-slate-100 text-slate-700';

          const sortedRec = [...data.recommended].sort((a: any, b: any) => (data.distribution[b] || 0) - (data.distribution[a] || 0));
          const sortedExtra = [...data.extra].sort((a: any, b: any) => (data.distribution[b] || 0) - (data.distribution[a] || 0));

          const total = draws.length;
          const recSum = data.recommended.reduce((acc: number, v: any) => acc + (data.distribution[v] || 0), 0);
          const extraSum = data.extra.reduce((acc: number, v: any) => acc + (data.distribution[v] || 0), 0);

          let recPct = ((recSum / total) * 100).toFixed(1);
          let extraPct = ((extraSum / total) * 100).toFixed(1);
          let totalPct = (((recSum + extraSum) / total) * 100).toFixed(1);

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

                <div className="space-y-1.5">
                  {sortedRec.map(v => {
                    const count = data.distribution[v] || 0;
                    const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
                    const avgInt = data.avgIntervals[v];
                    const delay = data.delays[v] || 0;
                    // const avg = parseFloat(avgInt); // unused
                    const isAbove = !isNaN(parseFloat(avgInt)) && delay > parseFloat(avgInt);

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
                  {sortedExtra.map(v => {
                    const count = data.distribution[v] || 0;
                    const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
                    const avgInt = data.avgIntervals[v];
                    const delay = data.delays[v] || 0;
                    // const avg = parseFloat(avgInt); // unused
                    const isAbove = !isNaN(parseFloat(avgInt)) && delay > parseFloat(avgInt);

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
    </>
  );
};
