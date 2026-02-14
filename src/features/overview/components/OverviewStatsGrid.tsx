import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface OverviewStatsGridProps {
    statsList: any[];
}

export const OverviewStatsGrid: React.FC<OverviewStatsGridProps> = ({ statsList }) => {
    return (
        <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden mt-6">
            <div className="p-6 bg-slate-50">
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-3">
                    {statsList.map((stat, i) => {
                        const isConfirmed = stat.confirmed;
                        const isRare = stat.alert;
                        const isRarissimo = stat.rarissimo;

                        let cardClass = "bg-white border-slate-100";
                        let textClass = "text-slate-800";

                        if (isConfirmed) {
                            // Confirmed: Pulse + Green Highlight + Triangle
                            cardClass = "bg-emerald-50 border-emerald-400 ring-2 ring-emerald-200 animate-pulse shadow-md";
                            textClass = "text-emerald-800";
                        } else if (isRare) {
                            // Rare: Just Orange/Amber text and border.
                            cardClass = "bg-amber-50 border-amber-200 shadow-sm";
                            textClass = "text-amber-600";
                        } else if (isRarissimo) {
                            // Raríssimo: Pink/Wine color
                            cardClass = "bg-pink-50 border-pink-300 shadow-sm";
                            textClass = "text-pink-700";
                        }

                        return (
                            <div key={i} className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center transition ${cardClass}`}>
                                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">{stat.label}</span>
                                <div className="flex items-center gap-1">
                                    <span className={`text-lg font-black ${textClass}`}>
                                        {stat.value}
                                    </span>
                                    {/* Show Triangle ONLY if Confirmed */}
                                    {isConfirmed && <AlertTriangle size={12} className="text-emerald-600" />}
                                    {/* Show Medal if available */}
                                    {stat.medal && <span className="text-xl ml-1" title="Ranking de Frequência">{stat.medal}</span>}
                                </div>
                                {stat.pct !== '-' && (
                                    <span className={`text-[10px] font-bold ${isConfirmed ? 'text-emerald-600' : (isRarissimo ? 'text-pink-600' : (isRare ? 'text-amber-500' : 'text-emerald-600'))}`}>
                                        {stat.pct}%
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div className="flex flex-wrap justify-center gap-4 mt-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Dentro (d10)</span>
                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500"></span> Fora (d10)</span>
                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-purple-600"></span> Repetida</span>
                    <span className="flex items-center gap-1.5 ml-4 text-amber-600"><span className="w-2 h-2 border border-amber-500 rounded-sm"></span> Alerta Raro</span>
                    <span className="flex items-center gap-1.5 text-pink-600"><span className="w-2 h-2 border border-pink-400 rounded-sm"></span> Alerta Raríssimo</span>
                    <span className="flex items-center gap-1.5 text-emerald-700"><AlertTriangle size={12} className="text-emerald-500 animate-pulse" /> Alerta Confirmado</span>
                </div>
            </div>
        </div>
    );
};
