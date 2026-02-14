import React from 'react';
import { TrendingUp } from 'lucide-react';

interface AtomicHeatmapProps {
    atomicStats: any[];
}

export const AtomicHeatmap: React.FC<AtomicHeatmapProps> = ({ atomicStats }) => {
    return (
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3">
                        <TrendingUp size={24} className="text-blue-600" /> ATÔMICOS (Heatmap)
                    </h3>
                    <div className="flex gap-4 items-center mt-1">
                        <p className="text-slate-400 text-xs">Identifique rapidamente números quentes e atrasados</p>
                        <div className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-bold text-slate-500 uppercase tracking-tight">
                            Alert Ratio: <span className="text-amber-600">{((atomicStats.filter((a: any) => a.status === 'late').length / atomicStats.length) * 100).toFixed(1)}%</span>
                        </div>
                    </div>
                </div>
                <div className="flex gap-2">
                    <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Quente
                    </div>
                    <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-400">
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span> Atrasado
                    </div>
                    <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-400">
                        <span className="w-2 h-2 rounded-full bg-slate-200"></span> Neutro
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {atomicStats
                    .filter((stat: any) => !(stat.qtd === 1 && stat.delay === 1)) // Filter out "1 de 1"
                    .slice(0, 20) // Top 20 atomic
                    .map((stat: any) => {
                        const status = stat.status || 'neutral';

                        // Color mapping logic
                        const bgClass =
                            status === 'late' ? 'bg-amber-50 border-amber-200' :
                                status === 'hot' ? 'bg-emerald-50 border-emerald-200' :
                                    status === 'cold' ? 'bg-slate-100 border-slate-200 opacity-60' :
                                        'bg-white border-slate-100';

                        const textClass =
                            status === 'late' ? 'text-amber-700' :
                                status === 'hot' ? 'text-emerald-700' :
                                    'text-slate-600';

                        const barClass =
                            status === 'late' ? 'bg-amber-500' :
                                status === 'hot' ? 'bg-emerald-500' :
                                    'bg-slate-300';

                        return (
                            <div key={stat.key} className={`border p-3 rounded-xl flex flex-col justify-between transition hover:shadow-md ${bgClass}`}>
                                <div className="flex justify-between items-start mb-2">
                                    <span className={`text-[10px] font-black uppercase ${textClass}`}>
                                        {stat.qtd} de {stat.delay}
                                    </span>
                                    <span className="text-[9px] font-bold text-slate-400 bg-white/50 px-1 rounded">
                                        #{stat.count}
                                    </span>
                                </div>

                                <div className="w-full bg-slate-200/50 h-1.5 rounded-full overflow-hidden mb-2">
                                    <div className={`h-full ${barClass}`} style={{ width: `${Math.min(stat.percentage * 2, 100)}%` }}></div>
                                </div>

                                <div className="flex justify-between items-end text-[9px] font-bold uppercase">
                                    <div className="flex flex-col">
                                        <span className="text-slate-400 text-[7px] leading-tight">Média</span>
                                        <span>{stat.avgInterval.toFixed(1)}</span>
                                    </div>
                                    <div className="flex flex-col text-right">
                                        <span className="text-slate-400 text-[7px] leading-tight">Atual</span>
                                        <span className={`${status === 'late' ? 'text-amber-600' : 'text-slate-600'}`}>
                                            {stat.currentDelay}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
            </div>
        </div>
    );
};
