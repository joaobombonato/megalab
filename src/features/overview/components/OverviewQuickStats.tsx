import React from 'react';
import { Trophy, TrendingUp, AlertTriangle } from 'lucide-react';

interface OverviewQuickStatsProps {
    overviewStats: any;
    totalDraws: number;
}

export const OverviewQuickStats: React.FC<OverviewQuickStatsProps> = ({ overviewStats, totalDraws }) => {
    if (!overviewStats) return null;

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-emerald-200 transition">
                <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2 flex items-center gap-1"><Trophy size={10} /> Mais Sorteado</div>
                <div className="text-2xl font-black text-slate-800">{overviewStats.mostDrawn[0]}</div>
                <div className="text-xs text-emerald-600 font-bold">{overviewStats.mostDrawn[1]} vezes</div>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-red-200 transition">
                <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2 flex items-center gap-1">❄️ Menos Sorteado</div>
                <div className="text-2xl font-black text-slate-800">{overviewStats.leastDrawn[0]}</div>
                <div className="text-xs text-red-500 font-bold">{overviewStats.leastDrawn[1]} vezes</div>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-orange-200 transition">
                <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2 flex items-center gap-1"><AlertTriangle size={10} /> Mais Atrasado</div>
                <div className="text-2xl font-black text-slate-800">{overviewStats.mostDelayed[0]}</div>
                <div className="text-xs text-orange-500 font-bold">{overviewStats.mostDelayed[1]} sorteios</div>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-blue-200 transition">
                <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2 flex items-center gap-1"><TrendingUp size={10} /> Total de Jogos</div>
                <div className="text-2xl font-black text-slate-800">{totalDraws.toLocaleString()}</div>
                <div className="text-xs text-blue-500 font-bold">Base de dados</div>
            </div>
        </div>
    );
};
