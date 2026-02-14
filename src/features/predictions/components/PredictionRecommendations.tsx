import React from 'react';
import { Target } from 'lucide-react';

interface PredictionRecommendationsProps {
  recommendations: {
    top30: any[];
    numbersInLast10: Set<number>;
  };
}

export const PredictionRecommendations: React.FC<PredictionRecommendationsProps> = ({ recommendations }) => {
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 relative overflow-hidden transition-all hover:shadow-xl group">
      <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none text-slate-900 group-hover:scale-110 transition-transform"><Target size={120} /></div>
      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-slate-50 pb-3 relative z-10">
        <Target size={14} className="text-emerald-500" /> Números Recomendados (Top 30)
      </h4>
      <div className="grid grid-cols-6 md:grid-cols-10 gap-2 mb-4 relative z-10">
        {recommendations.top30.map((item: any) => (
          <div key={item.n} className={`aspect-square rounded-lg flex flex-col items-center justify-center border-2 transition-all hover:scale-110 shadow-sm ${item.isInside ? "bg-emerald-500 text-white border-emerald-400 shadow-emerald-500/20" : "bg-white text-slate-700 border-slate-100 hover:border-blue-400"} ${item.isMissing ? "ring-2 ring-yellow-400 ring-offset-2" : ""}`}>
            <span className="text-[11px] font-black">{String(item.n).padStart(2, "0")}</span>
            <span className="text-[6px] font-black opacity-70 uppercase tracking-tighter">{item.score.toFixed(0)} pts</span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 text-[8px] font-black uppercase relative z-10 border-t border-slate-50 pt-4">
          <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-md bg-emerald-500 shadow-sm"></span> DENTRO (ÚLTIMOS 10)</div>
          <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-md bg-white border border-slate-200"></span> FORA (FRIO)</div>
          <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-md bg-yellow-400 ring-1 ring-yellow-400 ring-offset-1"></span> FALTANTE NO CICLO</div>
      </div>
    </div>
  );
};
