import React from 'react';
import { Clock } from 'lucide-react';

interface PredictionDelayStatsProps {
  numberDelays: any[];
}

export const PredictionDelayStats: React.FC<PredictionDelayStatsProps> = ({ numberDelays }) => {
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 transition-all hover:shadow-xl group">
      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-slate-50 pb-3">
        <Clock size={14} className="text-orange-500" /> Atraso Individual (Top 10)
      </h4>
      <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
        {numberDelays.slice(0, 10).map((item: any) => (
          <div key={item.number} className="flex flex-col items-center p-2 bg-slate-50 rounded-xl border border-slate-100 transition-all hover:bg-orange-50 hover:border-orange-100 group">
            <span className="text-xs font-black text-slate-800">{String(item.number).padStart(2, "0")}</span>
            <span className="text-[10px] font-black text-orange-600 mt-0.5">{item.delay}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
