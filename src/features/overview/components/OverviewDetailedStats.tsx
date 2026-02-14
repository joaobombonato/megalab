import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface OverviewDetailedStatsProps {
    detailedStats: any[];
}

export const OverviewDetailedStats: React.FC<OverviewDetailedStatsProps> = ({ detailedStats }) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-6">
            {detailedStats.map((stat: any, i: number) => {
                // Determinar estilo do card baseado no tier e alerta
                const isRaro = stat.tier === 'Raro';
                const isRarissimo = stat.tier === 'Raríssimo';
                const cardClass = stat.alert
                    ? 'bg-amber-50 border-amber-300 ring-1 ring-amber-200'
                    : isRarissimo
                        ? 'bg-pink-50 border-pink-300'
                        : isRaro
                            ? 'bg-amber-50 border-amber-200'
                            : 'bg-white border-slate-200';

                return (
                    <div key={i} className={`border p-3 rounded-xl flex flex-col justify-center items-center text-center shadow-sm ${cardClass}`}>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{stat.label}</span>
                            {/* Badge só para Ouro/Prata/Bronze */}
                            {stat.tier && !isRaro && !isRarissimo && (
                                <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded ${stat.tier === 'Ouro' ? 'bg-yellow-400 text-yellow-900' :
                                        stat.tier === 'Prata' ? 'bg-slate-300 text-slate-800' :
                                            'bg-orange-400 text-white'
                                    }`}>{stat.tier}</span>
                            )}
                            {stat.alert && <AlertTriangle size={12} className="text-amber-500 animate-pulse" />}
                        </div>
                        <span className="text-sm font-black text-slate-800 break-all">{stat.value}</span>
                    </div>
                );
            })}
        </div>
    );
};
