import React from 'react';

interface VolanteHeatmapProps {
    heatmap: { freq: Record<number, number>, max: number, min: number };
    children?: React.ReactNode; 
}

export const VolanteHeatmap: React.FC<VolanteHeatmapProps> = ({ heatmap, children }) => {
    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                 <h3 className="text-lg font-black italic text-slate-800 flex items-center gap-2 underline decoration-emerald-500 decoration-4 underline-offset-4">
                    MAPA TÉRMICO DE LOCALIDADES
                </h3>
                {children}
            </div>

            <div className="grid grid-cols-10 gap-1.5">
              {Array.from({ length: 60 }, (_, i) => i + 1).map(n => {
                const count = heatmap.freq[n];
                const intensity = (count - heatmap.min) / (heatmap.max - heatmap.min || 1);
                let bgColor = 'bg-slate-100';
                let textColor = 'text-slate-400';

                if (intensity > 0.8) { bgColor = 'bg-red-600'; textColor = 'text-white shadow-lg shadow-red-200'; }
                else if (intensity > 0.6) { bgColor = 'bg-orange-500'; textColor = 'text-white'; }
                else if (intensity > 0.4) { bgColor = 'bg-yellow-400'; textColor = 'text-slate-800 font-black'; }
                else if (intensity > 0.2) { bgColor = 'bg-emerald-400'; textColor = 'text-white'; }
                else if (count > 0) { bgColor = 'bg-blue-300'; textColor = 'text-white'; }

                return (
                  <div key={n} className={`${bgColor} ${textColor} h-10 rounded shadow-sm flex flex-col items-center justify-center transition hover:scale-110 cursor-help`}>
                    <span className="text-xs font-black">{String(n).padStart(2, '0')}</span>
                    <span className="text-[7px] font-bold opacity-80">{count}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-6 flex justify-center gap-4 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-t pt-4">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-600"></span> Muito Quente (+80%)</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-orange-500"></span> Quente (60-80%)</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-400"></span> Médio (40-60%)</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-400"></span> Frio (20-40%)</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-300"></span> Raro</span>
            </div>
        </div>
    );
};
