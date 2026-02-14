import React from 'react';
import { Target } from 'lucide-react';

interface PredictionCycleStatsProps {
  missingInCycle: number[];
}

export const PredictionCycleStats: React.FC<PredictionCycleStatsProps> = ({ missingInCycle }) => {
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 transition-all hover:shadow-xl group">
      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-slate-50 pb-3">
        <Target size={14} className="text-emerald-500" /> Faltantes no Ciclo <span className="text-[9px] text-slate-400 normal-case ml-auto font-black">{missingInCycle.length} restantes</span>
      </h4>
      <div className="flex flex-wrap gap-2">
        {missingInCycle.length > 0 ? missingInCycle.map((n: number) => (
          <div key={n} className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-400 to-orange-600 text-white shadow-md shadow-orange-500/20 flex items-center justify-center font-black text-[10px] hover:scale-110 transition-transform">
            {String(n).padStart(2, "0")}
          </div>
        )) : (
          <div className="w-full p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-center">
            <p className="text-[10px] text-emerald-600 font-black uppercase tracking-widest">🏆 Ciclo Fechado!</p>
          </div>
        )}
      </div>
    </div>
  );
};
