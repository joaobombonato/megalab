import React from 'react';
import { TrendingUp } from 'lucide-react';

interface PredictionSafetyFiltersProps {
  patternData: any;
  colors: Record<string, string>;
  patternConfigs: any;
  totalDraws: number;
}

export const PredictionSafetyFilters: React.FC<PredictionSafetyFiltersProps> = ({ 
  patternData, 
  colors, 
  patternConfigs, 
  totalDraws 
}) => {
  return (
    <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
      <h4 className="text-xs font-black text-slate-800 uppercase italic tracking-widest mb-6 flex items-center gap-2 border-b pb-4">
        <TrendingUp size={16} className="text-blue-500" /> Filtros de Segurança Operacional
      </h4>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {[
          "sum", "odds", "primes", "fibonacci", "mult3", "frame", "repeated", 
          "zeros", "sameEnding", "consecutive", "insideOutside", "sameEnding3", 
          "emptyLines", "emptyCols", "emptyQuads"
        ].map((key) => {
          const data = patternData[key];
          if (!data) return null;

          // Restore sorting: Distribution Count (desc)
          const sortedRec = [...data.recommended].sort((a: any, b: any) => (data.distribution[b] || 0) - (data.distribution[a] || 0));
          const sortedExtra = [...data.extra].sort((a: any, b: any) => (data.distribution[b] || 0) - (data.distribution[a] || 0));

          const total = key === "repeated" ? totalDraws - 1 : key === "insideOutside" ? totalDraws - 10 : totalDraws;
          const recSum = data.recommended.reduce((acc: number, v: any) => acc + (data.distribution[v] || 0), 0);
          const extraSum = data.extra.reduce((acc: number, v: any) => acc + (data.distribution[v] || 0), 0);
          const totalPct = (((recSum + extraSum) / total) * 100).toFixed(1);

          const recText = typeof data.minRec === 'string' 
            ? `Jogar de ${data.minRec} a ${data.maxRec}`
            : `Jogar de ${data.minRec} a ${data.maxRec}${data.unit ? ' ' + data.unit : ''}`;

          const config = patternConfigs[key];
          const colorClass = config ? (colors[config.color] || 'bg-emerald-50 text-emerald-700 border-emerald-500/30') : 'bg-emerald-50 text-emerald-700 border-emerald-500/30';

          return (
            <div key={key} className="bg-slate-50 p-4 rounded-2xl hover:bg-white transition-all hover:shadow-xl hover:shadow-slate-200/50 border border-slate-100 group">
              <div className="text-[10px] font-black text-slate-800 flex items-center gap-2 mb-2">
                <span className="text-xl group-hover:scale-125 transition-transform">{data.emoji}</span> {data.name}
              </div>
              <div className={`px-2 py-1 rounded-lg text-[9px] font-black inline-block mb-3 border shadow-sm ${colorClass}`}>
                ✅ {recText}
              </div>
              <div className="flex gap-1.5 flex-wrap mb-3">
                  {sortedRec.map((v: any) => <span key={v} className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-md font-black font-mono shadow-sm">{v}</span>)}
                  {sortedExtra.length > 0 && <span className="text-slate-300 self-center font-black">|</span>}
                  {sortedExtra.map((v: any) => <span key={v} className="text-[10px] bg-violet-100 text-violet-700 px-2 py-0.5 rounded-md font-black font-mono shadow-sm">{v}</span>)}
              </div>
              <div className="text-[10px] text-slate-400 font-black flex justify-between items-center pt-2 border-t border-slate-100">
                <div className="flex items-baseline gap-1">
                  <span className="text-emerald-600 text-xs font-black font-mono">{recSum ? ((recSum / total) * 100).toFixed(0) : 0}%</span> 
                  <span className="text-[8px] uppercase tracking-tighter opacity-70">Cobertura Rec.</span>
                </div>
                <span className="text-slate-300 font-bold text-[9px]">Base <span className="font-mono">{totalPct}%</span></span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-6 p-2 bg-slate-100 rounded-lg text-[9px] text-slate-500 font-medium text-center flex justify-center gap-4">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded bg-emerald-100"></span> Rec.
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded bg-violet-100"></span> Raros
        </span>
      </div>
    </div>
  );
};
